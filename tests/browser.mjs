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

async function open(options = devices["iPhone 13"]) {
  const context = await browser.newContext({ serviceWorkers: "block", ...options });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(url);
  await page.waitForSelector(".faction-option", { timeout: 30000 });
  await page.waitForSelector("#loading", { state: "hidden" });
  return { context, page, errors };
}

const tests = {
  async "loads all 308 factions without errors"() {
    const { page, errors } = await open();
    assert.equal(await page.locator(".faction-option").count(), 308);
    assert.deepEqual(errors, []);
  },
  async "starts a campaign from the picker"() {
    const { page, errors } = await open();
    await page.locator('[data-faction="1106"]').click();
    await page.locator("#factionStartBtn").click();
    await page.waitForSelector("#factionScreen", { state: "hidden" });
    assert.equal(await page.locator("#ownedStat").textContent(), "1");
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
