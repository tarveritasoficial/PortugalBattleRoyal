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
  assert.equal(m.predominant_resource === null, m.predominant_coverage === null, id);
  assert.equal(m.predominant_resource === null, m.confidence === "pending", id);
  if (m.predominant_resource === null) assert.equal(m.review_required, true, id);
  else assert.ok(db.geology_files.length && m.geological_unit, `${id}: classificação sem origem`);
}
const done = db.municipalities.filter((m) => m.predominant_resource).length;
console.log(`Geology database validation passed: 308 municipalities, ${done} classified, ${308 - done} pending.`);
