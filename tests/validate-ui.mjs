import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [html, game] = await Promise.all([
  readFile(new URL("../index.html", import.meta.url), "utf8"),
  readFile(new URL("../game.js", import.meta.url), "utf8")
]);
const htmlIds = [...html.matchAll(/id="([^"]+)"/g)].map(match => match[1]);
const uniqueIds = new Set(htmlIds);
assert.equal(uniqueIds.size, htmlIds.length, "HTML must not contain duplicate IDs");
const referencedIds = [...new Set(game.split('$("').slice(1).map(part => part.split('"')[0]))];
assert.ok(referencedIds.length > 0, "Game code must contain UI element references to validate");
assert.match(game, /s\.owners\.get\(from\)!==s\.player/, "Attacks must require player ownership of the source municipality");
assert.match(game, /s\.owners\.get\(to\)===s\.player/, "Attacks must reject municipalities already owned by the player");
assert.match(game, /s\.selected&&s\.owners\.get\(s\.selected\)!==s\.player/, "Lost selections must be cleared after ownership changes");
assert.match(game, /1700\/s\.speed/, "AI action frequency must scale consistently with game speed");
const missing = referencedIds.filter(id => !uniqueIds.has(id));
assert.deepEqual(missing, [], `Game code references missing HTML IDs: ${missing.join(", ")}`);
for (const required of ["map", "sidePanel", "startBtn", "pauseBtn", "restartBtn", "dockMap", "dockCommand", "dockRegions"]) {
  assert.ok(uniqueIds.has(required), `Required UI element #${required} is missing`);
}
console.log(`UI validation passed: ${referencedIds.length} referenced IDs exist; ${uniqueIds.size} unique HTML IDs.`);


assert.match(game, /s\.selected=null;s\.inspected=k;refresh\(\);if\(window\.matchMedia\("\(max-width: 850px\)"\)\.matches\)openCommandPanel\(\)/, "Tapping an enemy must open its attack statistics and command panel without attacking immediately");
assert.match(game, /function renderAttackTargets\(\)/, "An inspected enemy must render the combined attack panel");
assert.match(game, /target-confirm-btn/, "The combined attack must have an explicit confirmation action");
assert.match(game, /Confirmar ataque combinado/, "The panel must clearly identify the combined attack confirmation");
assert.match(game, /data-source=/, "The panel must allow selecting multiple friendly municipalities");
assert.match(game, /data-combined-attack=/, "The panel must expose the combined attack action");
assert.match(game, /function attackSourcesForTarget\(to\)/, "All friendly municipalities with valid access to the target must be considered as attack sources");
assert.match(game, /const total=sources\.reduce\(\(sum,k\)=>sum\+\(s\.military\.get\(k\)\|\|0\),0\)/, "Combined strength must sum all selected municipality forces");
assert.match(game, /if\(!sources\.length\|\|total<=defence\)/, "Insufficient combined force must not consume troops");
assert.match(game, /s\.selected=to;s\.inspected=to;s\.attackSources\.clear\(\)/, "A successful combined attack must select the newly captured municipality");
assert.match(game, /if\(owner===s\.player\)\{\s*s\.selected=k;s\.inspected=k;refresh\(\)/, "Selecting a player municipality must show its own statistics");
assert.match(game, /function combinedAttack\(to\)/, "Combined attacks must be resolved as a single confirmed action");
assert.match(game, /MILITARY_MAX=100/, "Each municipality must have a military cap of 100");
assert.match(game, /MILITARY_BASE_REGEN=1/, "Each municipality must regenerate one military point per second");
assert.match(game, /REGION_MILITARY_BONUS=1/, "A completed NUTS III region must add one local military regeneration point");
assert.match(game, /function regenerateMilitary\(\)/, "Military regeneration must be automatic");
assert.match(game, /function regionCompletedBy\(region,owner\)/, "The regional military bonus must require full regional ownership");
assert.match(game, /attackPower<=defencePower/, "A municipality cannot attack a target with equal or greater defence");
assert.doesNotMatch(game, /s\.points|COST=10|awardRegionBonus|REGION_BONUS/, "The global economic points system must be removed");

assert.match(game, /if\(!s\.chosenStart\|\|!s\.byId\.has\(s\.chosenStart\)\)/, "Starting a game must validate the selected municipality");
assert.match(game, /function setRegionBoundaryVisibility\(visible\)/, "NUTS III boundary layers must be explicitly shown and hidden when switching views");





assert.match(game, /s\.map\.invalidateSize\(\{pan:false\}\)/, "Map dimensions must be refreshed after switching views");


assert.match(html, /id="factionScreen"/, "The game must open on a dedicated faction selection screen");
for (const required of ["factionSearch", "factionRegion", "factionList", "factionStartBtn", "factionSelectedName"]) {
  assert.ok(uniqueIds.has(required), `Faction selection screen is missing #${required}`);
}
assert.match(game, /function renderFactionPicker\(\)/, "Faction selection must render the municipality picker from loaded map data");
assert.ok(!game.includes("found.slice(0,100)"), "The faction picker must not hide municipalities after the first 100");
assert.match(game, /if\(s\.selected\)\{const holder=[^;]+;s\.inspected=k;refresh\(\);if\(window\.matchMedia\("\(max-width: 850px\)"\)\.matches\)openCommandPanel\(\)/, "Selecting an enemy target must open the command panel on mobile");
assert.match(game, /function selectFaction\(k\)/, "Faction selection must store the chosen starting municipality");
assert.ok(game.includes("geo.features.length!==308"), "The selection screen must use the validated 308-municipality dataset");
assert.match(game, /factionScreen.*classList\.add\("is-hidden"\)/, "Starting the campaign must dismiss the faction selection screen");

assert.match(game, /await adjacency\(\)/, "Game loading must wait for the local adjacency network");
for (const pane of [...game.matchAll(/getPane\("([^"]+)"\)/g)].map(m => m[1])) {
  assert.ok(game.includes(`createPane("${pane}")`), `Pane "${pane}" is used but never created`);
}

const sw = await readFile(new URL("../sw.js", import.meta.url), "utf8");
assert.doesNotMatch(html + game, /(src|href)="https?:\/\/[^"]+\.(js|css)"|turf\./, "The game must not depend on remote libraries");
for (const path of sw.match(/const CORE=\[(.*?)\]/)[1].split(",").map(entry => entry.replaceAll('"', ""))) {
  if (path !== "./") await readFile(new URL(`../${path}`, import.meta.url));
}
console.log("Offline asset list validation passed.");
