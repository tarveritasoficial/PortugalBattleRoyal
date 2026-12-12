// Plays the real game in headless Chromium on a phone-sized touch screen.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const { chromium, devices } = createRequire(import.meta.url)("playwright");
const root = fileURLToPath(new URL("..", import.meta.url));
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".geojson": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webmanifest": "application/manifest+json" };
const server = createServer(async (req, res) => {
  const path = normalize(new URL(req.url, "http://x").pathname);
  try {
    const body = await readFile(join(root, path.endsWith("/") ? `${path}index.html` : path));
    res.writeHead(200, { "Content-Type": types[extname(path) || ".html"] || "application/octet-stream" }).end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0, resolve));
const url = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch();

async function open(options = devices["iPhone 13"], existing) {
  const context = existing ?? await browser.newContext({ serviceWorkers: "block", ...options });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  // Expose the Leaflet map to the tests so they can tap real geographic positions.
  await page.addInitScript(() => {
    let leaflet;
    Object.defineProperty(window, "L", { configurable: true, get: () => leaflet, set: value => { leaflet = value; value.Map.addInitHook(function () { window.testMap = this; }); } });
  });
  await page.goto(url);
  await page.waitForSelector(".faction-option", { timeout: 30000 });
  await page.waitForSelector("#loading", { state: "hidden" });
  return { context, page, errors };
}

const PLACES = { lisboa: ["1106", 38.74, -9.15], beja: ["0205", 38.0, -7.9] };

async function campaign(code = "1106", options, weakEnemies = false) {
  const game = await open(options);
  if (weakEnemies) await game.page.evaluate(() => { Math.random = () => 0; });
  await game.page.locator(`[data-faction="${code}"]`).click();
  await game.page.locator("#factionStartBtn").click();
  await game.page.waitForSelector("#factionScreen", { state: "hidden" });
  return game;
}

async function tapPlace(page, [, lat, lng]) {
  const point = await page.evaluate(([lat, lng]) => {
    window.testMap.setView([lat, lng], 10, { animate: false });
    const box = window.testMap.getContainer().getBoundingClientRect();
    const spot = window.testMap.latLngToContainerPoint([lat, lng]);
    return { x: box.x + spot.x, y: box.y + spot.y };
  }, [lat, lng]);
  await page.waitForTimeout(300);
  await page.touchscreen.tap(point.x, point.y);
}

const LANDSCAPE = { viewport: { width: 915, height: 412 }, hasTouch: true, isMobile: true };

const tests = {
  async "play again works with a panel open, and nothing is left open or links out of the game"() {
    const { page, errors } = await campaign("1106");
    assert.equal(await page.locator(".leaflet-control-attribution a").count(), 0, "a stray tap on the map credit must not leave the game");
    const finish = () => page.evaluate(() => { for (const k of PBR.s.owners.keys()) PBR.s.owners.set(k, PBR.s.player); PBR.s.paused = false; PBR.refresh(); });
    await page.locator("#dockDiplomacy").tap();
    await finish();
    await page.locator("#resultModal").waitFor();
    await page.locator("#playAgainBtn").tap({ timeout: 3000 });
    assert.ok(await page.locator("#factionScreen").isVisible());
    assert.ok(await page.locator("#diplomacyPanel").isHidden());
    await page.locator('[data-faction="1106"]').tap();
    await page.locator("#factionStartBtn").tap();
    await page.locator("#dockCommand").tap();
    await finish();
    await page.locator("#playAgainBtn").tap({ timeout: 3000 });
    assert.equal(await page.locator("#sidePanel.open").count(), 0, "the command drawer is closed for the next campaign");
    assert.deepEqual(errors, []);
    await page.context().close();
  },

  async "geology monopolies activate, stack once, apply +10% and are lost"() {
    const { page, errors } = await campaign("0205");
    await page.evaluate(() => PBR.geology.ready);
    const r = await page.evaluate(() => {
      PBR.s.paused = true;
      const take = (ids, owner) => { ids.forEach(k => PBR.s.owners.set(k, owner)); PBR.refresh(); };
      const G = PBR.geology, me = PBR.s.player, gabbro = G.members.get("gabbro"), basalt = G.members.get("basalt");
      const out = { before: PBR.regenRate(me).total, empty: G.monopoliesOf(me) };
      take(gabbro, me);
      out.one = G.monopoliesOf(me); out.rate = PBR.regenRate(me); out.cap = PBR.maxMilitary(me);
      take(basalt, me);
      out.two = G.monopoliesOf(me).length; out.twoBonus = G.regenBonus(me);
      PBR.saveGame();
      const saved = localStorage.getItem("pbr:save:v1"); // every refresh autosaves, so keep this snapshot
      take([gabbro[1]], gabbro[1]);
      out.lost = G.monopoliesOf(me); take(basalt.slice(0, 1), basalt[0]);
      out.none = G.regenBonus(me); out.notices = document.getElementById("geologyNotices").textContent;
      localStorage.setItem("pbr:save:v1", saved);
      out.restored = PBR.continueSavedGame() && G.monopoliesOf(PBR.s.player).length;
      PBR.s.paused = true;
      const rival = PBR.s.byId.has("1106") ? "1106" : null;
      take(gabbro, rival); out.rival = G.monopoliesOf(rival); out.rivalBonus = G.regenBonus(rival);
      return out;
    });
    assert.deepEqual(r.empty, []);
    assert.deepEqual(r.one, ["gabbro"]);
    assert.ok(Math.abs(r.rate.total - (r.rate.rawTotal * r.rate.multiplier) * 1.1) < 1e-9, "+10% on top of the existing regeneration");
    assert.equal(r.cap, 100, "military capacity is unchanged");
    assert.equal(r.two, 2);
    assert.equal(r.twoBonus, 0.1, "two monopolies do not multiply the bonus");
    assert.deepEqual(r.lost, ["basalt"]);
    assert.equal(r.none, 0);
    assert.match(r.notices, /Perdeste o monopólio/);
    assert.equal(r.restored, 2, "monopolies survive save and load");
    assert.deepEqual(r.rival, ["gabbro"]);
    assert.equal(r.rivalBonus, 0.1, "AI factions get the same bonus");
    await page.evaluate(() => { PBR.s.paused = true; });
    page.on("dialog", dialog => dialog.accept());
    await page.evaluate(() => document.getElementById("restartBtn").click());
    assert.deepEqual(await page.evaluate(() => PBR.geology.monopoliesOf("1106")), [], "a new game has no leftover monopoly");
    assert.deepEqual(errors, []);
  },

  async "geology map colours all 308, shows details and the dashboard highlights a group"() {
    const { page, errors } = await campaign("1106");
    await page.evaluate(() => { PBR.geology.ready; PBR.s.paused = true; });
    await page.locator("#mapModeSelect").selectOption("geology");
    const wrong = await page.evaluate(() => {
      let bad = 0;
      PBR.s.layer.eachLayer(l => { const g = PBR.geology.resourceOf(PBR.id(l.feature)); if (!g || l.options.fillColor !== PBR.geology.GROUPS[g].color) bad++; });
      return bad;
    });
    assert.equal(wrong, 0);
    assert.equal(await page.locator(".geo-chip").count(), 7);
    await tapPlace(page, PLACES.beja);
    await page.locator("#geologyInfo").waitFor();
    assert.match(await page.locator("#geologyInfo").textContent(), /Gabros.*Estimativa/s);
    assert.ok(await page.locator("#muniDash").isHidden(), "inspection only: no municipality dashboard");
    await page.locator('#geologyLegend [data-geo="panel"]').tap();
    assert.equal(await page.locator(".geo-card").count(), 7);
    await page.locator('[data-geo="missing"][data-group="gabbro"]').tap();
    assert.equal(await page.locator('.geo-card[data-group="gabbro"] .geo-missing button').count(), 2);
    await page.locator('[data-geo="highlight"][data-group="gabbro"]').tap();
    assert.ok(await page.locator("#geologyPanel").isHidden());
    const faded = await page.evaluate(() => { let n = 0; PBR.s.layer.eachLayer(l => { if (l.options.fillOpacity < 0.2) n++; }); return n; });
    assert.equal(faded, 306, "only the two gabbro municipalities stay highlighted");
    await page.locator("#mapModeSelect").selectOption("standard");
    assert.ok(await page.locator("#geologyLegend").isHidden());
    const restored = await page.evaluate(() => { let dashed = 0; PBR.s.layer.eachLayer(l => { if (l.options.dashArray) dashed++; }); return dashed; });
    assert.equal(restored, 0);
    assert.deepEqual(errors, []);
  },

  async "geology steers the AI by difficulty without changing attack rules"() {
    const { page, errors } = await campaign("1106");
    const r = await page.evaluate(async () => {
      await PBR.geology.ready; PBR.s.paused = true;
      const G = PBR.geology, [beja, cuba] = G.members.get("gabbro");
      PBR.s.owners.set("0201", beja); PBR.s.owners.set(beja, beja);
      const score = level => G.aiScore(beja, cuba, PBR.DIFFICULTIES[level]);
      const out = { easy: score("easy"), normal: score("normal"), hard: score("hard") };
      PBR.s.owners.set(cuba, "1106");
      const defence = PBR.buildAttackPlan(cuba, beja).defence;
      out.sameDefence = defence === Math.floor(PBR.s.military.get(cuba));
      return out;
    });
    assert.ok(r.easy < r.normal && r.normal < r.hard, JSON.stringify(r));
    assert.ok(r.sameDefence);
    assert.deepEqual(errors, []);
  },

  async "the three geographic levels switch the map, and regions can be selected and inspected"() {
    const { page, errors } = await campaign("1106", devices["Pixel 5"], true);
    await page.evaluate(() => { PBR.s.paused = true; });
    assert.deepEqual(await page.locator(".view-btn").evaluateAll(list => list.map(b => [b.dataset.view, b.textContent])), [["municipality", "Municípios"], ["nuts", "NUTS III"], ["nuts2", "NUTS II"]]);
    assert.doesNotMatch(await page.locator("body").innerText(), /NUTS I(?!I)/);
    assert.ok(await page.locator("#regionCard").isHidden(), "the municipality view has no region picker");
    const borders = prop => page.evaluate(prop => { const found = new Set(); PBR.s.map.eachLayer(l => { if (l.options.pane === "regions" && l.feature?.properties[prop]) found.add(l.feature.properties[prop]); }); return found.size; }, prop);
    for (const [view, prop, size, region] of [["nuts", "NUTIII_DSG", 25, "DOURO"], ["nuts2", "NUTII_DSG", 7, "Centro"]]) {
      await page.locator(`[data-view="${view}"]`).tap();
      await page.waitForFunction(prop => { let shown = false; PBR.s.map.eachLayer(l => { shown ||= l.options.pane === "regions" && Boolean(l.feature?.properties[prop]); }); return shown; }, prop);
      assert.equal(await borders(prop), size);
      assert.equal(await borders(prop === "NUTII_DSG" ? "NUTIII_DSG" : "NUTII_DSG"), 0, "only one level of borders at a time");
      assert.equal(await page.locator("#regionSelect option").count(), size);
      await page.locator("#regionSelect").selectOption(region);
      const members = await page.evaluate(([view, region]) => PBR.s[view === "nuts" ? "regionMembers" : "nuts2Members"].get(region).length, [view, region]);
      assert.equal(await page.locator("#regionCount").textContent(), `0/${members}`);
      await page.locator("#regionToggle").tap();
      assert.equal(await page.locator("#regionList [data-municipality]").count(), members);
      await page.locator("#regionToggle").tap();
    }
    await page.evaluate(() => PBR.saveGame());
    assert.ok(await page.evaluate(() => PBR.continueSavedGame() && PBR.s.view === "nuts2"), "the chosen level survives save and load");
    await page.locator("#regionToggle").tap();
    await page.locator("#regionSelect").selectOption("Norte");
    await page.locator('#regionList [data-region="DOURO"]').tap();
    assert.equal(await page.evaluate(() => PBR.s.view), "nuts");
    assert.equal(await page.locator("#regionSelect").inputValue(), "DOURO");
    await page.locator("#regionList [data-municipality]").first().tap();
    await page.locator("#muniDashModal:not(.hidden)").waitFor(); // same attack panel as a tap on the map
    await page.locator('#muniDashModal [data-act="cancel"]').tap();
    await page.locator('[data-view="municipality"]').tap();
    assert.ok(await page.locator("#regionCard").isHidden());
    assert.equal(await borders("NUTIII_DSG") + await borders("NUTII_DSG"), 0);
    assert.deepEqual(errors, []);
    await page.context().close();
  },

  async "map controls never overlap each other on small phones"() {
    for (const [width, height] of [[320, 568], [360, 740]]) {
      const { page, errors } = await campaign("1106", { viewport: { width, height }, hasTouch: true, isMobile: true });
      const overlapping = () => page.evaluate(() => {
        const boxes = [".view-switch", "#regionCard", "#areaSelect", ".map-mode-select-wrap", ".dip-map-picker", ".geo-legend", ".diplomatic-map-legend", ".map-legend", "#openPanelFab", "#mobileBottomDock"]
          .map(sel => [sel, document.querySelector(sel)?.getBoundingClientRect()]).filter(([, r]) => r?.width && r.height);
        return boxes.flatMap(([a, p], i) => boxes.slice(i + 1).filter(([, q]) => p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom).map(([b]) => `${a} × ${b}`));
      });
      assert.deepEqual(await overlapping(), [], `${width}px standard map`);
      // Phones use different system fonts: the layout must also hold with much wider text.
      const wide = await page.addStyleTag({ content: "*{font-family:'DejaVu Sans',Verdana,sans-serif!important;letter-spacing:.6px!important}" });
      assert.deepEqual(await overlapping(), [], `${width}px standard map, wide font`);
      await wide.evaluate(node => node.remove());
      await page.locator("#mapModeSelect").selectOption("diplomatic");
      assert.deepEqual(await overlapping(), [], `${width}px diplomatic map`);
      await page.locator("#mapModeSelect").selectOption("standard");
      await page.locator('[data-view="nuts2"]').click();
      await page.locator("#regionCard").waitFor();
      assert.deepEqual(await overlapping(), [], `${width}px NUTS II view`);
      assert.deepEqual(errors, []);
    }
  },
  async "a wide phone held sideways gets the touch layout, with the dashboard inside the screen"() {
    const { page, errors } = await campaign("1106", LANDSCAPE);
    assert.equal(await page.locator("#mobileBottomDock").isVisible(), true);
    assert.equal(await page.locator("#sidePanel.open").count(), 0);
    await page.evaluate(() => PBR.mapClick("1106"));
    await page.waitForTimeout(400);
    const dash = await page.locator("#muniDash").boundingBox(), dock = await page.locator("#mobileBottomDock").boundingBox();
    assert.ok(dash.y >= 40 && dash.y + dash.height <= dock.y, JSON.stringify({ dash, dock }));
    await page.locator("#muniDash .md-toggle").tap();
    await page.locator('#muniDash [data-tab="reg"]').tap();
    assert.equal(await page.locator('#muniDash [data-tab="reg"]').getAttribute("aria-selected"), "true");
    assert.deepEqual(errors, []);
  },
  async "loads all 308 factions without errors"() {
    const { page, errors } = await open();
    assert.equal(await page.locator(".faction-option").count(), 308);
    assert.deepEqual(errors, []);
  },
  async "mobile diplomacy panel negotiates a non-aggression pact"() {
    const { page, errors } = await campaign("1106", undefined, true);
    await page.locator("#dockDiplomacy").click();
    await page.locator("#diplomacyPanel.open").waitFor();
    await page.locator(".dip-faction").first().click();
    const target = await page.locator(".dip-faction.selected").getAttribute("data-id");
    await page.locator('.dip-btn[data-dip="propose"][data-type="nap"]').click();
    await page.locator(".dip-active").waitFor();
    const result = await page.evaluate(targetId => ({
      type: PBR.diplomacy.treaty(PBR.s.player, targetId)?.type,
      blocked: PBR.diplomacy.canAttack(PBR.s.player, targetId),
      thirdPartyAllowed: PBR.diplomacy.canAttack(PBR.s.player, [...new Set(PBR.s.owners.values())].find(id => id !== PBR.s.player && id !== targetId))
    }), target);
    assert.equal(result.type, "nap");
    assert.equal(result.blocked, false);
    assert.equal(result.thirdPartyAllowed, true);
    await page.locator("[data-dip-close]").click();
    assert.equal(await page.locator("#diplomacyPanel.open").count(), 0);
    assert.deepEqual(errors, []);
  },
  async "diplomacy filters and diplomatic map show the live relationship state"() {
    const { page, errors } = await campaign("1106", undefined, true);
    const ids = await page.evaluate(() => [...new Set(PBR.s.owners.values())].filter(id => id !== PBR.s.player).slice(0, 4));
    const [war, nap, alliance, peace] = ids;
    await page.evaluate(({ war, nap, alliance }) => {
      const player = PBR.s.player;
      const key = (a, b) => [String(a), String(b)].sort().join("::");
      PBR.diplomacy.importState({
        relations: [[key(player, alliance), 40]],
        treaties: [
          [key(player, nap), { id: "test-nap", a: player, b: nap, type: "nap", createdAt: 0, expiresAt: 180 }],
          [key(player, alliance), { id: "test-alliance", a: player, b: alliance, type: "alliance", createdAt: 0, expiresAt: 240 }]
        ],
        wars: [key(player, war)], proposals: [], history: [], cooldowns: [], brokenTreaties: []
      });
    }, { war, nap, alliance });
    await page.locator("#dockDiplomacy").click();
    await page.locator("#diplomacyPanel.open").waitFor();
    assert.equal(await page.locator("#dipCount-war").textContent(), "1");
    assert.equal(await page.locator("#dipCount-nap").textContent(), "1");
    assert.equal(await page.locator("#dipCount-alliance").textContent(), "1");
    assert.equal(await page.locator("#dipCount-peace").textContent(), "304");
    for (const [status, target] of [["war", war], ["nap", nap], ["alliance", alliance], ["peace", peace]]) {
      await page.locator(`[data-dip-filter="${status}"]`).click();
      assert.equal(await page.locator(".dip-faction").count(), status === "peace" ? 304 : 1);
      const activeFilter = await page.locator(".dip-filter-tabs button.active").getAttribute("data-dip-filter");
      assert.equal(activeFilter, status, `Filter tab should activate ${status}`);
      assert.equal(await page.locator(`.dip-faction[data-id="${target}"]`).count(), 1, `Filter ${status} should include ${target}`);
    }
    await page.locator('[data-dip-filter="all"]').click();
    const accented = await page.evaluate(() => [...new Set(PBR.s.owners.values())].filter(id => id !== PBR.s.player).find(id => {
      const name = PBR.nm(PBR.s.byId.get(id));
      return name.normalize("NFD") !== name;
    }));
    assert.ok(accented, "Test data should include a municipality name with diacritics");
    const plainName = await page.evaluate(id => PBR.nm(PBR.s.byId.get(id)).normalize("NFD").replace(/[\u0300-\u036f]/g, ""), accented);
    await page.locator("#dipFactionSearch").fill(plainName);
    assert.equal(await page.locator(".dip-faction").count(), 1, "Search should match names without requiring accents");
    await page.locator("[data-dip-close]").click();
    await page.locator("#mapModeSelect").selectOption("diplomatic");
    const colors = await page.evaluate(({ war, nap, alliance, peace }) => {
      const fill = id => {
        let color = null;
        PBR.s.layer.eachLayer(layer => { if (PBR.id(layer.feature) === id) color = layer.options.fillColor; });
        return color;
      };
      return { player: fill(PBR.s.player), playerExpected: PBR.col(PBR.s.player), war: fill(war), nap: fill(nap), alliance: fill(alliance), peace: fill(peace) };
    }, { war, nap, alliance, peace });
    assert.equal(colors.player, colors.playerExpected);
    assert.equal(colors.war, "#d94f54");
    assert.equal(colors.nap, "#d6a64f");
    assert.equal(colors.alliance, "#43b581");
    assert.equal(colors.peace, "#8492a6");
    await page.evaluate(id => PBR.diplomacy.noteAttack(PBR.s.player, id), peace);
    const warColorAfterDeclaration = await page.evaluate(id => {
      let color = null;
      PBR.s.layer.eachLayer(layer => { if (PBR.id(layer.feature) === id) color = layer.options.fillColor; });
      return color;
    }, peace);
    assert.equal(warColorAfterDeclaration, "#d94f54", "Map colors should update immediately when war is declared");
    await page.evaluate(() => { PBR.s.elapsed = 180; PBR.diplomacy.expire(); });
    const napColorAfterExpiry = await page.evaluate(id => {
      let color = null;
      PBR.s.layer.eachLayer(layer => { if (PBR.id(layer.feature) === id) color = layer.options.fillColor; });
      return color;
    }, nap);
    assert.equal(napColorAfterExpiry, "#8492a6", "Expired non-aggression pact should return to peace grey");
    await page.evaluate(() => { PBR.s.elapsed = 240; PBR.diplomacy.expire(); });
    const allianceColorAfterExpiry = await page.evaluate(id => {
      let color = null;
      PBR.s.layer.eachLayer(layer => { if (PBR.id(layer.feature) === id) color = layer.options.fillColor; });
      return color;
    }, alliance);
    assert.equal(allianceColorAfterExpiry, "#8492a6", "Expired alliance should return to peace grey");
    await page.evaluate(id => PBR.mapClick(id), war);
    await page.locator("#diplomaticTerritoryInfo:not(.hidden)").waitFor();
    assert.match(await page.locator("#diplomaticTerritoryInfo").textContent(), /Em guerra/);
    assert.equal(await page.evaluate(() => PBR.s.inspected), war);
    assert.equal(await page.locator("#muniDashModal:not(.hidden)").count(), 0, "Diplomatic inspection must not open the municipality dashboard");
    await page.locator("#mapModeSelect").selectOption("standard");
    assert.equal(await page.locator("#diplomaticTerritoryInfo:not(.hidden)").count(), 0);
    assert.deepEqual(errors, []);
  },
  async "faction territory selection highlights ownership and inspects without attacking"() {
    const { page, errors } = await campaign("1106", undefined, true);
    const ids = await page.evaluate(() => [...new Set(PBR.s.owners.values())]);
    assert.equal(ids.length, 308);
    const playerId = await page.evaluate(() => PBR.s.player);
    const enemies = ids.filter(id => id !== playerId);
    const [warId, napId, allianceId] = enemies;
    await page.evaluate(({ warId, napId, allianceId }) => {
      const player = PBR.s.player, key = (x, y) => [String(x), String(y)].sort().join("::");
      PBR.diplomacy.importState({
        relations: [[key(player, allianceId), 40]],
        treaties: [
          [key(player, napId), { id: "territory-nap", a: player, b: napId, type: "nap", createdAt: 0, expiresAt: 180 }],
          [key(player, allianceId), { id: "territory-alliance", a: player, b: allianceId, type: "alliance", createdAt: 0, expiresAt: 240 }]
        ],
        wars: [key(player, warId)], proposals: [], history: [], cooldowns: [], brokenTreaties: []
      });
    }, { warId, napId, allianceId });
    const target = warId;
    const mainland = await page.evaluate(() => PBR.diplomacy.factionTerritoryStats(PBR.s.player));
    assert.ok(mainland.total > 250 && mainland.total < 308, "Territory percentage should use mainland municipalities, not island municipalities");
    await page.locator("#dockDiplomacy").click();
    await page.locator("#diplomacyPanel.open").waitFor();
    assert.equal(await page.locator(".dip-territory-faction").count(), 308, "Territory list should include every active faction, including the player");
    await page.locator('.dip-territory-faction[data-id="' + target + '"]').click();
    await page.locator("#diplomacyPanel.open").waitFor({ state: "detached" }).catch(async () => {
      assert.equal(await page.locator("#diplomacyPanel.open").count(), 0);
    });
    const fadedId = await page.evaluate(targetId => [...PBR.s.owners].find(([id, owner]) => owner !== targetId && id !== PBR.s.inspected)?.[0], target);
    const mapState = await page.evaluate(({ targetId, fadedId }) => {
      let selected = null, faded = null;
      PBR.s.layer.eachLayer(layer => {
        if (PBR.id(layer.feature) === targetId) selected = { color: layer.options.fillColor, opacity: layer.options.fillOpacity };
        if (PBR.id(layer.feature) === fadedId) faded = layer.options.fillOpacity;
      });
      return { mode: PBR.s.mapMode, faction: PBR.s.diplomaticFaction, selected, expected: PBR.col(targetId), faded };
    }, { targetId: target, fadedId });
    assert.equal(mapState.mode, "diplomatic");
    assert.equal(mapState.faction, target);
    assert.match(await page.locator("#selectedTitle").textContent(), /Mapa diplomático/);
    assert.equal(mapState.selected.color, mapState.expected);
    assert.ok(mapState.selected.opacity > mapState.faded, "Selected faction should be brighter than other factions");
    const transferId = await page.evaluate(({ targetId, excluded }) => {
      const isMainland = feature => {
        let minLng = Infinity, maxLng = -Infinity, minLat = Infinity, maxLat = -Infinity;
        const stack = [feature?.geometry?.coordinates || []];
        while (stack.length) {
          const node = stack.pop();
          if (!Array.isArray(node)) continue;
          if (typeof node[0] === "number" && typeof node[1] === "number") {
            minLng = Math.min(minLng, node[0]); maxLng = Math.max(maxLng, node[0]);
            minLat = Math.min(minLat, node[1]); maxLat = Math.max(maxLat, node[1]);
          } else for (const child of node) stack.push(child);
        }
        return minLng >= -9.8 && maxLng <= -5.7 && minLat >= 36.6 && maxLat <= 42.4;
      };
      return [...PBR.s.owners].find(([id, owner]) => owner !== targetId && !excluded.includes(owner) && id !== PBR.s.inspected && isMainland(PBR.s.byId.get(id)))?.[0];
    }, { targetId: target, excluded: [playerId, warId, napId, allianceId] });
    assert.ok(transferId, "A mainland municipality should be available for an ownership transfer");
    const previousOwner = await page.evaluate(id => PBR.s.owners.get(id), transferId);
    const beforeCount = await page.evaluate(id => PBR.diplomacy.factionTerritoryStats(id).count, target);
    await page.evaluate(({ id, targetId }) => { PBR.s.owners.set(id, targetId); PBR.refresh(); }, { id: transferId, targetId: target });
    const afterCount = await page.evaluate(id => PBR.diplomacy.factionTerritoryStats(id).count, target);
    assert.equal(afterCount, beforeCount + 1, "Mainland territory statistics should update immediately after ownership changes");
    const transferredStyle = await page.evaluate(id => {
      let style = null;
      PBR.s.layer.eachLayer(layer => { if (PBR.id(layer.feature) === id) style = { color: layer.options.fillColor, opacity: layer.options.fillOpacity }; });
      return style;
    }, transferId);
    assert.equal(transferredStyle.color, await page.evaluate(id => PBR.col(id), target));
    assert.ok(transferredStyle.opacity > 0.9, "Newly captured territory should immediately receive the selected faction highlight");
    await page.evaluate(({ id, owner }) => { PBR.s.owners.set(id, owner); PBR.refresh(); }, { id: transferId, owner: previousOwner });
    const municipality = transferId;
    const before = await page.evaluate(id => ({ owner: PBR.s.owners.get(id), attacks: PBR.s.attackSources.size }), municipality);
    await page.evaluate(id => PBR.mapClick(id), municipality);
    await page.locator("#diplomaticTerritoryInfo:not(.hidden)").waitFor();
    const after = await page.evaluate(id => ({ owner: PBR.s.owners.get(id), attacks: PBR.s.attackSources.size, inspected: PBR.s.inspected }), municipality);
    assert.equal(after.owner, before.owner, "Inspecting a municipality must not change ownership");
    assert.equal(after.attacks, 0, "Inspecting a municipality must not prepare an attack");
    assert.equal(await page.locator("#attackTargets [data-target]").count(), 0, "Diplomatic inspection must not render attack targets");
    assert.equal(await page.locator("#muniDashModal:not(.hidden)").count(), 0, "Diplomatic inspection must not open the municipality attack dashboard");
    assert.equal(after.inspected, municipality);
    assert.match(await page.locator("#diplomaticTerritoryInfo").textContent(), /Controlo/);
    const other = ids.find(id => id !== target && id !== playerId);
    await page.locator("#dipMapFactionSelect").selectOption(other);
    assert.equal(await page.evaluate(() => PBR.s.diplomaticFaction), other, "Map selector should switch factions without leaving the map");
    await page.locator("#dipMapFactionSelect").selectOption("");
    assert.equal(await page.evaluate(() => PBR.s.diplomaticFaction), null, "Overview option should clear faction highlighting");
    await page.locator("#dockDiplomacy").click();
    await page.locator("#diplomacyPanel.open").waitFor();
    await page.locator('.dip-territory-filters [data-filter="mine"]').click();
    assert.equal(await page.locator(".dip-territory-faction").count(), 1);
    assert.equal(await page.locator(".dip-territory-faction").getAttribute("data-id"), "1106");
    await page.locator('.dip-territory-filters [data-filter="war"]').click();
    assert.equal(await page.locator(".dip-territory-faction").count(), 1);
    assert.equal(await page.locator(".dip-territory-faction").getAttribute("data-id"), warId);
    await page.locator('.dip-territory-filters [data-filter="nap"]').click();
    assert.equal(await page.locator(".dip-territory-faction").count(), 1);
    assert.equal(await page.locator(".dip-territory-faction").getAttribute("data-id"), napId);
    await page.locator('.dip-territory-filters [data-filter="alliance"]').click();
    assert.equal(await page.locator(".dip-territory-faction").count(), 1);
    assert.equal(await page.locator(".dip-territory-faction").getAttribute("data-id"), allianceId);
    await page.locator('.dip-territory-filters [data-filter="peace"]').click();
    assert.equal(await page.locator(".dip-territory-faction").count(), 304);
    await page.locator('.dip-territory-filters [data-filter="all"]').click();
    assert.equal(await page.locator(".dip-territory-faction").count(), 308);
    assert.deepEqual(errors, []);
  },
  async "search ignores accents and the start button stays on screen"() {
    const { page, errors } = await open();
    await page.locator("#factionSearch").fill("agueda");
    assert.equal(await page.locator(".faction-option").count(), 1);
    await page.locator("#factionSearch").fill("");
    await page.locator(".faction-option").last().click();
    const box = await page.locator("#factionStartBtn").boundingBox();
    assert.ok(box.y >= 0 && box.y + box.height <= page.viewportSize().height, "Start button is off screen");
    assert.deepEqual(errors, []);
  },
  async "every map area shortcut shows its territory on a phone"() {
    const { page, errors } = await campaign();
    const areas = { mainland: [[42.15, -8.2], [37.0, -8.0]], madeira: [[33.07, -16.35], [32.75, -17.2]], azores: [[39.7, -31.1], [37.0, -25.1]], all: [[39.7, -31.1], [32.7, -17.0], [42.1, -6.2]] };
    for (const [area, points] of Object.entries(areas)) {
      await page.locator("#areaSelect").selectOption(area);
      await page.waitForTimeout(600);
      const visible = await page.evaluate(points => points.every(p => window.testMap.getBounds().contains(p)), points);
      assert.ok(visible, `"${area}" does not fit on screen`);
    }
    assert.deepEqual(errors, []);
  },
  async "map controls do not show through the desktop start screen"() {
    const { page, errors } = await open({ viewport: { width: 1280, height: 800 } });
    const through = await page.evaluate(() => {
      const box = document.querySelector(".leaflet-control-zoom").getBoundingClientRect();
      return !document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2).closest("#factionScreen");
    });
    assert.equal(through, false);
    assert.deepEqual(errors, []);
  },
  async "starts a campaign from the picker"() {
    const { page, errors } = await open();
    await page.locator('[data-faction="1106"]').click();
    await page.locator("#factionStartBtn").click();
    await page.waitForSelector("#factionScreen", { state: "hidden" });
    assert.equal(await page.locator("#ownedStat").textContent(), "1");
    assert.deepEqual(errors, []);
  },
  async "difficulty selection changes AI planning, pace and the visible campaign badge"() {
    const { page, errors } = await open();
    assert.equal(await page.evaluate(() => PBR.s.difficulty), "normal");
    assert.equal(await page.locator('[data-difficulty="normal"]').getAttribute("aria-pressed"), "true");
    const plans = await page.evaluate(() => {
      const second = [...PBR.s.neighbors.get("1107")].find(k => k !== "1106");
      if (!second) throw new Error("The test target needs a second neighbouring source");
      PBR.s.owners.set(second, "1106");
      PBR.s.military.set("1106", 100);
      PBR.s.military.set(second, 100);
      PBR.s.military.set("1107", 10);
      PBR.setDifficulty("easy");
      const easy = PBR.aiPlanForTarget("1106", "1107");
      const easyInterval = PBR.aiInterval();
      PBR.setDifficulty("normal");
      const normal = PBR.aiPlanForTarget("1106", "1107");
      const normalInterval = PBR.aiInterval();
      PBR.setDifficulty("hard");
      const hard = PBR.aiPlanForTarget("1106", "1107");
      const hardInterval = PBR.aiInterval();
      return {
        easy: [easy?.commitment, easy?.sources.length, easyInterval, easy?.mode],
        normal: [normal?.commitment, normal?.sources.length, normalInterval, normal?.mode],
        hard: [hard?.commitment, hard?.sources.length, hardInterval, hard?.mode]
      };
    });
    assert.ok(plans.easy[0] >= 40 && plans.easy[0] <= 60);
    assert.equal(plans.easy[1], 1, "AI prefers one strongest source when it can win");
    assert.equal(plans.easy[3], "individual");
    assert.equal(plans.easy[2], 2800);
    assert.ok(plans.normal[0] >= 65 && plans.normal[0] <= 85);
    assert.equal(plans.normal[1], 1, "Normal preserves local reserves when one source can win");
    assert.equal(plans.normal[3], "individual");
    assert.equal(plans.normal[2], 1700);
    assert.ok(plans.hard[0] >= 85 && plans.hard[0] <= 100);
    assert.equal(plans.hard[1], 1, "Hard also avoids unnecessary combined attacks");
    assert.equal(plans.hard[3], "individual");
    assert.equal(plans.hard[2], 1050);
    await page.locator('[data-difficulty="easy"]').click();
    assert.equal(await page.evaluate(() => PBR.s.difficulty), "easy");
    assert.equal(await page.locator('[data-difficulty="easy"]').getAttribute("aria-pressed"), "true");
    await page.locator('[data-faction="1106"]').click();
    await page.locator("#factionStartBtn").click();
    await page.waitForSelector("#factionScreen", { state: "hidden" });
    assert.equal(await page.locator("#difficultyBadge:not(.hidden)").count(), 1);
    assert.equal(await page.locator("#difficultyName").textContent(), "FÁCIL");
    const easyGarrisons = await page.evaluate(() => [...PBR.s.military].filter(([k]) => k !== PBR.s.player).map(([, troops]) => troops));
    assert.ok(easyGarrisons.every(troops => troops >= 20 && troops <= 35), "Easy opponents should start weaker, without giving the AI extra troops");
    assert.deepEqual(errors, []);
  },
  async "individual and combined attack modes select the exact required municipalities"() {
    const { page, errors } = await campaign("1106", DESKTOP, true);
    const result = await page.evaluate(() => {
      const s = PBR.s, target = "1107";
      const candidates = [...(s.neighbors.get(target) || [])].slice(0, 2);
      if (candidates.length !== 2) throw new Error("Test target needs two neighbouring source municipalities");
      for (const [i, k] of candidates.entries()) { s.owners.set(k, "1106"); s.military.set(k, i ? 180 : 120); }
      s.military.set(target, 20);
      const individual = PBR.buildAttackPlan(target, "1106", 100, null, "individual");
      const strongest = candidates[1];
      const individualOk = individual.mode === "individual" && individual.breakdown.length === 1 && individual.selectedSource === strongest && individual.total === 180;
      s.military.set(candidates[0], 180);
      s.military.set(candidates[1], 180);
      const originalRandom = Math.random; Math.random = () => 0.999;
      const tied = PBR.buildAttackPlan(target, "1106", 100, null, "individual");
      Math.random = originalRandom;
      const tieOk = tied.tieBreak && tied.tiedSources.length === 2 && tied.breakdown.length === 1 && tied.selectedSource === tied.tiedSources[1];
      const combined = PBR.buildAttackPlan(target, "1106", 100, null, "combined");
      const combinedOk = combined.mode === "combined" && combined.breakdown.length === 2 && combined.total === 360 && combined.eligibleAll.length === 2;
      return { individualOk, tieOk, combinedOk, candidates };
    });
    assert.equal(result.individualOk, true, "Individual mode must select only the strongest source");
    assert.equal(result.tieOk, true, "An exact tie must use the injected random selector only among tied strongest sources");
    assert.equal(result.combinedOk, true, "Combined mode must automatically include every eligible source");
    assert.deepEqual(errors, []);
  },
  async "AI falls back to an all-source combined attack only when one source cannot win"() {
    const { page, errors } = await campaign("1106", DESKTOP, true);
    const result = await page.evaluate(() => {
      const s = PBR.s, target = "1107";
      const candidates = [...(s.neighbors.get(target) || [])].filter(k => k !== "1106").slice(0, 2);
      if (candidates.length !== 2) throw new Error("Test target needs two neighbouring source municipalities");
      for (const k of candidates) { s.owners.set(k, "1106"); s.military.set(k, 60); }
      const eligible = PBR.buildAttackPlan(target, "1106", 100, null, "combined").eligibleAll;
      eligible.forEach(k => { s.owners.set(k, "1106"); s.military.set(k, 60); });
      s.military.set(target, 70);
      PBR.setDifficulty("normal");
      const combined = PBR.aiPlanForTarget("1106", target);
      s.military.set(target, 20);
      const individual = PBR.aiPlanForTarget("1106", target);
      return { combinedMode: combined?.mode, combinedSources: combined?.sources.length, eligibleCount: eligible.length, individualMode: individual?.mode, individualSources: individual?.sources.length };
    });
    assert.equal(result.combinedMode, "combined");
    assert.ok(result.eligibleCount >= 2);
    assert.equal(result.combinedSources, result.eligibleCount, "AI combined attacks must include all eligible municipalities");
    assert.equal(result.individualMode, "individual");
    assert.equal(result.individualSources, 1);
    assert.deepEqual(errors, []);
  },
  async "enemy tap opens only the attack panel and combined uses every eligible source"() {
    const { page, errors } = await campaign("1106", DESKTOP, true);
    const expected = await page.evaluate(() => {
      const s=PBR.s,target="1107",sources=[...(s.neighbors.get(target)||[])];
      if(sources.length<2)throw new Error("Test target needs at least two neighbouring source municipalities");
      for(const [i,k] of sources.entries()){s.owners.set(k,s.player);s.military.set(k,100+i)}
      s.military.set(target,20);s.attackCommitment=100;PBR.refresh();PBR.mapClick(target);
      return {sources,targetName:PBR.nm(s.byId.get(target))};
    });
    const dialog=page.locator('#muniDashModal:not(.hidden) .md-modal-card');await dialog.waitFor();
    assert.equal(await page.locator('#muniDash:not(.hidden)').count(),0);
    const initialText=await dialog.textContent();
    assert.ok(!initialText.includes(expected.targetName),"enemy municipality name must not be shown");
    assert.doesNotMatch(initialText,/Proprietário|Região|Facção|Tropas restantes|Sobreviventes estimados/);
    const individual=dialog.locator('[data-act="attack-mode"][data-mode="individual"]');
    const combined=dialog.locator('[data-act="attack-mode"][data-mode="combined"]');
    assert.equal(await individual.getAttribute("aria-pressed"),"true");
    assert.equal(await combined.getAttribute("aria-pressed"),"false");
    await combined.click();
    assert.equal(await dialog.isVisible(),true);
    assert.equal(await combined.getAttribute("aria-pressed"),"true");
    assert.equal(await page.evaluate(()=>PBR.s.attackMode),"combined","local selection must not mutate engine default");
    await page.waitForTimeout(400);await confirmAttack(page);
    const result=await page.evaluate(sources=>({owner:PBR.s.owners.get("1107"),spent:sources.map(k=>PBR.s.spent.get(k)||0)}),expected.sources);
    assert.equal(result.owner,"1106");assert.ok(result.spent.every(value=>value>0));
    assert.deepEqual(errors,[]);
  },
  async "attack mode choices are visible inside the attack dialog on a narrow phone"() {
    const {page,errors}=await campaign("1106",{viewport:{width:360,height:800},isMobile:true,hasTouch:true},true);
    await page.evaluate(()=>{
      const s=PBR.s,target="1107";
      for(const k of s.neighbors.get(target)||[]){s.owners.set(k,s.player);s.military.set(k,100)}
      s.military.set(target,20);s.attackCommitment=100;PBR.refresh();PBR.mapClick(target);
    });
    assert.equal(await page.locator('#muniDash:not(.hidden)').count(),0);
    const dialog=page.locator('#muniDashModal:not(.hidden) .md-modal-card');
    await dialog.waitFor();
    for(const mode of ["individual","combined"]){
      const control=dialog.locator('[data-act="attack-mode"][data-mode="'+mode+'"]');
      assert.ok(await control.isVisible(),mode+" choice must be visible in the attack dialog");
      const box=await control.boundingBox();
      assert.ok(box&&box.width>=100&&box.height>=44,"mobile attack mode control is too small or clipped");
    }
    await dialog.locator('[data-act="attack-mode"][data-mode="combined"]').click();
    assert.equal(await dialog.locator('[data-act="attack-mode"][data-mode="combined"]').getAttribute("aria-pressed"),"true");
    assert.deepEqual(errors,[]);
  },
  async "tapping an enemy opens attack-only panel in both map views"() {
    for (const view of ["municipality", "nuts"]) {
      const { page, errors } = await campaign("1106");
      if (view === "nuts") {
        await page.locator('[data-view="nuts"]').click();
        await page.waitForFunction(() => document.querySelector(".leaflet-regions-pane canvas"));
      }
      await tapPlace(page, PLACES.beja);
      await page.waitForSelector("#muniDashModal:not(.hidden)", { timeout: 3000 })
        .catch(() => assert.fail(`Tapping enemy Beja did not open the attack panel in ${view} view`));
      assert.equal(await page.locator("#muniDash:not(.hidden)").count(),0);
      assert.deepEqual(errors, []);
    }
  },
  async "each of the 308 municipalities offers exactly its land and sea neighbours as targets"() {
    const { page, errors } = await open();
    const wrong = await page.evaluate(async () => {
      const { neighbors } = await (await fetch("./data/municipality-adjacency.json")).json();
      const { routes } = await (await fetch("./data/sea-routes.json")).json();
      for (const { from, to } of routes) { neighbors[from].push(to); neighbors[to].push(from); }
      const $ = id => document.getElementById(id);
      window.confirm = () => true;
      const bad = [];
      for (const code of Object.keys(neighbors)) {
        document.querySelector(`[data-faction="${code}"]`).click();
        $("factionStartBtn").click();
        const offered = [...$("attackTargets").querySelectorAll("[data-target]")].map(b => b.dataset.target).sort();
        const name = $("playerName").textContent;
        if (!name || name === "Município" || offered.join() !== [...neighbors[code]].sort().join()) bad.push(code);
        $("restartBtn").click();
      }
      return bad;
    });
    assert.deepEqual(wrong, []);
    assert.deepEqual(errors, []);
  },
  async "an attack conquers a weaker neighbour using local military and shows in both views"() {
    const {page,errors}=await campaign("1106",undefined,true);
    await page.evaluate(()=>{PBR.s.military.set("1106",100);for(const k of PBR.targetsForOwner("1106","1106"))PBR.s.military.set(k,20);PBR.refresh()});
    await page.locator("#openPanelFab").click();
    await page.locator("#attackTargets [data-target]").first().click();
    await page.locator("#muniDashModal:not(.hidden)").waitFor();
    await page.locator('#muniDashModal [data-act="attack-mode"][data-mode="combined"]').click();
    await page.waitForTimeout(400);
    await confirmAttack(page);
    assert.equal(await page.locator("#panelOwned").textContent(),"2");
    await page.locator("#pauseBtn").click();
    const snapshot=()=>page.evaluate(()=>["panelOwned","factionsStat","ranking"].map(id=>document.getElementById(id).textContent));
    const before=await snapshot();
    await page.evaluate(()=>{for(const view of ["nuts","municipality","nuts"])document.querySelector('[data-view="'+view+'"]').click()});
    assert.deepEqual(await snapshot(),before);
    assert.equal(await page.locator("#pointsStat").count(),0);
    assert.deepEqual(errors,[]);
  },
  async "the percentage slider is usable on a phone and refreshes the preview live"() {
    const {page,errors}=await campaign("1106",undefined,true);
    await page.evaluate(()=>{PBR.s.military.set("1106",100);PBR.s.military.set("1107",70);PBR.mapClick("1107")});
    const slider=page.locator("#attackCommitmentModal");
    assert.equal(await slider.getAttribute("min"),"10");
    assert.equal(await slider.getAttribute("max"),"100");
    assert.equal(await slider.getAttribute("step"),"5");
    assert.equal(await slider.inputValue(),"70");
    await slider.evaluate(el=>{el.value="75";el.dispatchEvent(new Event("input",{bubbles:true}))});
    assert.equal(await page.evaluate(()=>PBR.s.attackCommitment),75);
    assert.match(await page.locator("#muniDashModal").textContent(),/75%/);
    assert.deepEqual(errors,[]);
  },
  async "percentage commitments are calculated per municipality and failed attacks retain defenders"() {
    const {page,errors}=await campaign("1106",DESKTOP,true);
    const result=await page.evaluate(async()=>{
      PBR.s.military.set("1106",100);PBR.s.military.set("1107",70);PBR.mapClick("1107");
      const p10=PBR.buildAttackPlan("1107","1106",10),p70=PBR.buildAttackPlan("1107","1106",70),p100=PBR.buildAttackPlan("1107","1106",100);
      PBR.s.military.set("1106",9);const small=PBR.buildAttackPlan("1107","1106",10);
      const second=[...PBR.s.neighbors.get("1107")].find(k=>k!=="1106"&&PBR.s.owners.get(k)!=="1106");
      PBR.s.military.set("1106",100);
      if(second){PBR.s.owners.set(second,"1106");PBR.s.military.set(second,81)}
      const multi=second?PBR.buildAttackPlan("1107","1106",70):null;
      if(second)PBR.s.military.set(second,0);
      PBR.s.military.set("1106",100);
      const stale=PBR.buildAttackPlan("1107","1106",70);PBR.s.military.set("1106",99);
      const staleResult=PBR.executeCombinedAttack("1107","1106",stale);
      PBR.s.military.set("1106",100);
      const failed=PBR.combinedAttack("1107",70);
      const afterFailure={source:PBR.s.military.get("1106"),target:PBR.s.military.get("1107"),owner:PBR.s.owners.get("1107")};
      await new Promise(resolve=>setTimeout(resolve,550));PBR.s.military.set("1106",100);
      const won=PBR.combinedAttack("1107",75);
      return{ten:[p10.breakdown[0].committed,p10.breakdown[0].remaining],seventy:[p70.breakdown[0].committed,p70.breakdown[0].remaining],hundred:[p100.breakdown[0].committed,p100.breakdown[0].remaining],small:small.breakdown[0].committed,multi:multi?.breakdown.map(r=>[r.committed,r.remaining]),stale:staleResult.stale,failed:failed===false,afterFailure,won:won===true,finalSource:PBR.s.military.get("1106"),finalOwner:PBR.s.owners.get("1107")};
    });
    assert.deepEqual(result.ten,[10,90]);assert.deepEqual(result.seventy,[70,30]);assert.deepEqual(result.hundred,[100,0]);
    assert.equal(result.small,0);assert.deepEqual(result.multi,[[70,30],[56,25]]);assert.equal(result.stale,true);assert.equal(result.failed,true);
    assert.deepEqual(result.afterFailure,{source:30,target:70,owner:"1107"});
    assert.equal(result.won,true);assert.equal(result.finalSource,25);assert.equal(result.finalOwner,"1106");
    assert.deepEqual(errors,[]);
  },
  async "military strength regenerates without recreating attack buttons"() {
    const { page, errors } = await campaign();
    await page.evaluate(() => { window.militaryThen = document.getElementById("selectedHint").textContent; });
    await page.waitForFunction(() => document.getElementById("selectedHint").textContent !== window.militaryThen);
    assert.deepEqual(errors, []);
  },
  async "the defeat message names the faction that took the last municipality"() {
    const { page, errors } = await campaign();
    await page.evaluate(() => {
      // Verify the AI can eliminate the player through its territory attacks.
      let seed = 7;
      Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      const speed = document.getElementById("speedSelect");
      speed.value = "8";
      speed.dispatchEvent(new Event("change"));
    });
        await page.waitForSelector("#resultModal:not(.hidden)", { timeout: 60000 });
    const text = await page.locator("#resultText").textContent();
    const attacker = text.match(/facção de (.+) eliminou/)?.[1];
    assert.ok(attacker && attacker.trim().length > 0, "The defeat message must identify the AI faction that conquered the final municipality");
    await page.locator("#playAgainBtn").click();
    await page.waitForSelector("#factionScreen", { state: "visible" });
    assert.deepEqual(errors, []);
  },
  async "the installed app starts and plays offline"() {
    const { context, page, errors } = await open({ ...devices["iPhone 13"], serviceWorkers: "allow" });
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    await context.setOffline(true);
    await page.reload();
    await page.waitForSelector(".faction-option", { timeout: 30000 });
    await page.locator('[data-faction="1106"]').click();
    await page.locator("#factionStartBtn").click();
    await page.locator('[data-view="nuts"]').click();
    await page.waitForFunction(() => document.querySelector(".leaflet-regions-pane canvas"));
    await page.locator("#dockDiplomacy").click();
    await page.locator("#diplomacyPanel.open").waitFor();
    assert.equal(await page.locator("#dipNeighboursFilter").count(), 1, "The updated diplomacy module must be available from the refreshed offline cache");
    assert.deepEqual(errors, []);
  },
  async "NUTS III view shows each owner and colours a fully conquered region"() {
    const context = await browser.newContext({ ...devices["iPhone 13"], serviceWorkers: "block" });
    // Shrink one region to Lisboa + Loures so a single attack completes it.
    const rewrite = change => async route => {
      const response = await route.fetch();
      const data = await response.json();
      data.features.forEach(change);
      await route.fulfill({ response, json: data });
    };
    await context.route("**/portugal-municipalities-render.geojson", rewrite(f => { if (["1106", "1107"].includes(f.properties.DICO)) f.properties.NUTIII_DSG = "TESTE"; }));
    await context.route("**/portugal-nuts3.geojson", rewrite(f => { if (f.properties.NUTIII_DSG === "ALGARVE") f.properties.NUTIII_DSG = "TESTE"; }));
    const { page, errors } = await open(undefined, context);
    await page.evaluate(() => { Math.random = () => 0; });
    const fills = () => page.evaluate(() => {
      const found = {};
      window.testMap.eachLayer(l => {
        if (l.options.pane === "municipalities" && ["1106", "1107"].includes(l.feature?.properties.DICO)) found[l.feature.properties.DICO] = l.options.fillColor;
        if (l.options.pane === "regions" && l.feature) (found[l.feature.properties.NUTIII_DSG] ??= []).push(l.options.color);
      });
      return found;
    });
    await page.evaluate(() => {
      document.querySelector('[data-faction="1106"]').click();
      document.getElementById("factionStartBtn").click();
      document.getElementById("pauseBtn").click();
      document.querySelector('[data-view="nuts"]').click();
    });
    await page.waitForFunction(() => document.querySelector(".leaflet-regions-pane canvas"));
    const before = await fills();
    assert.notEqual(before["1106"], before["1107"], "Each municipality must show its own owner");
    assert.ok(!before.TESTE.includes(before["1106"]), "A divided region must keep the neutral border");
    await page.evaluate(() => {
      PBR.s.military.set("1106",100);PBR.s.military.set("1107",20);
      document.getElementById("pauseBtn").click(); // resume first: the attack button renders disabled while paused
      document.querySelector('[data-target="1107"]').click();
      document.querySelector('#muniDashModal [data-act="attack-mode"][data-mode="combined"]').click();
    });
    await page.waitForTimeout(400);
    await confirmAttack(page);
    const after = await fills();
    assert.equal(after["1107"], after["1106"]);
    assert.ok(after.TESTE.includes(after["1106"]), "Conquered region border must take the faction colour");
    assert.deepEqual(errors, []);
  },
  async "an island can attack by sea"() {
    const { page, errors } = await campaign("4901", undefined, true); // Corvo has no land border at all.
    await page.evaluate(() => {PBR.s.military.set("4901",100);PBR.s.military.set("4802",20);PBR.refresh();document.getElementById("openPanelFab").click()});
    const target = page.locator('#attackTargets [data-target="4802"]');
    assert.match(await target.textContent(), /POR MAR/);
    await target.click();
    const attackPanel=page.locator("#muniDashModal:not(.hidden)");
    await attackPanel.waitFor();
    assert.ok(await attackPanel.locator('[data-act="do-attack"]').isEnabled());
    await page.locator('#muniDashModal [data-act="attack-mode"][data-mode="combined"]').click();
    await page.waitForTimeout(400);
    await confirmAttack(page);
    assert.equal(await page.locator("#panelOwned").textContent(), "2");
    assert.deepEqual(errors, []);
  },
  async "restarting clears pause and day counter"() {
    const { page, errors } = await campaign();
    page.on("dialog", dialog => dialog.accept());
    await page.locator("#openPanelFab").click();
    await page.locator("#pauseBtn").click();
    await page.locator("#speedSelect").selectOption("8");
    await page.evaluate(() => { document.getElementById("turnStat").textContent = "DIA 9"; });
    await page.locator("#restartBtn").click();
    await page.locator('[data-faction="1106"]').click();
    await page.locator("#factionStartBtn").click();
    assert.match(await page.locator("#pauseBtn").textContent(), /Pausar/);
    assert.equal(await page.locator("#turnStat").textContent(), "DIA 1");
    assert.deepEqual(await page.evaluate(() => [PBR.s.speed, document.getElementById("speedSelect").value]), [1, "1"], "speed does not carry over");
    assert.deepEqual(errors, []);
  },
  async "the game does not advance while the app is in the background"() {
    const { page, errors } = await campaign();
    await page.evaluate(() => Object.defineProperty(document, "hidden", { configurable: true, get: () => true }));
    const military = await page.locator("#selectedHint").textContent();
    await page.waitForTimeout(2500);
    assert.equal(await page.locator("#selectedHint").textContent(), military);
    assert.equal(await page.locator("#factionsStat").textContent(), "308");
    assert.deepEqual(errors, []);
  }
};

