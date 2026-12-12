# Portugal Battle Royale

A real-time territorial strategy game set across all **308 municipalities of Portugal**. Choose a starting municipality, expand your territory, manage local military strength, complete NUTS III regions and negotiate with rival factions.

**[▶ Play Portugal Battle Royale](https://tarveritasoficial.github.io/PortugalBattleRoyal/)**

[Repository](https://github.com/tarveritasoficial/PortugalBattleRoyal)

## Game overview

- **Portugal-wide campaign:** municipalities across mainland Portugal, the Azores and Madeira.
- **Territorial expansion:** conquer neighbouring municipalities and use the defined maritime routes to move between eligible coastal locations.
- **Three difficulty levels:** Easy, Normal and Hard. Normal is the default; difficulty changes AI behaviour and decision tempo.
- **Local military system:** each municipality has its own troops and capacity. There is no global troop reserve.
- **Regional objectives:** completing a NUTS III region grants a local regeneration bonus to municipalities in that region.
- **Diplomacy:** negotiate non-aggression pacts, alliances and peace treaties with other factions.
- **Thematic maps:** switch between the standard, diplomatic, geological, livestock and agriculture map views.
- **Pause, speed controls, zoom and map navigation** for managing the campaign.

## How to play

1. Open the game and choose a difficulty: **Easy**, **Normal** or **Hard**.
2. Select a municipality to establish your faction.
3. Select one of your municipalities to inspect its military, economy, defence and regional information.
4. Select an enemy municipality to open the attack panel.
5. Choose an attack mode:
   - **Individual:** uses the strongest eligible friendly municipality.
   - **Combined:** automatically uses all eligible friendly municipalities.
6. Set the commitment percentage (10–100%, in 5% steps; default 70%) and review the tactical estimate.
7. Press **Attack** to execute. The game validates the target and available forces again before spending troops.

An attack succeeds only when the committed force is **strictly greater** than the defending force. On success, surviving troops become the garrison of the conquered municipality.

## Military and regional systems

- Each municipality starts with a military capacity of **100**.
- Local troops regenerate over time. Municipalities in a fully controlled NUTS III region receive an additional regional regeneration bonus.
- Faction saturation can increase regeneration for municipalities that are below their individual capacity.
- The municipality dashboard explains the sources of regeneration and displays military capacity and regional progress.
- The player can permanently increase the capacity of an owned municipality by **+1** by spending **80 local troops**. AI factions can manage their own capacity automatically.
- Diplomatic agreements affect which factions may attack one another, but do not change the underlying attack, defence, regeneration or conquest formulas.

## Diplomacy

Diplomacy allows factions to negotiate during a campaign:

- Relations range from -100 to +100, from hostile to allied.
- **Non-aggression pact:** 180 seconds of campaign time.
- **Military alliance:** 240 seconds of campaign time.
- **Peace treaty:** 180 seconds of campaign time; available during war.
- Agreements prevent attacks between the signatories, not against third parties.
- AI factions can propose, accept, reject and strategically break agreements. Breaking an agreement carries diplomatic penalties.
- Campaign time, including treaty duration, follows the game clock: pausing stops it and game speed affects it.

## Geographic levels

The control at the top of the map switches between three levels:

1. **Municípios:** the 308 municipalities.
2. **NUTS III:** 25 regions; completing one grants the regional regeneration bonus.
3. **NUTS II:** 7 regions, grouping the NUTS III ones. They carry no bonus of their own.

In the two regional views a compact picker under the map controls selects a region and shows its ownership and municipalities. Regions follow the NUTS 2013 nomenclature used by the municipal data (not the 2024 revision).

## Map layers and resources

The map selector provides five views:

1. **Standard:** municipal ownership.
2. **Diplomatic:** faction relationships and diplomatic status.
3. **Geological:** estimated predominant geological resource by municipality.
4. **Livestock:** the game's assigned livestock specialisation.
5. **Agriculture:** one dominant agricultural specialisation per municipality.

The geological layer currently uses estimates and should not be treated as an official geological classification. Agricultural and livestock specialisations are game-oriented qualitative layers, not official municipal production statistics. Geological and agricultural monopolies can provide in-game bonuses as described by the game systems.

## Data and technology

- Static **HTML, CSS and JavaScript** application.
- Municipal boundaries and NUTS III / NUTS II geometry are stored locally in GeoJSON files under `data/`.
- Municipal adjacency is precomputed and stored locally.
- The game does not need external map tile services or geographic APIs to render its map.
- Leaflet is bundled locally in `vendor/`.
- The campaign is saved in the browser and restored in a paused state when the page is reloaded.

The municipal boundary data is based on Portugal's CAOP. See the [Directorate-General for Territory (DGT) CAOP project](https://github.com/dgterritorio/CAOP) and the data notes in this repository. Geological estimates and thematic assignments are documented in the relevant files under `data/` and `docs/`.

## Run locally

No build step is required. Serve the repository root with a local static server, for example:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Validation

Run the available map, adjacency and interface checks:

```bash
node tests/validate-map.mjs
node tests/validate-nuts.mjs
node tests/validate-adjacency.mjs
node tests/validate-ui.mjs
```

Browser tests use Playwright:

```bash
npm install --no-save playwright
node tests/browser.mjs
```

To run only dashboard-related browser tests:

```bash
ONLY=dashboard node tests/browser.mjs
```

## Deployment

The project is designed for **GitHub Pages**. Push changes to the configured publishing branch and check the repository's Actions tab for the deployment workflow status.

## Project scope

Portugal Battle Royale is an evolving strategy-game project. Its thematic resource layers and historical/geographical representations are intended for gameplay and exploration; they should not be interpreted as authoritative statistical or scientific datasets.
