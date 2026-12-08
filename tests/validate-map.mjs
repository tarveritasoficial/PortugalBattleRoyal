import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const localData = await readFile(new URL("../data/portugal-municipalities.geojson", import.meta.url), "utf8");
const geo = JSON.parse(localData);
assert.equal(geo.type, "FeatureCollection", "GeoJSON must be a FeatureCollection");
assert.equal(geo.features?.length, 308, "Expected exactly 308 municipalities");

const keys = new Set();
const regions = new Set();
for (const [index, feature] of geo.features.entries()) {
  assert.ok(feature.geometry, `Feature ${index} is missing geometry`);
  assert.ok(["Polygon", "MultiPolygon"].includes(feature.geometry.type), `Feature ${index} has unsupported geometry`);
  const p = feature.properties ?? {};
  const key = String(p.DICO ?? p.DTMN ?? feature.id ?? index);
  assert.ok(!keys.has(key), `Duplicate municipality key: ${key}`);
  keys.add(key);
  const region = p.NUTIII_DSG ?? p.NUT3_DSG;
  assert.ok(region, `Municipality ${key} has no NUTS III region field`);
  regions.add(region);
}
assert.ok(regions.size > 0, "At least one NUTS III region must be present");
console.log(`Local GeoJSON validation passed: ${keys.size} municipalities, ${regions.size} NUTS III regions.`);

for (const feature of geo.features) {
  assert.ok(feature.properties.Concelho?.trim(), `Municipality ${feature.properties.DICO} has no name`);
}
const render = JSON.parse(await readFile(new URL("../data/portugal-municipalities-render.geojson", import.meta.url), "utf8"));
assert.deepEqual(render.features.map(f => f.properties), geo.features.map(f => f.properties), "Render geometry properties must match the source data");
console.log("Municipality names validation passed.");