const DESKTOP = { viewport: { width: 1280, height: 800 } };
const modalOpen = page => page.locator("#muniDashModal:not(.hidden)");
const confirmAttack = async page => {
  await page.locator("#muniDashModal [data-act='do-attack']:not([disabled])").click();
};
const owner = (page, k) => page.evaluate(k => PBR.s.owners.get(k) === PBR.s.player ? "player" : PBR.s.owners.get(k), k);

Object.assign(tests, {
  async "tactical preview compares both modes, stabilises ties and refreshes before direct execution"() {
    const {page,errors}=await campaign("1106",DESKTOP,true);
    const setup=await page.evaluate(()=>{
      const s=PBR.s,target="1107",sources=[...(s.neighbors.get(target)||[])];
      if(sources.length<2)throw new Error("Tactical preview test needs at least two eligible sources");
      for(const k of sources){s.owners.set(k,s.player);s.military.set(k,100)}
      s.military.set(target,20);s.attackCommitment=70;
      clearInterval(s.tickTimer);clearInterval(s.aiTimer);
      Math.random=()=>0.1;PBR.refresh();PBR.mapClick(target);
      return sources;
    });
    const dialog=modalOpen(page);await dialog.waitFor();
    let text=await dialog.textContent();
    for(const label of ["VITÓRIA PREVISTA","EXPOSIÇÃO DEFENSIVA","EFICIÊNCIA DO ATAQUE","COMPARAÇÃO DE ATAQUES","INDIVIDUAL","COMBINADO"])assert.ok(text.includes(label),label+" must be visible");
    const selectedBefore=await dialog.locator(".md-src").first().textContent();
    await page.evaluate(()=>{Math.random=()=>0.99;PBR.refresh()});
    const selectedAfter=await dialog.locator(".md-src").first().textContent();
    assert.equal(selectedAfter,selectedBefore,"an equal-strength Individual tie must not change during a refresh");
    await dialog.locator('[data-act="attack-mode"][data-mode="combined"]').click();
    assert.equal(await dialog.locator(".md-exposure-row").count(),setup.length,"Combined must include every eligible municipality");
    await page.evaluate(source=>{PBR.s.military.set(source,99);PBR.refresh()},setup[0]);
    assert.match(await dialog.textContent(),/99 disponíveis/,"the tactical preview must refresh from live troop counts");
    assert.equal(await dialog.locator('[data-act="review-attack"]').count(),0,"there must be no intermediate review action");
    assert.ok(await dialog.locator('[data-act="do-attack"]').isEnabled(),"the direct Attack action must remain available");
    await confirmAttack(page);
    assert.equal(await owner(page,"1107"),"player");
    const spent=await page.evaluate(sources=>sources.reduce((n,k)=>n+(PBR.s.spent.get(k)||0),0),setup);
    assert.ok(spent>0,"the current combined plan must execute through the existing combat engine");
    assert.deepEqual(errors,[]);
  },
  async "tapping a friendly municipality on a phone opens its dashboard without moving the map"() {
    const { page, errors } = await campaign("1106", undefined, true);
    await tapPlace(page, PLACES.lisboa);
    await page.waitForSelector("#muniDash:not(.hidden)");
    assert.match(await page.locator(".md-title h2").textContent(), /LISBOA/);
    assert.equal(await page.locator(".md-badge").textContent(), "TEU");
    assert.equal(await page.evaluate(() => document.getElementById("sidePanel").classList.contains("open")), false, "the command drawer must not cover the map");
    const centre = () => page.evaluate(() => { const c = window.testMap.getCenter(); return [c.lat, c.lng, window.testMap.getZoom()].map(n => n.toFixed(5)).join(); });
    const before = await centre();
    await page.waitForTimeout(700);
    assert.equal(await centre(), before, "opening the dashboard must not pan or zoom the map");
    assert.deepEqual(errors, []);
  },
  async "dashboard figures and the live bar come straight from the engine"() {
    const { page, errors } = await campaign("1106", DESKTOP, true);
    await page.evaluate(() => PBR.mapClick("1106"));
    const read = () => page.evaluate(() => ({ shown: document.querySelector(".md-live-top b").textContent, mil: Math.floor(PBR.s.military.get("1106")), cap: PBR.maxMilitary("1106"), width: parseFloat(document.querySelector(".md-bar i").style.width), rate: document.querySelector(".md-live-top em").textContent, expect: PBR.regenRate("1106").total * PBR.s.speed }));
    const first = await read();
    assert.equal(first.shown, String(first.mil));
    assert.ok(Math.abs(first.width - first.mil / first.cap * 100) < 0.2);
    assert.equal(first.rate, `+${first.expect}/s`);
    await page.waitForFunction(m => Math.floor(PBR.s.military.get("1106")) > m && Number(document.querySelector(".md-live-top b").textContent) > m, first.mil, { timeout: 5000 });
    const second = await read();
    assert.equal(second.shown, String(second.mil));
    assert.ok(second.width > first.width, "the bar must grow as points regenerate");
    // Regeneration stops exactly at the cap and the panel says so.
    await page.evaluate(() => PBR.s.military.set("1106", PBR.maxMilitary("1106") - 1));
    await page.waitForTimeout(2500);
    const full = await read();
    assert.equal(full.mil, full.cap);
    assert.equal(full.width, 100);
    assert.match(await page.locator(".md-live-top em").textContent(), /NO LIMITE/);
    assert.deepEqual(errors, []);
  },
  async "friendly dashboard tabs render while enemy taps show attack-only UI"() {
    const { page, errors } = await campaign("1106", DESKTOP, true);
    await page.evaluate(() => PBR.mapClick("1106"));
    for (const tab of ["resumo", "eco", "mil", "def", "reg"]) {
      await page.locator(`.md-tab[data-tab="${tab}"]`).click();
      const text = await page.locator(".md-body").textContent();
      assert.ok(text.trim().length > 40, `friendly/${tab} is empty`);
      assert.ok(!/NaN|undefined|\[object/.test(await page.locator("#muniDash").textContent()));
    }
    await page.evaluate(() => PBR.mapClick("1107"));
    await page.locator("#muniDashModal:not(.hidden)").waitFor();
    assert.equal(await page.locator("#muniDash:not(.hidden)").count(),0);
    assert.equal(await page.locator("#muniDash").textContent(),"","hidden municipality dashboard must not retain stale statistics");
    assert.equal(await page.locator("#muniDashModal .md-tab").count(),0);
    assert.doesNotMatch(await page.locator("#muniDashModal").textContent(),/Proprietário|Estatísticas|Regeneração/);
    assert.deepEqual(errors, []);
  },
  async "a completed NUTS III region shows its bonus and matches the engine"() {
    const { page, errors } = await campaign("1106", DESKTOP, true);
    const picked = await page.evaluate(() => {
      const mine = PBR.reg(PBR.s.byId.get(PBR.s.player));
      const [region, members] = [...PBR.s.regionMembers].filter(([r]) => r !== mine).sort((a, b) => a[1].length - b[1].length)[0];
      const before = PBR.regenRate(members[0]).total;
      members.forEach(m => PBR.s.owners.set(m, PBR.s.player));
      PBR.refresh(); PBR.mapClick(members[0]);
      return { region, n: members.length, first: members[0], before, after: PBR.regenRate(members[0]).total };
    });
    assert.equal(picked.after, picked.before + 1, "a completed region adds exactly one regeneration point");
    await page.locator('.md-tab[data-tab="reg"]').click();
    assert.match(await page.locator(".md-body").textContent(), new RegExp(`${picked.n}/${picked.n}`));
    assert.match(await page.locator(".md-body").textContent(), /ATIVO/);
    await page.locator('.md-tab[data-tab="eco"]').click();
    assert.match(await page.locator(".md-body").textContent(), /\+1\/s \(\+100%\)/);
    assert.equal(await page.locator(".md-live-top em").textContent(), `+${picked.after}/s`);
    assert.deepEqual(errors, []);
  },
  async "regeneration breakdown and faction NUTS III summary match the live engine"() {
    const {page,errors}=await campaign("1106",DESKTOP,true);
    const state=await page.evaluate(()=>{
      const mine=PBR.s.player, ownRegion=PBR.reg(PBR.s.byId.get(mine));
      const [region,members]=[...PBR.s.regionMembers].filter(([r])=>r!==ownRegion).sort((a,b)=>a[1].length-b[1].length)[0];
      members.forEach(k=>PBR.s.owners.set(k,mine));
      const [partialName,partialMembers]=[...PBR.s.regionMembers].filter(([r])=>r!==region&&r!==ownRegion&&r!==PBR.reg(PBR.s.byId.get(mine))).sort((a,b)=>a[1].length-b[1].length)[0]||[];
      if(partialMembers) partialMembers.slice(0,Math.max(1,partialMembers.length-1)).forEach(k=>PBR.s.owners.set(k,mine));
      PBR.s.military.set(mine,100);
      PBR.refresh();PBR.mapClick(mine);
      const rr=PBR.regenRate(mine),stats=PBR.factionRegionStats(mine);
      return {rr,stats,partialName,partialTotal:partialMembers?.length||0};
    });
    await page.locator('.md-tab[data-tab="mil"]').click();
    const militaryText=await page.locator(".md-body").textContent();
    assert.match(militaryText,/DECOMPOSIÇÃO DA REGENERAÇÃO/);
    assert.match(militaryText,/Conquista NUTS III/);
    assert.match(militaryText,new RegExp(state.stats.completedCount+"\/"+state.stats.total));
    assert.match(militaryText,/Regiões completas/);
    assert.match(militaryText,/Progresso nas regiões incompletas/);
    await page.locator('.md-tab[data-tab="eco"]').click();
    const ecoText=await page.locator(".md-body").textContent();
    assert.match(ecoText,/Base municipal/);
    assert.match(ecoText,/Conclusão NUTS III/);
    assert.match(ecoText,/Saturação da facção/);
    assert.match(ecoText,/Total calculado/);
    assert.equal(state.rr.total,state.rr.breakdown.total);
    assert.ok(Math.abs(state.rr.total-(state.rr.base+state.rr.bonus)*state.rr.multiplier)<1e-9);
    await page.evaluate(()=>PBR.mapClick("1107"));
    await page.locator("#muniDashModal:not(.hidden)").waitFor();
    assert.equal(await page.locator("#muniDash:not(.hidden)").count(),0);
    assert.doesNotMatch(await page.locator("#muniDashModal").textContent(),/DECOMPOSIÇÃO DA REGENERAÇÃO|Base municipal|Saturação da facção/);
    assert.deepEqual(errors,[]);
  },
  async "losing one municipality immediately removes its NUTS III regeneration bonus"() {
    const {page,errors}=await campaign("1106",DESKTOP,true);
    const result=await page.evaluate(()=>{
      const player=PBR.s.player,region=PBR.reg(PBR.s.byId.get(player));
      const [name,members]=[...PBR.s.regionMembers].filter(([r,m])=>r!==region&&m.length>1).sort((a,b)=>a[1].length-b[1].length)[0];
      members.forEach(k=>PBR.s.owners.set(k,player));
      const before=PBR.regenRate(members[0]),statsBefore=PBR.factionRegionStats(player);
      PBR.s.owners.set(members[members.length-1],player==="1106"?"1107":"1106");
      const after=PBR.regenRate(members[0]),statsAfter=PBR.factionRegionStats(player);
      return {name,before:before.bonus,after:after.bonus,completeBefore:statsBefore.completed.some(r=>r.name===name),completeAfter:statsAfter.completed.some(r=>r.name===name),partial:statsAfter.incomplete.find(r=>r.name===name)};
    });
    assert.equal(result.before,1);
    assert.equal(result.after,0);
    assert.equal(result.completeBefore,true);
    assert.equal(result.completeAfter,false);
    assert.ok(result.partial && result.partial.remaining===1);
    assert.deepEqual(errors,[]);
  },
  async "enemy tap opens the attack panel and attacks only when ATACAR is pressed"() {
    const {page,errors}=await campaign("1106",DESKTOP,true);
    await page.evaluate(()=>{PBR.s.military.set("1106",100);PBR.s.military.set("1107",20);PBR.mapClick("1107")});
    const dialog=modalOpen(page);await dialog.waitFor();
    const text=await dialog.textContent();
    for(const part of ["PAINEL DE ATAQUE","INDIVIDUAL","COMBINADO","70%"])assert.ok(text.includes(part));
    assert.doesNotMatch(text,/Proprietário|Sobreviventes estimados|Rever e confirmar/);
    assert.equal(await dialog.locator('[data-act="review-attack"]').count(),0);
    assert.equal(await owner(page,"1107"),"1107");
    await dialog.locator('[data-act="cancel"]').click();assert.equal(await modalOpen(page).count(),0);
    assert.equal(await owner(page,"1107"),"1107","closing the panel must not execute an attack");
    await page.evaluate(()=>PBR.mapClick("1107"));await modalOpen(page).waitFor();
    await page.waitForTimeout(450);
    const committed=await page.evaluate(()=>PBR.buildAttackPlan("1107","1106").total);
    await confirmAttack(page);
    assert.equal(await owner(page,"1107"),"player");
    const after=await page.evaluate(()=>({source:PBR.s.military.get("1106"),spent:PBR.s.spent.get("1106")}));
    // One regeneration tick (+1) may land between the attack and this reading.
    assert.ok(after.source===30||after.source===31,`source ${after.source}`);assert.ok(after.spent>=committed);
    assert.deepEqual(errors,[]);
  },
  async "attack-only panel allows weak attempts but blocks missing sources and paused games"() {
    const {page,errors}=await campaign("1106",DESKTOP,true);
    await page.evaluate(()=>{PBR.s.military.set("1106",3);PBR.s.military.set("1107",90);PBR.mapClick("1107")});
    let dialog=modalOpen(page);await dialog.waitFor();
    assert.ok(await dialog.locator('[data-act="do-attack"]').isEnabled(),"weak but valid attempts remain possible");
    assert.doesNotMatch(await dialog.textContent(),/fronteira terrestre|Informação sobre o inimigo|Proprietário/);
    await dialog.locator('[data-act="cancel"]').click();
    await page.evaluate(()=>PBR.mapClick("0205"));
    dialog=modalOpen(page);await dialog.waitFor();
    assert.ok(await dialog.locator('[data-act="do-attack"]').isDisabled());
    assert.match(await dialog.textContent(),/TROPAS INSUFICIENTES/);
    await dialog.locator('[data-act="cancel"]').click();
    await page.evaluate(()=>PBR.mapClick("1107"));
    await page.locator("#pauseBtn").evaluate(b=>b.click());
    await page.waitForFunction(()=>document.querySelector('#muniDashModal [data-act="do-attack"]')?.disabled);
    assert.equal(await owner(page,"1107"),"1107");
    assert.deepEqual(errors,[]);
  },
  async "upgrading a municipality needs confirmation and updates only that municipality"() {
    const { page, errors } = await campaign("1106", DESKTOP, true);
    await page.evaluate(() => { PBR.s.military.set("1106", 85); PBR.mapClick("1106"); });
    const upgrade = page.locator('#muniDash .md-upgrade-cta [data-act="upgrade"]');
    assert.ok(await upgrade.isVisible(), "player upgrade must be visible while the mobile dashboard is collapsed");
    await upgrade.click();
    await modalOpen(page).waitFor();
    await page.locator('[data-act="cancel"]').click();
    assert.deepEqual(await page.evaluate(() => [PBR.maxMilitary("1106"), PBR.s.military.get("1106") >= 85]), [100, true], "cancelling must not spend anything");
    await upgrade.click();
    await page.locator('[data-act="do-upgrade"]').click();
    const result = await page.evaluate(() => ({ cap: PBR.maxMilitary("1106"), mil: PBR.s.military.get("1106"), spent: PBR.s.spent.get("1106"), other: PBR.maxMilitary("1107") }));
    assert.deepEqual([result.cap, result.spent, result.other], [101, 80, 100]);
    assert.ok(result.mil >= 5 && result.mil <= 12, `unexpected troops after sacrifice: ${result.mil}`);
    assert.deepEqual(errors, []);
  },
  async "manual capacity upgrade is hidden for enemies and disabled below the 80-soldier cost"() {
    const {page,errors}=await campaign("1106",DESKTOP,true);
    await page.evaluate(()=>{PBR.s.military.set("1106",79);PBR.mapClick("1106")});
    const own=page.locator('#muniDash .md-upgrade-cta [data-act="upgrade"]');
    assert.ok(await own.isVisible());assert.ok(await own.isDisabled());
    await page.evaluate(()=>PBR.mapClick("1107"));
    assert.equal(await page.locator("#muniDash .md-upgrade-cta").count(),0,"enemy municipalities must not show the player upgrade action");
    assert.deepEqual(errors,[]);
  },
  async "faction saturation accelerates only below-cap municipalities at the expected ratios"() {
    const {page,errors}=await campaign("1106",DESKTOP,true);
    const result=await page.evaluate(()=>{
      const owned=["1106","1107","1108","1109"];
      owned.forEach(k=>{PBR.s.owners.set(k,"1106");PBR.s.militaryCaps.set(k,100)});
      const cases=[];
      for(const full of [0,1,2,3,4]){
        owned.forEach((k,i)=>PBR.s.military.set(k,i<full?100:50));
        const stats=PBR.factionCapacityStats("1106");
        cases.push([stats.atCapacity,stats.owned,stats.percentageAtCapacity,stats.multiplier]);
      }
      owned.forEach((k,i)=>PBR.s.military.set(k,i===0?100:50));
      owned.forEach((k,i)=>PBR.s.military.set(k,i===0?100:50));
      PBR.s.speed=1;PBR.regenerateMilitary();PBR.refresh();PBR.mapClick("1107");
      const displayed=document.querySelector(".md-live-top em").textContent,meta=document.querySelector(".md-faction-regen").textContent;
      return {cases,full:PBR.s.military.get(owned[0]),below:PBR.s.military.get(owned[1]),cap:PBR.maxMilitary(owned[0]),displayed,meta};
    });
    assert.deepEqual(result.cases.map(x=>Number(x[3].toFixed(2))),[1,1.25,1.5,1.75,2]);
    assert.deepEqual(result.cases.map(x=>x[2]),[0,.25,.5,.75,1]);
    assert.equal(result.full,result.cap,"a full municipality must never exceed its own capacity");
    assert.ok(result.below>50&&result.below<=result.cap,"a below-cap municipality must receive accelerated regeneration");
    assert.equal(result.displayed,"+1.25/s");assert.match(result.meta,/25%.*×1.25/);
    assert.deepEqual(errors,[]);
  },
  async "AI automatic capacity upgrades remain faction-local and keep the 80-soldier cost"() {
    const {page,errors}=await campaign("1106",DESKTOP,true);
    const result=await page.evaluate(()=>{
      PBR.s.military.set("1107",90);
      const manualOnEnemy=PBR.upgradeMunicipality("1107",false);
      const upgraded=PBR.upgradeMunicipality("1107",true);
      return {manualOnEnemy,upgraded,cap:PBR.maxMilitary("1107"),troops:PBR.s.military.get("1107"),spent:PBR.s.spent.get("1107")};
    });
    assert.equal(result.manualOnEnemy,false);assert.equal(result.upgraded,true);
    assert.deepEqual([result.cap,result.troops,result.spent],[101,10,80]);
    assert.deepEqual(errors,[]);
  },
  async "the AI only upgrades surplus troops on Normal and Hard"() {
    const { page, errors } = await campaign("1106", DESKTOP, true);
    const r = await page.evaluate(() => {
      clearInterval(PBR.s.tickTimer);
      clearInterval(PBR.s.aiTimer);
      const s = PBR.s, k = "0205", friends = [...s.neighbors.get(k)], out = {};
      s.military.set(k, 100);
      out.frontier = PBR.aiShouldUpgrade(k);
      friends.forEach(n => { s.owners.set(n, k); s.military.set(n, 100); });
      out.safeAndFull = PBR.aiShouldUpgrade(k);
      s.military.set(k, 90);
      out.notFull = PBR.aiShouldUpgrade(k);
      s.military.set(k, 100);
      s.military.set(friends[0], 20);
      out.neighbourNeedsTroops = PBR.aiShouldUpgrade(k);
      s.difficulty = "easy";
      s.military.set(k, 80);
      out.easyKeepsOldRule = PBR.aiShouldUpgrade(k);
      return out;
    });
    assert.deepEqual(r, { frontier: false, safeAndFull: true, notFull: false, neighbourNeedsTroops: false, easyKeepsOldRule: true });
    assert.deepEqual(errors, []);
  },
  async "the AI refuses a pact that would leave a faction with nobody to attack, except on Easy"() {
    const { page, errors } = await campaign("1106", DESKTOP, true);
    const r = await page.evaluate(() => {
      clearInterval(PBR.s.tickTimer);
      clearInterval(PBR.s.aiTimer);
      const s = PBR.s, D = PBR.diplomacy;
      const [lone, [host]] = [...s.neighbors].map(([k, set]) => [k, [...set]]).find(([k, set]) => k !== s.player && set.length === 1 && set[0] !== s.player);
      const rivals = [...D.factionBorders(host).keys()].filter(o => o !== lone && o !== s.player).slice(0, 2);
      const signsPact = difficulty => {
        s.difficulty = difficulty;
        D.initialize();
        s.military.set(lone, 10);
        s.military.set(host, 100);
        rivals.forEach(o => D.noteAttack(o, host)); // two fronts make the host glad to accept
        for (let i = 0; i < 200; i++) {
          s.elapsed += 8;
          D.aiCycle();
          if (D.treaty(lone, host)) return true;
        }
        return false;
      };
      return { easy: signsPact("easy"), normal: signsPact("normal"), hard: signsPact("hard") };
    });
    assert.deepEqual(r, { easy: true, normal: false, hard: false });
    assert.deepEqual(errors, []);
  },
  async "closing the attack-only panel keeps the map where it was"() {
    const { page, errors } = await campaign("1106", DESKTOP, true);
    await page.waitForTimeout(350); // let the initial command-panel resize settle before measuring the map
    await page.evaluate(() => { window.testMap.setView([38.9, -9.0], 9, { animate: false }); PBR.mapClick("1107"); });
    const centre = () => page.evaluate(() => { const c = window.testMap.getCenter(); return [c.lat.toFixed(5), c.lng.toFixed(5), window.testMap.getZoom()]; });
    const before = await centre();
    await page.locator('[data-act="cancel"]').click();
    assert.equal(await page.locator("#muniDashModal:not(.hidden)").count(), 0);
    const after = await centre();
    assert.ok(Math.abs(Number(after[0]) - Number(before[0])) < 0.01 && Math.abs(Number(after[1]) - Number(before[1])) < 0.01 && after[2] === before[2], `map moved after closing attack panel: before=${before}, after=${after}`);
    await page.evaluate(() => PBR.mapClick("1107"));
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("#muniDashModal:not(.hidden)").count(), 0);
    assert.deepEqual(errors, []);
  },
  async "the selected municipality is highlighted, friend or enemy, and the highlight clears on close"() {
    const { page, errors } = await campaign("1106", DESKTOP, true);
    const rings = () => page.evaluate(() => { let n = 0; window.testMap.eachLayer(l => { if (l.options?.pane === "selection" && l.feature) n++; }); return n; });
    await page.evaluate(() => PBR.mapClick("1107"));
    assert.equal(await rings(), 2, "halo and ring around the enemy municipality");
    await page.evaluate(() => PBR.mapClick("1106"));
    assert.equal(await rings(), 2);
    await page.keyboard.press("Escape");
    assert.equal(await rings(), 0);
    assert.deepEqual(errors, []);
  },
  async "AI factions keep playing by the same rules: caps hold, nothing turns into NaN, expansion continues"() {
    const { page, errors } = await campaign("1106", DESKTOP);
    await page.evaluate(() => { const speed = document.getElementById("speedSelect"); speed.value = "8"; speed.dispatchEvent(new Event("change")); });
    const problems = [];
    let factions = 308;
    for (let i = 0; i < 18; i++) {
      await page.waitForTimeout(1000);
      const r = await page.evaluate(() => {
        const bad = []; let total = 0, caps = 0;
        for (const [k, f] of PBR.s.byId) {
          const mil = PBR.s.military.get(k), cap = PBR.maxMilitary(k);
          total += mil; caps += cap;
          if (!Number.isFinite(mil) || mil < 0 || mil > cap) bad.push(`${k}:${mil}/${cap}`);
          if (!PBR.s.byId.has(PBR.s.owners.get(k))) bad.push(`${k}: unknown owner`);
          if (!(PBR.s.generated.get(k) >= 0 || PBR.s.generated.get(k) === undefined)) bad.push(`${k}: stats`);
        }
        return { bad, total, caps, factions: PBR.counts().size, running: PBR.s.running };
      });
      problems.push(...r.bad); factions = r.factions;
      assert.ok(r.total <= r.caps);
      if (!r.running) break;
    }
    assert.deepEqual(problems.slice(0, 5), []);
    assert.ok(factions < 300, `the AI never expanded (${factions} factions left)`);
    assert.deepEqual(errors, []);
  },

  async "livestock and agriculture resource maps render all 308 classifications on mobile"() {
    const { page, errors } = await campaign("1106");
    await page.evaluate(async () => { await PBR.resources.ready; PBR.s.paused = true; });
    await page.locator("#mapModeSelect").selectOption("livestock");
    await page.locator("#resourceLegend").waitFor();
    assert.equal(await page.locator("#resourceLegend .res-chip").count(), 6);
    assert.match(await page.locator("#resourceLegend").textContent(), /308 municípios classificados/);
    await page.evaluate(() => PBR.mapClick("1106"));
    await page.locator("#resourceInfo").waitFor();
    assert.match(await page.locator("#resourceInfo").textContent(), /Especialização dominante/);
    await page.locator('#resourceLegend [data-res="panel"]').tap();
    assert.equal(await page.locator("#resourcePanel .res-card").count(), 6);
    await page.locator('#resourcePanel [data-res="close-panel"]').tap();
    await page.locator("#mapModeSelect").selectOption("agriculture");
    await page.locator("#resourceLegend").waitFor();
    assert.equal(await page.locator("#resourceLegend .res-chip").count(), 7);
    assert.match(await page.locator("#resourceLegend").textContent(), /308 municípios classificados/);
    assert.equal(await page.locator("#resourcePanel").isHidden(), true);
    const state = await page.evaluate(() => {
      const sum = family => PBR.resources.dbs.get(family).categories.reduce((n,c) => n + PBR.resources.stats(family,c.id).total, 0);
      const row = PBR.resources.record("1106");
      return {
        mode: PBR.s.mapMode,
        livestockTotal: sum("livestock"),
        agricultureTotal: sum("agriculture"),
        row,
        fill: PBR.resources.style(PBR.s.byId.get("1106"), false).fillColor,
        expectedFill: PBR.resources.dbs.get("agriculture").categories.find(c => c.id === row.category_id).color
      };
    });
    assert.equal(state.mode, "agriculture");
    assert.equal(state.livestockTotal, 308);
    assert.equal(state.agricultureTotal, 308);
    assert.equal(state.row.status, "classified");
    assert.equal(state.fill, state.expectedFill, "classified municipality must be visibly coloured on the agriculture map");
    await page.evaluate(() => {
      const data = PBR.resources.dbs.get("agriculture");
      PBR.resources.prepare("agriculture", { categories: data.categories, municipalities: [
        { municipality_id: "1106", category_id: "cereals", value: 120, status: "measured", reference_year: 2024, source: "Fixture de teste" },
        { municipality_id: "1106", category_id: "fruit", value: 300, status: "measured", reference_year: 2024, source: "Fixture de teste" }
      ]});
      PBR.setMapMode("agriculture");
      PBR.mapClick("1106");
    });
    assert.match(await page.locator("#resourceInfo").textContent(), /Cereais/);
    assert.match(await page.locator("#resourceInfo").textContent(), /Fruticultura/);
    const dominant = await page.evaluate(() => ({
      rows: PBR.resources.rowsFor("1106").length,
      category: PBR.resources.record("1106").category_id,
      fill: PBR.resources.style(PBR.s.byId.get("1106"), false).fillColor,
      fruitColor: PBR.resources.dbs.get("agriculture").categories.find(c => c.id === "fruit").color
    }));
    assert.equal(dominant.rows, 2, "one municipality must retain several crop categories");
    assert.equal(dominant.category, "fruit", "the default thematic map uses the largest comparable production value");
    assert.equal(dominant.fill, dominant.fruitColor);
    await page.locator('#resourceLegend [data-category="cereals"]').tap();
    const filtered = await page.evaluate(() => ({
      category: PBR.resources.record("1106").category_id,
      fill: PBR.resources.style(PBR.s.byId.get("1106"), false).fillColor,
      color: PBR.resources.dbs.get("agriculture").categories.find(c => c.id === "cereals").color
    }));
    assert.equal(filtered.category, "cereals");
    assert.equal(filtered.fill, filtered.color);
    assert.deepEqual(errors, []);
  },

  async "campaign survives browser reload and can be explicitly resumed"() {
    const { page, errors } = await campaign("1106", DESKTOP, true);
    const savedState = await page.evaluate(() => {
      clearInterval(PBR.s.tickTimer);
      clearInterval(PBR.s.aiTimer);
      const target = PBR.targetsForOwner(PBR.s.player, PBR.s.player)[0];
      if (!target) throw new Error("Persistence fixture needs an adjacent target");
      PBR.s.owners.set(target, PBR.s.player);
      PBR.s.military.set(target, 42);
      PBR.s.elapsed = 123;
      PBR.s.paused = true;
      PBR.refresh();
      return { player: PBR.s.player, target, elapsed: PBR.s.elapsed };
    });
    await page.reload();
    await page.waitForSelector(".faction-option");
    await page.waitForFunction(() => !document.getElementById("continueCampaignBtn").classList.contains("hidden"));
    await page.locator("#continueCampaignBtn").click();
    await page.waitForSelector("#factionScreen", { state: "hidden" });
    const restored = await page.evaluate(target => ({
      player: PBR.s.player,
      owner: PBR.s.owners.get(target),
      military: PBR.s.military.get(target),
      elapsed: PBR.s.elapsed,
      paused: PBR.s.paused
    }), savedState.target);
    assert.deepEqual(restored, {
      player: savedState.player,
      owner: savedState.player,
      military: 42,
      elapsed: 123,
      paused: true
    });
    assert.deepEqual(errors, []);
  },
  async "diplomacy opens with neighbouring factions and can reveal the full faction list"() {
    const { page, errors } = await campaign("1106", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, true);
    await page.evaluate(() => { PBR.s.paused = true; clearInterval(PBR.s.tickTimer); clearInterval(PBR.s.aiTimer); });
    await page.locator("#dockDiplomacy").tap();
    await page.locator("#diplomacyPanel.open").waitFor();
    const expected = await page.evaluate(() => [...PBR.diplomacy.getNeighbouringFactionCounts().keys()].sort());
    const shown = await page.locator("#dipFactionList .dip-faction").evaluateAll(nodes => nodes.map(node => node.dataset.id).sort());
    assert.ok(expected.length > 0, "The selected faction should have adjacent factions in the test map");
    assert.deepEqual(shown, expected, "The diplomacy panel should initially show only factions adjacent by land or sea");
    assert.equal(await page.locator("#dipNeighboursFilter").getAttribute("aria-pressed"), "true");
    assert.match(await page.locator("#dipNeighbourHint").textContent(), /ligações terrestres e marítimas/);
    assert.match(await page.locator("#dipFactionList").textContent(), /municípios adjacentes/);
    await page.locator("#dipNeighboursFilter").tap();
    assert.equal(await page.locator("#dipNeighboursFilter").getAttribute("aria-pressed"), "false");
    assert.equal(await page.locator("#dipFactionList .dip-faction").count(), 307, "The all-factions view should include every other surviving faction");
    await page.locator("#dipNeighboursFilter").tap();
    assert.equal(await page.locator("#dipNeighboursFilter").getAttribute("aria-pressed"), "true", "The neighbour filter should be reversible");
    assert.equal(await page.locator("#dipFactionList .dip-faction").count(), expected.length);
    await page.locator("#dipNeighboursFilter").tap();
    assert.equal(await page.locator("#dipNeighboursFilter").getAttribute("aria-pressed"), "false");
    await page.locator('[data-dip-filter="all"]').tap();
    assert.equal(await page.locator("#dipFactionList .dip-faction").count(), 307);
    assert.deepEqual(errors, []);
  },

  async "a resumed campaign keeps every map mode usable"() {
    const { page, errors } = await campaign("1106");
    await page.reload();
    await page.waitForSelector("#loading", { state: "hidden" });
    await page.locator("#continueCampaignBtn").tap();
    await page.waitForSelector("#factionScreen", { state: "hidden" });
    assert.equal(await page.locator("#mapModeSelect:disabled").count(), 0);
    for (const mode of ["diplomatic", "geology", "livestock", "agriculture", "standard"]) {
      await page.locator("#mapModeSelect").selectOption(mode);
      assert.equal(await page.evaluate(() => PBR.s.mapMode), mode);
    }
    assert.deepEqual(errors, []);
  },

  async "resource panel 'Ver no mapa' closes the panel and keeps the category selected"() {
    const { page, errors } = await campaign("1106");
    await page.evaluate(() => PBR.resources.ready);
    for (const mode of ["agriculture", "livestock"]) {
      await page.locator("#mapModeSelect").selectOption(mode);
      const chip = page.locator("#resourceLegend .res-chip").first();
      await chip.tap(); // already focused before opening the panel
      await page.locator('#resourceLegend [data-res="panel"]').tap();
      await page.locator('#resourcePanel [data-res="highlight"]').first().tap();
      assert.equal(await page.locator("#resourcePanel").isVisible(), false, mode);
      assert.equal(await chip.getAttribute("aria-pressed"), "true", mode);
    }
    assert.deepEqual(errors, []);
  },

  async "resource legend never covers the command button, and the diplomatic card header stays in one row"() {
    const { page, errors } = await campaign("1106");
    await page.evaluate(() => PBR.resources.ready);
    for (const mode of ["agriculture", "livestock"]) {
      await page.locator("#mapModeSelect").selectOption(mode);
      assert.equal(await page.locator("#openPanelFab").isVisible(), false, mode);
    }
    await page.locator("#mapModeSelect").selectOption("standard");
    assert.equal(await page.locator("#openPanelFab").isVisible(), true);
    await page.locator("#mapModeSelect").selectOption("diplomatic");
    await page.evaluate(() => PBR.diplomacy.inspectTerritory("1106"));
    const swatch = await page.locator(".dip-owner-heading > i").boundingBox();
    const label = await page.locator(".dip-owner-heading > span").boundingBox();
    assert.ok(swatch.x + swatch.width <= label.x, "swatch sits beside the faction name");
    assert.deepEqual(errors, []);
  },

  async "the attack panel says when a treaty is what blocks the attack"() {
    const { page, errors } = await campaign("1106", undefined, true);
    await page.evaluate(() => {
      clearInterval(PBR.s.tickTimer);
      clearInterval(PBR.s.aiTimer);
      const target = PBR.targetsForOwner(PBR.s.player, PBR.s.player)[0];
      PBR.s.military.set(target, 5);
      PBR.diplomacy.propose(target, "nap");
      if (!PBR.diplomacy.treaty(PBR.s.player, target)) throw new Error("fixture: pact was refused");
      PBR.mapClick(target);
    });
    const dialog = page.locator("#muniDashModal");
    assert.match(await dialog.innerText(), /acordo ativo/i);
    assert.doesNotMatch(await dialog.innerText(), /fronteira terrestre/);
    assert.equal(await dialog.locator('[data-act="do-attack"]').isDisabled(), true);
    assert.match(await page.locator("#toast").innerText(), /acordo ativo/);
    assert.deepEqual(errors, []);
  },

  async "side panel and tooltip never show long decimals"() {
    const { page, errors } = await campaign("1106", DESKTOP, true);
    const text = await page.evaluate(() => {
      clearInterval(PBR.s.tickTimer);
      clearInterval(PBR.s.aiTimer);
      PBR.s.military.set(PBR.s.player, 51.1000000001);
      PBR.refresh();
      return document.getElementById("selectedHint").textContent + document.getElementById("attackTargets").textContent;
    });
    assert.match(text, /Força militar: 51\/100/);
    assert.doesNotMatch(text, /\d\.\d{3,}/);
    assert.deepEqual(errors, []);
  },

  async "a resource filter never reports another category's municipality as unclassified"() {
    const { page, errors } = await campaign("1106", DESKTOP, true);
    await page.evaluate(() => PBR.resources.ready);
    for (const [mode, title] of [["agriculture", "Mapa agrícola"], ["livestock", "Mapa pecuário"]]) {
      await page.locator("#mapModeSelect").selectOption(mode);
      await page.locator("#resourceLegend .res-chip").first().click();
      const other = await page.evaluate(mode => {
        const [first, second] = PBR.resources.dbs.get(mode).categories;
        const k = PBR.resources.members.get(mode).get(second.id)[0];
        PBR.mapClick(k);
        return { name: second.name_pt, hover: PBR.resources.hoverText(k) };
      }, mode);
      const info = await page.locator("#resourceInfo").innerText();
      assert.ok(info.includes(other.name), `${mode}: ${info}`);
      assert.doesNotMatch(info + other.hover, /sem classificação|Não disponível/i);
      assert.equal(await page.locator("#selectedTitle").textContent(), title);
    }
    assert.deepEqual(errors, []);
  },

  async "desktop toolbar stays on the map and clear of the municipality panel"() {
    for (const [width, height] of [[860, 700], [1100, 700], [1440, 900]]) {
      const { page, errors } = await campaign("1106", { viewport: { width, height } }, true);
      await page.evaluate(() => PBR.mapClick("1106"));
      await page.locator("#muniDash").waitFor();
      await page.waitForTimeout(500); // the panel slides in
      const [wrap, area, modes, bar, panel] = await Promise.all([".map-wrap", "#areaSelect", ".map-mode-select-wrap", ".map-toolbar", "#muniDash"].map(q => page.locator(q).boundingBox()));
      for (const box of [area, modes]) assert.ok(box.x + box.width <= wrap.x + wrap.width + 1, `${width}px: toolbar leaves the map`);
      assert.ok(panel.y >= bar.y + bar.height - 1, `${width}px: panel under the toolbar`);
      assert.deepEqual(errors, []);
      await page.context().close();
    }
  },

  async "the map section collapses, reopens, keeps working and is remembered"() {
    for (const options of [devices["iPhone 13"], LANDSCAPE, { viewport: { width: 1366, height: 768 } }]) {
      const { page, errors } = await campaign("1106", options);
      const size = () => page.evaluate(() => ({ map: document.getElementById("map").getBoundingClientRect().height, panel: document.getElementById("sidePanel").getBoundingClientRect().width, view: innerWidth, leaflet: window.testMap.getSize().y }));
      const open = await size();
      await page.locator("#mapToggle").click();
      assert.equal(await page.locator("#mapToggle").getAttribute("aria-expanded"), "false");
      assert.ok(await page.locator("#map").isHidden());
      assert.ok(await page.locator("#restartBtn").isVisible(), "the command centre takes over the space");
      assert.ok((await size()).panel > open.view - 2, "the command centre uses the full width");
      await page.reload();
      await page.waitForSelector("#continueCampaignBtn:not(.hidden)");
      await page.locator("#continueCampaignBtn").click();
      await page.waitForSelector("#factionScreen", { state: "hidden" });
      assert.ok(await page.locator("#map").isHidden(), "collapsed state is remembered");
      await page.locator("#mapToggle").click();
      await page.waitForTimeout(300);
      const again = await size();
      assert.ok(again.map > 150 && Math.abs(again.leaflet - again.map) < 2, "Leaflet matches the reopened box");
      await page.evaluate(() => PBR.mapClick("1106"));
      await page.locator("#muniDash").waitFor();
      await page.locator("#mapToggle").click();
      assert.ok(await page.locator("#muniDash").isHidden(), "collapsing closes the municipality panel");
      await page.evaluate(() => PBR.mapClick("1106"));
      await page.locator("#muniDash").waitFor(); // opening a municipality reopens the map
      assert.equal(await page.locator("#mapToggle").getAttribute("aria-expanded"), "true");
      assert.deepEqual(errors, []);
      await page.context().close();
    }
  },

  async "map toolbar selects show their full text on common Android widths"() {
    for (const width of [360, 375, 393, 412]) {
      const { page, errors } = await campaign("1106", { ...devices["Pixel 7"], viewport: { width, height: 800 } });
      // A wide system font is the worst case (Samsung phones, Linux CI) and keeps local and CI runs identical.
      await page.addStyleTag({ content: '*{font-family:"DejaVu Sans",sans-serif!important}' });
      await page.waitForTimeout(300);
      const clipped = await page.evaluate(() => ["mapModeSelect", "areaSelect"].map(id => {
        const el = document.getElementById(id), style = getComputedStyle(el), ctx = document.createElement("canvas").getContext("2d");
        ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        // The native arrow takes about 18px of the box; the selected option must fit beside it.
        const room = el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - 18;
        const need = ctx.measureText(el.selectedOptions[0].text).width;
        return { id, room: Math.round(room), need: Math.round(need), font: style.fontSize };
      }).filter(x => x.need > x.room));
      assert.deepEqual(clipped, [], `${width}px: selected text is clipped`);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width}px: page scrolls sideways`);
      assert.deepEqual(errors, []);
      await page.context().close();
    }
  },

  async "toasts, treaty notices and monopoly alerts share one stack and never overlap"() {
    for (const options of [devices["Pixel 7"], { viewport: { width: 1366, height: 768 } }]) {
      const { page, errors } = await campaign("1106", options);
      const result = await page.evaluate(() => {
        const add = (id, cls, text) => { const el = document.createElement("div"); el.className = cls; el.textContent = text; document.getElementById(id).appendChild(el); return el; };
        add("geologyNotices", "geo-notice rival", "ALJEZUR obteve o monopólio de Sienitos.");
        add("resourceNotices", "res-notice rival", "SINES obteve o monopólio de Ovinos.");
        const toast = document.getElementById("toast"); toast.textContent = "Ataque repelido! Perdeste 12 soldados."; toast.classList.add("show");
        PBR.diplomacy.propose("0000", "nap"); // the real treaty notice
        const dock = document.getElementById("noticeDock");
        const shown = [...document.querySelectorAll(".geo-notice,.res-notice,#toast,#diplomacyNotice")];
        const boxes = shown.map(el => { const b = el.getBoundingClientRect(); return { name: el.className || el.id, inDock: Boolean(dock?.contains(el)), x: b.x, y: b.y, r: b.right, b: b.bottom }; });
        const overlaps = [];
        for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
          const a = boxes[i], c = boxes[j];
          if (Math.min(a.r, c.r) - Math.max(a.x, c.x) > 1 && Math.min(a.b, c.b) - Math.max(a.y, c.y) > 1) overlaps.push(`${a.name} x ${c.name}`);
        }
        return { count: boxes.length, notInDock: boxes.filter(b => !b.inDock).map(b => b.name), overlaps, offscreen: boxes.filter(b => b.x < 0 || b.r > innerWidth).map(b => b.name) };
      });
      assert.equal(result.count, 4, "all four notice channels are on screen");
      assert.deepEqual(result.notInDock, [], "every channel lives in the shared dock");
      assert.deepEqual(result.overlaps, [], "notices do not draw on top of each other");
      assert.deepEqual(result.offscreen, []);
      assert.deepEqual(errors, []);
      await page.context().close();
    }
  },

  async "the faction card stays one compact row on phones, even with a long name"() {
    for (const width of [360, 412]) {
      const { page, errors } = await campaign("1106", { ...devices["Pixel 7"], viewport: { width, height: 800 } });
      await page.locator("#openPanelFab").click();
      await page.locator("#panelOwned").waitFor();
      const measure = () => page.evaluate(() => {
        const card = document.querySelector(".player-card").getBoundingClientRect(), name = document.getElementById("playerName").getBoundingClientRect(), count = document.getElementById("panelOwned").getBoundingClientRect();
        return { height: Math.round(card.height), sameRow: count.top < name.bottom && name.top < count.bottom, inside: count.right <= card.right && name.left >= card.left, sideways: document.documentElement.scrollWidth > innerWidth };
      });
      for (const name of [null, "VILA NOVA DE SANTO ANDRÉ"]) {
        if (name) await page.evaluate(text => { document.getElementById("playerName").textContent = text; }, name);
        const box = await measure();
        assert.ok(box.height <= 100, `${width}px ${name ?? "Lisboa"}: card is ${box.height}px tall`);
        assert.ok(box.sameRow && box.inside && !box.sideways, `${width}px ${name ?? "Lisboa"}: name and count share a row inside the card`);
      }
      assert.equal(await page.locator("#panelOwned").textContent(), "1");
      assert.deepEqual(errors, []);
      await page.context().close();
    }
  },

});

let failed = 0;
for (const [name, run] of Object.entries(tests)) {
  if (process.env.ONLY && !new RegExp(process.env.ONLY, "i").test(name)) continue; // e.g. ONLY=dashboard node tests/browser.mjs
  try { await run(); console.log(`ok   ${name}`); }
  catch (error) { failed++; console.error(`FAIL ${name}\n${error.stack}`); }
  for (const context of browser.contexts()) await context.close();
}
await browser.close();
server.close();
process.exit(failed ? 1 : 0);
