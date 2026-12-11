import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = async path => JSON.parse(await readFile(new URL("../" + path, import.meta.url), "utf8"));
const [geo, livestock, agriculture] = await Promise.all([
  read("data/portugal-municipalities.geojson"),
  read("data/livestock_resources.json"),
  read("data/agricultural_resources.json")
]);
const ids = geo.features.map(feature => String(feature.properties?.DICO ?? feature.properties?.DTMN ?? feature.id ?? ""));
assert.equal(ids.length, 308, "Canonical map must contain 308 municipalities");
assert.ok(ids.every(id => id.length > 0), "Every municipality must have an official identifier; array positions are not IDs");
const validIds = new Set(ids);
assert.equal(validIds.size, 308, "Municipality identifiers must be unique");

const definitions = [
  ["livestock", livestock, ["cattle", "sheep", "goats", "pigs", "poultry", "equines"]],
  ["agriculture", agriculture, ["cereals", "vegetables", "fruit", "grapes", "olives", "nuts", "other"]]
];
for (const [family, data, expected] of definitions) {
  assert.equal(data.schema_version, 1);
  assert.equal(data.family, family);
  assert.deepEqual(data.categories.map(category => category.id), expected);
  assert.equal(new Set(data.categories.map(category => category.id)).size, expected.length);
  for (const category of data.categories) {
    assert.match(category.color, /^#[0-9a-f]{6}$/i);
    assert.ok(category.name_pt && category.name_en);
  }
  const seen = new Set();
  for (const row of data.municipalities) {
    const id = String(row.municipality_id);
    assert.ok(validIds.has(id), family + " record has an unknown DICO: " + id);
    assert.ok(expected.includes(row.category_id), family + " record has an unknown category");
    const key = id + ":" + row.category_id;
    assert.ok(!seen.has(key), family + " has duplicate municipality/category: " + key);
    seen.add(key);
    assert.ok(["measured", "estimated", "unavailable", "classified"].includes(row.status), "Observation status must be explicit");
    if (row.status === "unavailable" || row.status === "classified") assert.equal(row.value, null);
    else {
      assert.ok(Number.isFinite(row.value) && row.value >= 0);
      assert.ok(Number.isInteger(row.reference_year) && row.reference_year > 1900);
      assert.ok(typeof row.source === "string" && row.source.length > 0);
    }
  }
  assert.ok(data.metadata?.source_institution);
  assert.equal(data.metadata?.geographic_resolution, "municipality");
  assert.ok(data.metadata?.coverage);
  if (family === "livestock" || family === "agriculture") {
    assert.equal(data.municipalities.length, 308, family + " must classify all municipalities");
    assert.equal(new Set(data.municipalities.map(row => row.municipality_id)).size, 308, family + " municipality IDs must be unique");
    assert.ok(data.municipalities.every(row => row.status === "classified"));
  }
  console.log(family + ": " + data.categories.length + " categories, " + seen.size + " validated observations");
}
const [html, game, module] = await Promise.all([
  readFile(new URL("../index.html", import.meta.url), "utf8"),
  readFile(new URL("../game.js", import.meta.url), "utf8"),
  readFile(new URL("../resources.js", import.meta.url), "utf8")
]);
for (const mode of ["livestock", "agriculture"]) {
  assert.match(html, new RegExp('<option value="' + mode + '">', "i"), "The " + mode + " map must remain available in the selector");
  assert.ok(game.includes('"' + mode + '"'), "Game must accept the " + mode + " map mode");
}
assert.match(html, /resources\.js\?v=/);
assert.match(html, /resources\.css\?v=/);
assert.match(game, /PBR\.resources\.style\(f,selected\)/);
assert.match(game, /PBR\.resources\.hoverText\(k\)/);
assert.match(module, /Classificação territorial qualitativa para o jogo/);
console.log("Livestock/agriculture data and map integration validation passed.");
