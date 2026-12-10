import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const source = await readFile(new URL("../resources.js", import.meta.url), "utf8");
const elements = new Map();
const makeElement = () => ({
  className: "", innerHTML: "", textContent: "", dataset: {}, children: [],
  classList: { toggle() {}, add() {}, remove() {} },
  addEventListener() {}, setAttribute() {},
  get firstChild() { return this.children[0] || null; },
  remove() { if (this.parent) { const index = this.parent.children.indexOf(this); if (index >= 0) this.parent.children.splice(index, 1); } },
  appendChild(child) { child.parent = this; this.children.push(child); if (child.id) elements.set(child.id, child); },
  querySelector() { return makeElement(); }
});
const wrap = makeElement();
const document = {
  body: makeElement(),
  querySelector(selector) { return selector === ".map-wrap" ? wrap : null; },
  getElementById(id) { return elements.get(id) || null; },
  createElement() { return makeElement(); },
  addEventListener() {}
};
const municipalities = ["1", "2", "3", "4"];
const owners = new Map([["1", "player"], ["2", "player"], ["3", "player"], ["4", "player"]]);
const byId = new Map(municipalities.map(id => [id, { properties: { Concelho: "Município " + id } }]));
const PBR = {
  s: { mapMode: "livestock", running: true, byId, owners, player: "player", map: null },
  esc: value => String(value),
  nm: feature => feature.properties.Concelho,
  setMapMode(mode) { this.s.mapMode = mode; },
  refreshMap() {}
};
const livestock = {
  family: "livestock", title: { pt: "Pecuária" }, metadata: { measurement_unit: "animais", preferred_source: "INE" },
  categories: [{ id: "cattle", name_pt: "Bovinos", color: "#b86f42" }, { id: "sheep", name_pt: "Ovinos", color: "#e0c36d" }],
  municipalities: [
    { municipality_id: "1", category_id: "cattle", value: 100, status: "measured", reference_year: 2019, source: "INE" },
    { municipality_id: "2", category_id: "cattle", value: 50, status: "measured", reference_year: 2019, source: "INE" },
    { municipality_id: "1", category_id: "sheep", value: 20, status: "measured", reference_year: 2019, source: "INE" }
  ]
};
const agriculture = {
  family: "agriculture", title: { pt: "Agricultura" }, metadata: { measurement_unit: "toneladas", preferred_source: "INE" },
  categories: [{ id: "cereals", name_pt: "Cereais", color: "#d6b24c" }],
  municipalities: [
    { municipality_id: "3", category_id: "cereals", value: 30, status: "measured", reference_year: 2019, source: "INE" }
  ]
};
const context = {
  window: { PBR }, document, console, Map, Set, Number, Math, String, Object, Array, Promise,
  setTimeout() {},
  fetch: async url => ({ ok: true, json: async () => url.includes("livestock") ? livestock : agriculture }),
  L: { geoJSON() { return { getBounds() { return null; } }; } }
};
vm.runInNewContext(source, context);
await PBR.resources.ready;
assert.deepEqual(Object.keys(PBR.resources.CONFIG), ["livestock", "agriculture"], "bonus settings must not be treated as data files");

assert.equal(PBR.resources.holder("livestock", "cattle"), "player");
assert.equal(PBR.resources.holder("livestock", "sheep"), "player");
assert.equal(PBR.resources.holder("agriculture", "cereals"), "player");
assert.equal(PBR.resources.monopoliesOf("livestock", "player").length, 2, "multiple categories in one family must be listed separately");
owners.set("3", "enemy");
PBR.resources.checkMonopolies();
assert.equal(PBR.resources.regenBonus("player"), 0.1, "two livestock monopolies must still award only one family bonus");
owners.set("3", "player");
PBR.resources.checkMonopolies();
assert.equal(PBR.resources.regenBonus("player"), 0.2, "livestock and agriculture family bonuses must stack");
assert.equal(PBR.resources.isStrategic("1", "player"), true, "a municipality completing a one-municipality category is strategic");
assert.ok(PBR.resources.aiScore("player", "1", { geologyBonus: 10, geologyDenial: 5 }) > 0);
assert.equal(PBR.resources.aiScore("player", "4", { geologyBonus: 10, geologyDenial: 5 }), 0, "AI must not prioritize unrelated resource groups");

owners.set("1", "enemy");
PBR.resources.checkMonopolies();
assert.equal(PBR.resources.holder("livestock", "sheep"), "enemy");
assert.equal(PBR.resources.regenBonus("player"), 0.1, "losing one family's last monopoly must remove its bonus immediately");
console.log("Resource monopoly rules passed.");
