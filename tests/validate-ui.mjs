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
assert.match(game, /s\.owners\.get\(k\)!==s\.player/, "Combined attacks must only use player-owned source municipalities");
assert.match(game, /s\.owners\.get\(to\)===s\.player/, "Attacks must reject municipalities already owned by the player");
assert.match(game, /s\.selected&&s\.owners\.get\(s\.selected\)!==s\.player/, "Lost selections must be cleared after ownership changes");
assert.match(game, /function aiInterval\(\)/, "AI action frequency must use the selected difficulty and game speed");
assert.match(game, /DIFFICULTIES=Object\.freeze/, "All three difficulty configurations must be defined centrally");
assert.match(game, /function aiPlanForTarget\(faction,to\)/, "AI attack planning must use the shared individual/combined attack rules");
const missing = referencedIds.filter(id => !uniqueIds.has(id));
assert.deepEqual(missing, [], `Game code references missing HTML IDs: ${missing.join(", ")}`);
for (const required of ["map", "sidePanel", "startBtn", "pauseBtn", "restartBtn", "dockMap", "dockCommand", "difficultyPicker", "difficultyDescription", "difficultyBadge", "difficultyName"]) {
  assert.ok(uniqueIds.has(required), `Required UI element #${required} is missing`);
}
console.log(`UI validation passed: ${referencedIds.length} referenced IDs exist; ${uniqueIds.size} unique HTML IDs.`);


assert.match(game, /s\.selected=null;s\.inspected=k;buildAttackPlan\(k,s\.player\)/, "Tapping an enemy must prepare an attack without exposing target statistics");
assert.match(game, /Painel de ataque aberto\. Escolhe Individual ou Combinado\./, "The command panel must not display enemy statistics");
assert.match(game, /Escolhe Individual ou Combinado no painel de ataque\./, "Enemy tap feedback must point to the attack-only panel");
assert.match(game, /Território inimigo · Toca para abrir o painel de ataque/, "Enemy hover tooltips must not expose target statistics");
assert.match(game, /function renderAttackTargets\(\)/, "An inspected enemy must render the combined attack panel");
assert.match(game, /PREPARAR ATAQUE/, "Friendly target buttons must open the attack panel");
assert.match(game, /Painel de ataque aberto/, "Enemy selection must not show target statistics");
assert.match(game, /function buildAttackPlan\(to,attacker=s\.player,percentage=s\.attackCommitment,sourceIds=null,mode=s\.attackMode\)/, "Every eligible municipality calculates its own commitment percentage");
assert.match(game, /PREPARAR ATAQUE/, "Friendly target list must route into the attack-only panel");
assert.match(game, /function attackSourcesForTarget\(to,attacker=s\.player\)/, "All friendly municipalities with valid access to the target must be considered as attack sources");
assert.match(game, /function executeCombinedAttack\(to,attacker,plan\)/, "Player and AI attacks must use the same combined-force resolver");
assert.match(game, /committed=Math\.floor\(available\*commitment\/100\)/, "Each source rounds its own committed troops down independently");
assert.match(game, /if\(plan\.total<=plan\.defence\)/, "Failed attacks spend committed troops without capturing the target");
assert.match(game, /attackCooldownUntil/, "Repeated player confirmations are rate-limited");
assert.match(game, /plan\.targetOwner/, "Combat revalidates target ownership before troop deductions");
assert.match(game, /s\.selected=to;s\.inspected=to;refresh\(\)/, "A successful combined attack selects the newly captured municipality");
assert.match(game, /if\(owner===s\.player\)\{s\.selected=k;s\.inspected=k\}/, "Selecting a player municipality must show its own statistics");
assert.match(game, /function combinedAttack\(to,percentage=s\.attackCommitment,mode=s\.attackMode,expectedPlan=null\)/, "Player attacks must execute the exact reviewed plan through the shared resolver");
assert.match(game, /active\.slice\(0,Math\.min\(config\.maxFactionsPerCycle,active\.length\)\)/, "AI processing capacity must scale with the selected difficulty");
assert.match(game, /buildAttackPlan\(to,faction,percentage,null,"individual"\)/, "AI uses the same percentage calculation as the player");
assert.match(game, /function aiTactic\(faction\)/, "AI tactic is derived from the selected difficulty");
assert.match(game, /function aiCommitment\(faction,to\)/, "AI chooses tactical percentages per target");
assert.match(game, /config\.minCommitment/, "AI commitment ranges must be difficulty-dependent");
assert.match(game, /buildAttackPlan\(to,faction,percentage,null,"combined"\)/, "AI combined attacks must include every eligible local municipality");
assert.match(game, /function setAttackMode\(mode\)/, "Player must be able to choose Individual or Combined attack mode");
assert.match(game, /tieBreak,tiedSources/, "Individual attacks must expose exact-tie random selection for validation");
assert.match(game, /Painel de ataque aberto/, "Enemy inspection must open a dedicated attack action panel");
assert.match(game, /MILITARY_MAX=100/, "Each municipality must have a military cap of 100");
assert.match(game, /MILITARY_BASE_REGEN=1/, "Each municipality must regenerate one military point per second");
assert.match(game, /REGION_MILITARY_BONUS=1/, "A completed NUTS III region must add one local military regeneration point");

