# Debug audit progress

Working directly on `main`, one tested fix per commit. Before each push:
`node tests/validate-ui.mjs && node tests/browser.mjs` (`ONLY=<name>` runs one test).
When a script or stylesheet changes, bump its `?v=` in `index.html` and `CACHE` in `sw.js`.

## Done
- Resuming a saved campaign left all map mode buttons disabled.

## Next
- Resource panel "Ver no mapa" does not close the panel.
- Phone: resource legend covers the "Comando" button.
- Diplomatic territory card: colour swatch is stretched.
- Attack panel blames borders when a treaty is what blocks the attack.
- Audit: AI/difficulty simulation, restart, victory/defeat, Android Chrome landscape, live site.
