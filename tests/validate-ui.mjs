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


assert.match(game, /if\(s\.selected\)\{s\.inspected=k;refresh\(\);if\(window\.matchMedia\("\(max-width: 850px\)"\)\.matches\)openCommandPanel\(\);const adjacent=/, "Tapping an enemy municipality must select it as a target and open mobile command panel without immediately attacking");
assert.match(game, /function renderAttackTargets\(\)/, "A map-selected enemy must be rendered as an explicit attack target");
assert.match(game, /target-confirm-btn/, "The selected enemy must have a clear attack confirmation action");
assert.match(game, /Confirma o ataque no painel de operações/, "Map target selection must ask the player to confirm the attack in the command panel");

assert.match(game, /if\(owner===s\.player\)\{s\.selected=k;s\.inspected=k;refresh\(\);toast\(nm\(f\)\+" selecionado como origem do ataque\."\);return\}/, "Selecting a player municipality must keep the map open so the player can tap the enemy target");
assert.match(game, /Não é adjacente à origem do ataque/, "Non-adjacent enemy inspection must explain why it cannot be attacked without clearing the source");
assert.match(game, /Não é adjacente à origem selecionada/, "The attack panel must explain non-adjacency");
assert.ok(game.includes('mas precisas de "+COST+" pontos'), "The game must explain insufficient attack points");
assert.match(game, /if\(!s\.chosenStart\|\|!s\.byId\.has\(s\.chosenStart\)\)/, "Starting a game must validate the selected municipality");
assert.match(game, /function setRegionBoundaryVisibility\(visible\)/, "NUTS III boundary layers must be explicitly shown and hidden when switching views");
assert.match(game, /weight:8,opacity:\.98/, "NUTS III boundary halo must be thick and visible");
assert.match(game, /weight:4\.5,opacity:1/, "NUTS III boundary core must remain clearly visible");
assert.match(game, /function awardRegionBonus\(k\)/, "Completing a NUTS III region must award a regional bonus");
assert.match(game, /const REGION_BONUS=50/, "NUTS III completion bonus must be 50 points");
assert.match(game, /members\.every\(member=>s\.owners\.get\(member\)===s\.player\)/, "Regional bonus must require every municipality in the region to be player-owned");
assert.match(game, /s\.regionBonusClaimed\.has\(region\)/, "A regional bonus must not be farmable repeatedly");
assert.match(game, /s\.regionBonusClaimed\.clear\(\)/, "Regional bonus eligibility must reset for a new game");
assert.match(game, /s\.map\.invalidateSize\(\{pan:false\}\)/, "Map dimensions must be refreshed after switching views");


assert.match(html, /id="factionScreen"/, "The game must open on a dedicated faction selection screen");
for (const required of ["factionSearch", "factionRegion", "factionList", "factionStartBtn", "factionSelectedName"]) {
  assert.ok(uniqueIds.has(required), `Faction selection screen is missing #${required}`);
}
assert.match(game, /function renderFactionPicker\(\)/, "Faction selection must render the municipality picker from loaded map data");
assert.ok(!game.includes("found.slice(0,100)"), "The faction picker must not hide municipalities after the first 100");
assert.match(game, /if\(s\.selected\)\{s\.inspected=k;refresh\(\);if\(window\.matchMedia\("\(max-width: 850px\)"\)\.matches\)openCommandPanel\(\)/, "Selecting an enemy target must open the command panel on mobile");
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
