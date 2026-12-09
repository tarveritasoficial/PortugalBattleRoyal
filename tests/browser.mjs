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

const tests = {
  async "loads all 308 factions without errors"() {
    const { page, errors } = await open();
    assert.equal(await page.locator(".faction-option").count(), 308);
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
  async "taps select municipalities in both map views"() {
    for (const view of ["municipality", "nuts"]) {
      const { page, errors } = await campaign();
      if (view === "nuts") {
        await page.locator('[data-view="nuts"]').click();
        await page.waitForFunction(() => document.querySelector(".leaflet-regions-pane canvas"));
      }
      await tapPlace(page, PLACES.beja);
      await page.waitForFunction(() => /BEJA/.test(document.getElementById("selectedTitle").textContent + document.getElementById("selectedHint").textContent), null, { timeout: 3000 })
        .catch(() => assert.fail(`Tapping Beja did nothing in ${view} view`));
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
    const { page, errors } = await campaign("1106", undefined, true);
    await page.locator("#openPanelFab").click();
    await page.locator("#attackTargets [data-target]").first().click();
    assert.match(await page.locator("#attackTargets").textContent(), /PODES ATACAR/);
    await page.locator("#attackTargets [data-combined-attack]:not([disabled])").click();
    assert.equal(await page.locator("#panelOwned").textContent(), "2");
    await page.locator("#pauseBtn").click();
    const snapshot = () => page.evaluate(() => ["panelOwned", "factionsStat", "ranking"].map(id => document.getElementById(id).textContent));
    const before = await snapshot();
    await page.evaluate(() => { for (const view of ["nuts", "municipality", "nuts"]) document.querySelector(`[data-view="${view}"]`).click(); });
    assert.deepEqual(await snapshot(), before);
    assert.equal(await page.locator("#pointsStat").count(), 0, "Global economic points must not appear in the interface");
    assert.deepEqual(errors, []);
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
      // Make the computer pick Lisboa's neighbours until one of them attacks Lisboa.
      let seed = 7;
      Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      const speed = document.getElementById("speedSelect");
      speed.value = "8";
      speed.dispatchEvent(new Event("change"));
    });
    const neighbours = await page.evaluate(async () => {
      const names = [...document.querySelectorAll("#attackTargets [data-target] span")].map(span => span.textContent);
      return names;
    });
    await page.waitForSelector("#resultModal:not(.hidden)", { timeout: 60000 });
    const text = await page.locator("#resultText").textContent();
    const attacker = text.match(/facção de (.+) eliminou/)?.[1];
    assert.ok(neighbours.includes(attacker), `${attacker} does not border Lisboa (${neighbours.join(", ")})`);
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
        if (["1106", "1107"].includes(l.feature?.properties.DICO)) found[l.feature.properties.DICO] = l.options.fillColor;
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
      document.getElementById("pauseBtn").click();
      document.querySelector('[data-target="1107"]').click();
      document.getElementById("pauseBtn").click();
      document.querySelector('[data-combined-attack="1107"]').click();
    });
    const after = await fills();
    assert.equal(after["1107"], after["1106"]);
    assert.ok(after.TESTE.includes(after["1106"]), "Conquered region border must take the faction colour");
    assert.deepEqual(errors, []);
  },
  async "an island can attack by sea"() {
    const { page, errors } = await campaign("4901", undefined, true); // Corvo has no land border at all.
    await page.evaluate(() => document.getElementById("openPanelFab").click());
    const target = page.locator('#attackTargets [data-target="4802"]');
    assert.match(await target.textContent(), /POR MAR/);
    await target.click();
    assert.match(await page.locator("#attackTargets").textContent(), /PODES ATACAR/);
    await page.locator('#attackTargets [data-combined-attack]:not([disabled])').click();
    assert.equal(await page.locator("#panelOwned").textContent(), "2");
    assert.deepEqual(errors, []);
  },
  async "restarting clears pause and day counter"() {
    const { page, errors } = await campaign();
    page.on("dialog", dialog => dialog.accept());
    await page.locator("#openPanelFab").click();
    await page.locator("#pauseBtn").click();
    await page.evaluate(() => { document.getElementById("turnStat").textContent = "DIA 9"; });
    await page.locator("#restartBtn").click();
    await page.locator('[data-faction="1106"]').click();
    await page.locator("#factionStartBtn").click();
    assert.match(await page.locator("#pauseBtn").textContent(), /Pausar/);
    assert.equal(await page.locator("#turnStat").textContent(), "DIA 1");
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

let failed = 0;
for (const [name, run] of Object.entries(tests)) {
  try { await run(); console.log(`ok   ${name}`); }
  catch (error) { failed++; console.error(`FAIL ${name}\n${error.stack}`); }
  for (const context of browser.contexts()) await context.close();
}
await browser.close();
server.close();
process.exit(failed ? 1 : 0);
