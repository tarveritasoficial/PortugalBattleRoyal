// NUTS II must be an exact grouping of the NUTS III regions the game already uses.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const load = async path => JSON.parse(await readFile(new URL(`../data/${path}`, import.meta.url), "utf8"));
const [groups, municipalities, nuts3, nuts2] = await Promise.all(["nuts2.json", "portugal-municipalities-render.geojson", "portugal-nuts3.geojson", "portugal-nuts2.geojson"].map(load));

const used = [...new Set(municipalities.features.map(f => f.properties.NUTIII_DSG))].sort();
const grouped = Object.values(groups).flat();
assert.equal(new Set(grouped).size, grouped.length, "no NUTS III region belongs to two NUTS II regions");
assert.deepEqual([...grouped].sort(), used, "every NUTS III region belongs to a NUTS II region");
assert.deepEqual(nuts3.features.map(f => f.properties.NUTIII_DSG).sort(), used);
assert.deepEqual(nuts2.features.map(f => f.properties.NUTII_DSG).sort(), Object.keys(groups).sort());
assert.ok(nuts2.features.every(f => /Polygon$/.test(f.geometry?.type)), "every NUTS II region has an outline");

const bounds = features => {
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  const walk = c => typeof c[0] === "number" ? (box[0] = Math.min(box[0], c[0]), box[1] = Math.min(box[1], c[1]), box[2] = Math.max(box[2], c[0]), box[3] = Math.max(box[3], c[1])) : c.forEach(walk);
  features.forEach(f => walk(f.geometry.coordinates));
  return box;
};
for (const [name, members] of Object.entries(groups)) {
  const outline = bounds(nuts2.features.filter(f => f.properties.NUTII_DSG === name));
  const parts = bounds(nuts3.features.filter(f => members.includes(f.properties.NUTIII_DSG)));
  outline.forEach((value, i) => assert.ok(Math.abs(value - parts[i]) < 1e-3, `${name} covers exactly its NUTS III regions`));
}
console.log(`NUTS validation passed: ${used.length} NUTS III regions in ${nuts2.features.length} NUTS II regions.`);
