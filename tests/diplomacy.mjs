import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const [source, gameSource, html, css] = await Promise.all([
  readFile(new URL("../diplomacy.js", import.meta.url), "utf8"),
  readFile(new URL("../game.js", import.meta.url), "utf8"),
  readFile(new URL("../index.html", import.meta.url), "utf8"),
  readFile(new URL("../dashboard.css", import.meta.url), "utf8")
]);

class FakeElement {
  constructor(id = "") {
    this.id = id;
    this.className = "";
    this.textContent = "";
    this.innerHTML = "";
    this.children = [];
    this.value = "";
    this.dataset = {};
    this.attributes = new Map();
    this.listeners = new Map();
    const classes = new Set();
    this.classList = {
      add: (...items) => items.forEach(item => classes.add(item)),
      remove: (...items) => items.forEach(item => classes.delete(item)),
      contains: item => classes.has(item),
      toggle: (item, force) => {
        const enabled = force === undefined ? !classes.has(item) : Boolean(force);
        enabled ? classes.add(item) : classes.delete(item);
        return enabled;
      }
    };
  }
  addEventListener(type, handler) { this.listeners.set(type, handler); }
  querySelectorAll() { return []; }
  querySelector() { return null; }
  setAttribute(name,value) { this.attributes.set(name,String(value)); }
  focus() {}
  setSelectionRange() {}
  appendChild(child) { this.children.push(child); if (child.id) elements.set(child.id, child); return child; }
}

const elements = new Map();
for (const id of ["dipFactionList", "dipFactionDetails", "dipPendingCount", "dipHistory", "dipCountAll", "dipCount-war", "dipCount-peace", "dipCount-nap", "dipCount-alliance", "dipCount-war-tab", "dipCount-peace-tab", "dipCount-nap-tab", "dipCount-alliance-tab", "dipFactionSearch"]) elements.set(id, new FakeElement(id));
const topbar = new FakeElement("topbar");
const dock = new FakeElement("dock");
const body = new FakeElement("body");
const document = {
  body,
  getElementById: id => elements.get(id) || null,
  querySelector: selector => selector === ".topbar" ? topbar : selector === ".mobile-bottom-dock" ? dock : null,
  createElement: () => new FakeElement(),
  addEventListener() {},
  dispatchEvent() {}
};
const localStorage = { data:new Map(), setItem(k,v){this.data.set(k,v)}, removeItem(k){this.data.delete(k)}, getItem(k){return this.data.get(k)||null} };
const s = {
  running:true, paused:false, elapsed:0, player:"A",
  owners:new Map([["a","A"],["b","B"],["c","C"]]),
  military:new Map([["a",100],["b",20],["c",10]]),
  neighbors:new Map([["a",new Set(["b"])],["b",new Set(["a","c"])],["c",new Set(["b"])]]),
  byId:new Map([["A",{name:"Alpha"}],["B",{name:"Bravo"}],["C",{name:"Charlie"}]])
};
const window = { PBR:{s,nm:f=>f.name,esc:String,col:id=>({A:"#a00",B:"#0a0",C:"#00a"}[id]||"#888")} };
class FakeCustomEvent { constructor(type,options={}) { this.type=type; this.detail=options.detail; } }
const context = {window,document,localStorage,console,CustomEvent:FakeCustomEvent,setTimeout:()=>1,clearTimeout:()=>{},Map,Set,Math,JSON,String,Number,Object,Array};
vm.runInNewContext(source, context, {filename:"diplomacy.js"});
const dip = window.PBR.diplomacy;
assert.ok(dip, "Diplomacy API must be installed on the game engine");
dip.initialize();
assert.equal(dip.relation("A","B"), 0, "New faction relationships start neutral");
assert.equal(dip.canAttack("A","B"), true, "Unprotected factions may attack");
assert.equal(dip.canAttack("A","C"), true, "Third-party conflicts remain available");