assert.match(game, /function regenerateMilitary\(\)/, "Military regeneration must be automatic");
assert.match(game, /function factionCapacityStats\(owner\)/, "Faction saturation must be calculated from owned municipalities");
assert.match(game, /multiplier:Math\.max\(1,Math\.min\(2,1\+percentageAtCapacity\)\)/, "Faction regeneration multiplier must remain between 1x and 2x");
assert.match(game, /regenRate\(k,capacityByFaction\.get\(owner\)\)/, "Regeneration must use each faction own saturation");
assert.match(html, /dashboard\.css\?v=\d{8}-[a-z0-9]+/, "The dashboard stylesheet cache must be refreshed for the attack-only UI");
assert.match(html, /dashboard\.js\?v=\d{8}-[a-z0-9]+/, "The dashboard script cache must be refreshed for direct attack execution");
assert.match(game, /function regionCompletedBy\(region,owner\)/, "The regional military bonus must require full regional ownership");
assert.match(game, /function factionRegionStats\(owner\)/, "Faction-wide NUTS III completion and partial progress must use live map ownership");
const dashboard = await readFile(new URL("../dashboard.js", import.meta.url), "utf8");
assert.match(dashboard, /attackModeSelector\(plan\)/, "Individual / Combined choices must be rendered in the attack-only panel");
assert.match(dashboard, /function attackOnlyModalHTML\(m\)/, "Enemy taps must open a dedicated attack-only panel");
assert.match(dashboard, /data-act="do-attack"/, "The attack-only panel must expose a direct attack action");
assert.match(dashboard, /if \(!mine && cur\.attackOnly\)/, "Enemy inspection must bypass the enemy statistics dashboard");
assert.doesNotMatch(dashboard, /patch\(root, headHTML\(k, m\) \+ \(mine \? '' : attackModeSelector/, "The enemy municipality dashboard must not render attack-mode choices");
assert.match(dashboard, /cur\.confirm\?\.type === "attack"/, "Changing attack mode must keep the attack dialog open and recalculate its preview");
assert.match(dashboard, /function regenerationBreakdown\(k\)/, "The municipality dashboard must render the engine's exact regeneration breakdown");
assert.match(dashboard, /function factionRegionSummary\(owner\)/, "The military tab must display faction-wide NUTS III completion and progress");
assert.match(dashboard, /DECOMPOSIÇÃO DA REGENERAÇÃO/, "The breakdown must be visible to the player");
assert.match(dashboard, /Monopólio de recursos/, "The regeneration breakdown must show livestock/agriculture monopoly bonuses separately from geology");

assert.match(game, /saturationBonus,otherBonus,total,breakdown:\{base:MILITARY_BASE_REGEN,region:regionBonus,saturation:saturationBonus,other:otherBonus,total,geology:\(rawTotal\+saturationBonus\)\*geologyBonus,resources:\(rawTotal\+saturationBonus\)\*resourceBonus\}/, "The engine must expose one structured, auditable regeneration breakdown including geology and resource sources");
assert.match(game, /factionRegionStats,regenerateMilitary/, "The dashboard must receive the engine's regional statistics helper");
assert.match(game, /wins:total>defence/, "A municipality is conquered only when attacking troops strictly exceed defence");
assert.doesNotMatch(game, /s\.points|COST=10|awardRegionBonus|REGION_BONUS/, "The global economic points system must be removed");

assert.match(game, /expectedPlan\|\|buildAttackPlan\(to,s\.player,percentage,null,mode\)/, "The confirmed attack must use the exact preview plan rather than selecting a new random source");
assert.match(game, /function validateAttackBeforeExecution\(to,attacker,plan\)/, "The combat engine must revalidate target, strongest source, every participant and per-source rounding immediately before spending troops");
assert.match(game, /strongest-source-changed/, "Individual attack confirmation must reject a source that is no longer strongest");
assert.match(game, /source-troops-changed/, "Combined attack confirmation must reject any changed source troop count");
assert.match(game, /attackSourcesForTarget,targetsForOwner/, "The dashboard must read the engine's exact eligible-source list");
assert.match(dashboard, /function calculateAttackIntelligence\(/, "The attack popup must calculate a reusable tactical forecast");
assert.match(dashboard, /function calculateDefensiveExposure\(/, "The attack popup must classify defensive exposure for every participating municipality");
assert.match(dashboard, /function calculateAttackEfficiency\(/, "The attack popup must explain attack efficiency");
assert.match(dashboard, /function calculateAttackComparison\(/, "The attack popup must compare Individual and Combined plans");
assert.match(dashboard, /combinedAttack\(k,commitment,mode,fresh\.plan\)/, "The final attack must pass the reviewed forecast to the combat engine");
assert.doesNotMatch(dashboard, /review-attack|back-review|confirmStage|reviewSignature|staleReview/, "The attack panel must not contain a second review or confirmation stage");
assert.match(dashboard, /if \(!cur\?\.attackOnly \|\| !cur\.confirm \|\| cur\.confirm\.type !== "attack"\) return;/, "The direct attack action must only execute from an active enemy attack panel");


assert.match(game, /if\(!s\.chosenStart\|\|!s\.byId\.has\(s\.chosenStart\)\)/, "Starting a game must validate the selected municipality");
assert.match(game, /function setRegionBoundaryVisibility\(visible\)/, "NUTS III boundary layers must be explicitly shown and hidden when switching views");





assert.match(game, /s\.map\.invalidateSize\(\{pan:false\}\)/, "Map dimensions must be refreshed after switching views");


assert.match(html, /id="factionScreen"/, "The game must open on a dedicated faction selection screen");
for (const required of ["factionSearch", "factionRegion", "factionList", "factionStartBtn", "factionSelectedName"]) {
  assert.ok(uniqueIds.has(required), `Faction selection screen is missing #${required}`);
}
assert.match(game, /function renderFactionPicker\(\)/, "Faction selection must render the municipality picker from loaded map data");
assert.match(html, /data-difficulty="easy"/, "Easy difficulty must be selectable");
assert.match(html, /data-difficulty="normal"/, "Normal difficulty must be selectable");
assert.match(html, /data-difficulty="hard"/, "Hard difficulty must be selectable");
assert.ok(!game.includes("found.slice(0,100)"), "The faction picker must not hide municipalities after the first 100");
assert.match(game, /s\.selected=null;s\.inspected=k;buildAttackPlan\(k,s\.player\)/, "Selecting an enemy target must automatically prepare the required force");
assert.match(game, /function selectFaction\(k\)/, "Faction selection must store the chosen starting municipality");
assert.ok(game.includes("geo.features.length!==308"), "The selection screen must use the validated 308-municipality dataset");
assert.match(game, /factionScreen.*classList\.add\("is-hidden"\)/, "Starting the campaign must dismiss the faction selection screen");

assert.match(game, /await adjacency\(\)/, "Game loading must wait for the local adjacency network");
for (const pane of [...game.matchAll(/getPane\("([^"]+)"\)/g)].map(m => m[1])) {
  assert.ok(game.includes(`createPane("${pane}")`), `Pane "${pane}" is used but never created`);
}

const sw = await readFile(new URL("../sw.js", import.meta.url), "utf8");
assert.match(sw, /portugal-battle-royal-pwa-v\d+/, "The service worker cache must be bumped for direct attack execution");
assert.doesNotMatch(html + game, /(src|href)="https?:\/\/[^"]+\.(js|css)"|turf\./, "The game must not depend on remote libraries");
for (const path of sw.match(/const CORE=\[(.*?)\]/)[1].split(",").map(entry => entry.replaceAll('"', ""))) {
  if (path !== "./") await readFile(new URL(`../${path}`, import.meta.url));
}
console.log("Offline asset list validation passed.");

assert.doesNotMatch(html + game, /dockRegions/, "The duplicated bottom regions button must stay removed");
assert.ok(uniqueIds.has("mapModeSelect"), "The five map modes must be available through one compact selector");
assert.match(html, /id="mapModeSelect"[\s\S]*?<option value="standard">Mapa Padrão<\/option>[\s\S]*?<option value="diplomatic">Mapa Diplomático<\/option>[\s\S]*?<option value="geology">Mapa Geológico<\/option>[\s\S]*?<option value="livestock">Pecuária<\/option>[\s\S]*?<option value="agriculture">Agricultura<\/option>/, "The selector must retain all five existing map modes");
assert.doesNotMatch(html, /data-map-mode=/, "The old horizontal map-mode tabs must be removed");
assert.match(game, /const selector=\$\("mapModeSelect"\);if\(selector\)\{selector\.value=mode;selector\.disabled=!s\.running\}/, "Map selection must stay synchronized with the existing map-mode state");
assert.match(game, /\$\("mapModeSelect"\)\.addEventListener\("change",e=>setMapMode\(e\.target\.value\)\)/, "Changing the dropdown must immediately use the existing map-mode handler");
