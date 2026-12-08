import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = async name => JSON.parse(await readFile(new URL(`../data/${name}`, import.meta.url), "utf8"));
const [geo, render, adjacency] = await Promise.all([
  read("portugal-municipalities.geojson"),
  read("portugal-municipalities-render.geojson"),
  read("municipality-adjacency.json")
]);

const codes = geo.features.map(f => f.properties.DICO);
assert.deepEqual(render.features.map(f => f.properties.DICO), codes, "Render geometry must hold the same municipalities in the same order");
assert.equal(adjacency.municipalityCount, 308);
assert.deepEqual(Object.keys(adjacency.neighbors).sort(), [...codes].sort(), "Adjacency must list every municipality exactly once");

let links = 0;
for (const [code, neighbors] of Object.entries(adjacency.neighbors)) {
  assert.equal(new Set(neighbors).size, neighbors.length, `Duplicate neighbour for ${code}`);
  for (const other of neighbors) {
    assert.notEqual(other, code, `${code} lists itself`);
    assert.ok(adjacency.neighbors[other]?.includes(code), `Border ${code}-${other} is not symmetric`);
  }
  links += neighbors.length;
}
assert.equal(links / 2, adjacency.edgeCount, "edgeCount must match the neighbour lists");

// Borders only exist on land: no link may join the mainland, Madeira or one Azores island group to another.
const area = code => code < "19" ? "mainland" : code < "40" ? "madeira" : `azores-${code.slice(0, 2)}`;
for (const [code, neighbors] of Object.entries(adjacency.neighbors)) {
  for (const other of neighbors) assert.equal(area(other), area(code), `${code}-${other} crosses the sea`);
}
// Short borders whose outlines cross without sharing vertices were once missed.
for (const [a, b] of [["0102", "0112"], ["0701", "0708"], ["1016", "1414"]]) {
  assert.ok(adjacency.neighbors[a].includes(b), `Real land border ${a}-${b} is missing`);
}
console.log(`Adjacency validation passed: ${codes.length} municipalities, ${adjacency.edgeCount} symmetric borders.`);
