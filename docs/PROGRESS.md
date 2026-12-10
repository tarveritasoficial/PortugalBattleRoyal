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

## Next
- Audit: AI/difficulty simulation, restart, victory/defeat, Android Chrome landscape, live site.
