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

const { routes } = await read("sea-routes.json");
// Municipalities connected over land form one landmass; a sea route must join two of them.
const landmass = new Map();
for (const start of codes) {
  if (landmass.has(start)) continue;
  const group = new Set([start]);
  for (const code of group) { landmass.set(code, start); adjacency.neighbors[code].forEach(next => group.add(next)); }
}
const graph = new Map(codes.map(code => [code, [...adjacency.neighbors[code]]]));
for (const { from, to, path } of routes) {
  assert.ok(graph.has(from) && graph.has(to), `Sea route ${from}-${to} names an unknown municipality`);
  assert.notEqual(landmass.get(from), landmass.get(to), `Sea route ${from}-${to} does not cross water`);
  assert.equal(path.length, 2);
  graph.get(from).push(to);
  graph.get(to).push(from);
}
const ports = routes.flatMap(({ from, to }) => [from, to]);
assert.deepEqual(ports.filter((code, i) => ports.indexOf(code) !== i), [], "A municipality may have only one sea route");
assert.ok(routes.some(({ from, to }) => [area(from), area(to)].sort().join().match(/^azores-\d+,madeira$/)), "Madeira and the Azores must be linked");
const reached = new Set([codes[0]]);
for (const code of reached) for (const next of graph.get(code)) reached.add(next);
assert.equal(reached.size, 308, "Every municipality must be reachable, or the game cannot be won");
console.log(`Sea route validation passed: ${routes.length} routes, all 308 municipalities connected.`);