assert.equal(dip.propose("B","nap"), true, "Player can propose a non-aggression pact");
assert.equal(dip.treaty("A","B")?.type, "nap", "A weaker AI should accept a reasonable early-game NAP");
assert.equal(dip.canAttack("A","B"), false, "NAP blocks attacks in both directions");
assert.equal(dip.getDiplomaticStatus("A","B"), "nap", "Active NAP is classified as non-aggression");
assert.equal(dip.getDiplomaticCounts().nap, 1, "Dashboard counts active non-aggression pacts");
assert.deepEqual(Array.from(dip.filterFactionsByDiplomaticStatus("nap")), ["B"], "NAP filter returns only the protected faction");
assert.deepEqual(Array.from(dip.getNeighbouringFactionCounts()), [["B", 1]], "Neighbour counts include only unique enemy municipalities adjacent to player territory");
assert.deepEqual(Array.from(dip.filterFactionsByDiplomaticStatus("all", "", true)), ["B"], "Neighbour-only filtering excludes distant factions");
assert.deepEqual(Array.from(dip.filterFactionsByDiplomaticStatus("all","brávo")), ["B"], "Faction search ignores accents and composes with the selected filter");
assert.equal(dip.getDiplomaticMapColor("B"), "#d6a64f", "Diplomatic map uses amber for non-aggression partners");

assert.equal(dip.canAttack("A","C"), true, "NAP does not block attacks against third parties");
assert.equal(dip.relation("A","B"), 10, "Accepting a NAP improves the shared relationship score");

s.elapsed = 181;
assert.equal(dip.canAttack("A","B"), true, "Expired treaty stops blocking attacks immediately at the game-clock boundary");
assert.equal(dip.getDiplomaticStatus("A","B"), "peace", "Expired NAP is reclassified before cleanup runs");
dip.expire();
assert.equal(dip.treaty("A","B"), null, "NAP expires using the game clock");
assert.equal(dip.canAttack("A","B"), true, "Attacks resume after treaty expiration");
assert.equal(dip.getDiplomaticStatus("A","B"), "peace", "Expired NAP immediately returns to peace classification");
assert.equal(dip.getDiplomaticCounts().peace, 2, "Expired treaty is counted as peace");


dip.importState({relations:[["A::B",40]],treaties:[],proposals:[],wars:[],history:[],cooldowns:[]});
assert.equal(dip.propose("B","alliance"), true, "Player can propose an alliance");
assert.equal(dip.treaty("A","B")?.type, "alliance", "Friendly factions can establish an alliance");
assert.equal(dip.canAttack("A","B"), false, "Alliance blocks attacks");
assert.equal(dip.getDiplomaticStatus("A","B"), "alliance", "Active alliance is classified separately from peace");
assert.equal(dip.getDiplomaticMapColor("B"), "#43b581", "Diplomatic map uses green for allies");

dip.breakTreaty("A","B",true);
assert.equal(dip.treaty("A","B"), null, "Player can break an agreement");
assert.equal(dip.canAttack("A","B"), true, "Breaking an agreement restores attack eligibility");
const reputationBeforeViolation = dip.relation("A","B");
dip.noteAttack("A","B");
assert.ok(dip.relation("A","B") <= reputationBeforeViolation - 50, "Attacking a recently broken ally causes the major reputation penalty");
assert.ok(dip.relation("A","C") < 0, "Other factions react negatively to a treaty violation");

dip.noteAttack("A","C");
assert.equal(dip.atWar("A","C"), true, "An attack establishes a war state");
assert.equal(dip.getDiplomaticStatus("A","C"), "war", "Attack classifies the target as at war");
assert.equal(dip.getDiplomaticMapColor("C"), "#d94f54", "Diplomatic map uses red for enemies");

assert.equal(dip.propose("C","peace"), true, "Player can propose peace during an active war");
assert.equal(dip.treaty("A","C")?.type, "peace", "Peace proposal can establish a peace treaty");
assert.equal(dip.atWar("A","C"), false, "Peace ends the active war");
assert.equal(dip.getDiplomaticStatus("A","C"), "peace", "Peace treaty moves the faction into the peace category");

dip.breakTreaty("A","C",true);
assert.equal(dip.atWar("A","C"), true, "Breaking a peace treaty resumes the war");

