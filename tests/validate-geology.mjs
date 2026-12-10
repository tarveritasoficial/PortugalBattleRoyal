import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";

const read = async (path) => JSON.parse(await readFile(new URL(`../${path}`, import.meta.url), "utf8"));
const db = await read("data/geological_resources.json");
const munis = (await read("data/portugal-municipalities.geojson")).features.map((f) => f.properties);
const groups = ["granite", "limestone", "basalt", "sand", "gabbro", "schist", "syenite"];

assert.deepEqual(Object.keys(db.groups), groups);
assert.equal(db.municipalities.length, 308);
assert.deepEqual(db.municipalities.map((m) => m.municipality_id), munis.map((m) => m.DICO).sort());
const names = new Map(munis.map((m) => [m.DICO, m.Concelho]));
for (const m of db.municipalities) {
  const id = m.municipality_id;
  assert.equal(m.municipality_name, names.get(id), id);
  for (const key of ["predominant_resource", "secondary_resource"]) assert.ok(m[key] === null || groups.includes(m[key]), `${id} ${key}`);
  if (m.confidence === "estimated") {
    // Uma estimativa nunca pode passar por medição.
    assert.ok(m.predominant_resource && m.review_required, id);
    assert.equal(m.predominant_coverage, null, id);
    assert.equal(m.geological_unit, null, id);
    assert.match(m.source, /Estimativa/, id);
  } else if (m.predominant_resource === null) {
    assert.equal(m.confidence, "pending", id);
    assert.equal(m.review_required, true, id);
  } else {
    assert.ok(db.geology_files.length && m.geological_unit && m.predominant_coverage !== null, `${id}: classificação sem origem`);
  }
}
for (const group of groups) assert.ok(db.municipalities.some((m) => m.predominant_resource === group), `${group} sem municípios`);
const done = db.municipalities.filter((m) => m.predominant_resource).length;
const estimated = db.municipalities.filter((m) => m.confidence === "estimated").length;
console.log(`Geology database validation passed: 308 municipalities, ${done} assigned (${estimated} estimated).`);
