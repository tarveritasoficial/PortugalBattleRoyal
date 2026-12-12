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
- AI decisions (owner request, Normal/Hard only): upgrades only spend surplus troops, and pacts
  never close a faction's last front. Same-length simulations end with 7 (Normal) / 5 (Hard)
  factions instead of 16. Easy is unchanged.

## Verified (2026-12-10)
- All browser and data tests pass on `main`; GitHub Actions green; Pages serves `pwa-v90`.
- Long AI runs on all three difficulties: no troop/capacity violations or console errors.
- Layouts checked in emulation (phone portrait/landscape, desktop 860-1920px).
- Resource, livestock and geology data match all 308 municipality ids and names.

## Visual redesign (2026-12-12)
- Shared design layer in `theme.css` (loaded last): tokens, Alegreya headings (local, OFL), cards, ranked buttons, line icons, motion with `prefers-reduced-motion`.
- Map: dark nautical background, muted AI colours, player always gold, hover highlight, municipality names from zoom 10.
- `ui.js` (presentation only): troops / regeneration / at-cap strip, selection pulse, gain/loss feedback.
- Fixed: diplomacy counters unreadable on desktop. Forecast labels now in Portuguese.

## Next
- The older stylesheets still hold overridden colours; they could be folded into `theme.css`.
- There are no neutral territories in the game (every municipality starts as its own faction), so only player and AI are told apart.
- Try the live game on a real Android phone (only emulated so far).
- At 8x a slow phone (4x CPU throttle) keeps the main thread ~75% busy; the AI planner (`aiPlanForTarget`, which rescans all 308 municipalities per plan) is the cost.

## Debug pass (2026-12-12)
- Fixed: with diplomacy, geology or resource panels open at game end, "Jogar novamente" could be covered.
- Fixed: tapping the Leaflet credit on the map left the game. The command drawer now closes on restart.
