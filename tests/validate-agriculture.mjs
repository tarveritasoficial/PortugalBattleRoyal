import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const geo = JSON.parse(await readFile(new URL("../data/portugal-municipalities.geojson", import.meta.url), "utf8"));
const data = JSON.parse(await readFile(new URL("../data/agricultural_resources.json", import.meta.url), "utf8"));
assert.equal(geo.features.length, 308, "Expected 308 municipality geometries");
assert.equal(data.family, "agriculture");
assert.equal(data.municipalities.length, 308, "Every municipality must have an agricultural classification");
const ids = new Set(geo.features.map(f => String(f.properties.DICO)));
const seen = new Set();
const categories = new Set(data.categories.map(c => c.id));
for (const row of data.municipalities) {
  assert.ok(ids.has(row.municipality_id), `Unknown municipality ID: ${row.municipality_id}`);
  assert.ok(!seen.has(row.municipality_id), `Duplicate municipality: ${row.municipality_id}`);
  seen.add(row.municipality_id);
  assert.ok(categories.has(row.category_id), `Unknown category: ${row.category_id}`);
  assert.equal(row.status, "classified");
  assert.equal(row.value, null, "Qualitative classification must not invent production tonnage");
  assert.ok(row.source && row.reference_year);
}
assert.deepEqual(seen, ids, "Agricultural classifications must match the 308 GeoJSON municipalities exactly");
for (const category of data.categories) assert.ok(data.municipalities.some(row => row.category_id === category.id), `Unused category: ${category.id}`);
console.log("Agriculture validation passed: 308/308 municipalities, one qualitative specialization each, no fabricated tonnage.");
