# Debug audit progress

Working directly on `main`, one tested fix per commit. Before each push:
`node tests/validate-ui.mjs && node tests/browser.mjs` (`ONLY=<name>` runs one test).
When a script or stylesheet changes, bump its `?v=` in `index.html` and `CACHE` in `sw.js`.

## Done
- Resuming a saved campaign left all map mode buttons disabled.
- Resource panel "Ver no mapa" left the panel covering the map (and toggled an active filter off).
- Resource legend covered the "Comando" button on phones.
- Diplomatic territory card header had a stretched colour swatch.

## Next
- Attack panel blames borders when a treaty is what blocks the attack.
- Audit: AI/difficulty simulation, restart, victory/defeat, Android Chrome landscape, live site.
