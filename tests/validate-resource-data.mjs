import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const geo = JSON.parse(await readFile(new URL("../data/portugal-municipalities.geojson", import.meta.url), "utf8"));
const validIds = new Set(geo.features.map((feature, index) => String(feature.properties?.DICO ?? feature.properties?.DTMN ?? feature.id ?? index)));
assert.equal(validIds.size, 308, "The canonical municipality dataset must contain 308 unique IDs");

const resourceModule = await readFile(new URL("../resources.js", import.meta.url), "utf8");
assert.ok(!resourceModule.includes("P().s.byId.has(String(row.municipality_id))"), "Resource preparation must not discard records before the campaign map finishes loading");

const definitions = [
  ["livestock", "../data/livestock_resources.json", ["cattle", "sheep", "goats", "pigs", "poultry", "equines"]],
  ["agriculture", "../data/agricultural_resources.json", ["cereals", "vegetables", "fruit", "grapes", "olives", "nuts", "other"]]
];

for (const [family, path, expectedCategories] of definitions) {
  const db = JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
  assert.equal(db.family, family);
  assert.deepEqual(db.categories.map(category => category.id), expectedCategories);
  assert.equal(new Set(db.categories.map(category => category.id)).size, expectedCategories.length, family + " category IDs must be unique");
  const seen = new Set();
  for (const row of db.municipalities) {
    assert.ok(validIds.has(String(row.municipality_id)), family + " record uses an unknown municipality ID");
    const key = String(row.municipality_id) + ":" + row.category_id;
    assert.ok(!seen.has(key), family + " contains duplicate municipality/category records: " + key);
    seen.add(key);
    assert.ok(expectedCategories.includes(row.category_id), family + " contains an invalid category");
    assert.ok(["measured", "estimated", "unavailable", "classified"].includes(row.status), "Every observation needs an explicit status");
    if (row.status === "unavailable" || row.status === "classified") assert.equal(row.value, null, "Unavailable/classified observations must not be encoded as numeric values");
    else {
      assert.ok(Number.isFinite(row.value) && row.value >= 0, "Measured/estimated values must be finite and non-negative");
      assert.ok(row.reference_year, "Measured/estimated observations require a reference year");
      assert.ok(row.source, "Measured/estimated observations require a source");
    }
  }
  assert.ok(db.metadata?.source_institution);
  assert.ok(db.metadata?.geographic_resolution);
  if (family === "livestock" || family === "agriculture") {
    assert.equal(db.municipalities.length, 308, "Every municipality must have exactly one " + family + " classification");
    assert.equal(new Set(db.municipalities.map(row => row.municipality_id)).size, 308, family + " classification must cover each municipality exactly once");
    assert.ok(db.municipalities.every(row => row.status === "classified"));
  }
  console.log(family + ": " + db.categories.length + " categories, " + seen.size + " validated municipality/category observations");
}
console.log("Livestock/agriculture resource data validation passed.");
