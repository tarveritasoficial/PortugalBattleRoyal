# Debug audit progress

Working directly on `main`, one tested fix per commit. Before each push:
`node tests/validate-ui.mjs && node tests/browser.mjs` (`ONLY=<name>` runs one test).
When a script or stylesheet changes, bump its `?v=` in `index.html` and `CACHE` in `sw.js`.

## Done
- Resuming a saved campaign left all map mode buttons disabled.
- Resource panel "Ver no mapa" left the panel covering the map (and toggled an active filter off).
- Resource legend covered the "Comando" button on phones.
- Diplomatic territory card header had a stretched colour swatch.
- Attack panel and toast blamed borders/troops when an active treaty blocked the attack.
- AI turns froze slow phones (~250 ms per cycle at 4x CPU throttle): skip pointless sea-port walks.
- Side panel and tooltip showed raw fractional troops/rates.
- Resource filter made other municipalities read as "sem classificação"; side panel showed "Painel de ataque" on resource maps.
- Desktop 851-1200px: toolbar spilled off the map and covered the municipality panel.

## Verified (2026-12-10)
- All browser and data tests pass on `main`; GitHub Actions green; Pages serves `pwa-v89`.
- Long AI runs on all three difficulties: no troop/capacity violations or console errors.
- Layouts checked in emulation (phone portrait/landscape, desktop 860-1920px).
- Resource, livestock and geology data match all 308 municipality ids and names.

## Next (nothing critical open)
- Try the live game on a real Android phone (only emulated so far).
- Owner decision, not a bug fix: the AI spends 80 troops on a capacity upgrade as soon as a
  municipality reaches 80, so AI garrisons rarely exceed 80.
- Minor: the game speed (e.g. 8x) carries over to a new campaign after restart.