dip.importState({relations:[],treaties:[],proposals:[{id:"cancel-me",sender:"A",recipient:"B",type:"nap",status:"pending",createdAt:190,expiresAt:220}],wars:[],history:[],cooldowns:[]});
assert.equal(dip.cancelProposal("cancel-me","A"), true, "A faction can cancel its own pending proposal");
assert.equal(JSON.parse(dip.exportState()).proposals.find(p=>p.id==="cancel-me").status,"cancelled","Cancelled proposals are recorded");

dip.initialize();
s.elapsed = 190;
dip.aiCycle();
const snapshot = JSON.parse(dip.exportState());
const incoming = snapshot.proposals.find(p => p.sender === "B" && p.recipient === "A" && p.status === "pending");
assert.ok(incoming, "AI factions must be able to send proposals to the player");
assert.equal(dip.respond(incoming.id,true,true), true, "Player can accept an incoming AI proposal");
assert.ok(dip.treaty("A","B"), "Accepting an AI proposal creates the treaty");
assert.equal(dip.importState(dip.exportState()), true, "Diplomatic state supports serialization and restoration");

dip.importState({relations:[["A::B",40]],treaties:[],proposals:[],wars:["A::B"],history:[],cooldowns:[]});
assert.equal(dip.propose("B","alliance"), false, "No pact can be proposed during a war");
assert.equal(dip.propose("B","nap"), false);
s.owners.set("c","A");
dip.importState({relations:[["A::C",5]],treaties:[],proposals:[{id:"x",sender:"C",recipient:"A",type:"nap",status:"pending",createdAt:0,expiresAt:999}],wars:["A::C"],history:[],cooldowns:[]});
const pruned=JSON.parse(dip.exportState());
assert.deepEqual([pruned.relations.length,pruned.wars.length,pruned.proposals.length],[0,0,0], "Eliminated factions leave no diplomatic state behind");
s.owners.set("c","C");

assert.deepEqual([...dip.factionBorders("A").keys()], ["B"], "Only factions sharing a border are neighbours");
for (let i = 1; i <= 12; i++) { dip.importState({relations:[["A::C",90]],treaties:[],proposals:[],wars:[],history:[],cooldowns:[],lastAiAt:0}); s.elapsed=200+i*10; dip.aiCycle(); assert.ok(!JSON.parse(dip.exportState()).proposals.some(p=>[p.sender,p.recipient].sort().join()==="A,C"), "AI never negotiates with a distant faction"); }

assert.match(gameSource, /diplomacyCanAttack/, "The combat engine must enforce active treaties");
assert.match(gameSource, /diplomacyNoteAttack/, "Combat must update diplomatic war state");
assert.match(gameSource, /diplomacy\?\.aiCycle/, "AI diplomacy must be called by the existing AI loop");
assert.match(gameSource, /diplomacy\?\.expire/, "Treaty expiration must use the game clock");
assert.match(gameSource, /function saveGame\(/, "Campaign autosave must include diplomatic state");
assert.match(gameSource, /function restoreSavedGame\(/, "Campaign restore must support diplomacy data and older saves");
assert.match(html, /diplomacy\.js/, "Diplomacy module must be loaded by the game");
assert.match(css, /\.diplomacy-panel/, "Diplomacy interface must have responsive styling");
assert.match(source, /getDiplomaticCounts/, "Diplomacy exposes dynamic relationship counts");
assert.match(source, /filterFactionsByDiplomaticStatus/, "Diplomacy exposes relationship filtering");
assert.match(source, /diplomaticTerritoryInfo/, "Diplomatic map provides a territory information panel");
assert.match(gameSource, /function setMapMode\(mode/, "The map UI exposes the existing shared map-mode state handler");
assert.match(gameSource, /getDiplomaticMapColor/, "Map styling uses the authoritative diplomatic status API");
assert.match(html, /<option value="diplomatic">Mapa Diplomático<\\/option>/, "Diplomatic map mode is available in the selector");

console.log("Diplomacy validation passed: relationships, NAP, alliance, peace, AI proposals, combat guards and serialization.");
