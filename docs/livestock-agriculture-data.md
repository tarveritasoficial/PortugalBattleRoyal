# Livestock and agricultural data — provenance and limitations

## Current validated coverage

The application and data contracts support multiple category observations for the same municipality. The current datasets deliberately contain **0/308 validated municipality observations**. Empty arrays mean NOT YET VALIDATED, never zero production or zero animals.

## Livestock

Preferred reference: INE Agricultural Census 2019 (Recenseamento Agrícola 2019), reference year 2019.

The public INE historical indicator 0010419 exposed through dados.gov.pt is currently described at agricultural-region/island resolution; the related indicator 0010420 is at NUTS-2013 resolution. Neither series alone supports municipal values. RA2019 material confirms that the census can provide regional information and, where needed, information at parish level. Before aggregation, the actual parish tables, identifiers, coverage, units, and a documented parish-to-DICO crosswalk must be obtained and checked.

Map category grouping:
- `cattle`: bovinos.
- `sheep`: ovinos.
- `goats`: caprinos.
- `pigs`: suínos.
- `poultry`: aves.
- `other`: other animal-head categories only (for example equídeos and coelhos). Do not combine colmeias/cortiços with animal heads because they use a different measurement unit; they need a separate future layer if required.

Sources: https://www.ine.pt/ ; https://ra2019.ine.pt/ ; https://foreststats.pt/variavel/256 (INE source and municipal geography metadata); https://dados.gov.pt/pt/datasets/efetivo-animal-n-o-das-exploracoes-agricolas/ ; https://cap.pt/2021/03/31/recenseamento-agricola-2019-dados-finais/

## Agriculture

Preferred production source: PORDATA municipal indicator 972, backed by INE: https://www.pordata.pt/municipios/producao%2Bdas%2Bprincipais%2Bculturas%2Bagricolas-972-6762. Complementary, different metric: IFAP Pedido Único declared crop areas for 2015–2026 are available by NUTS II, district, municipality and parish. These are declared hectares, not harvested production tonnes, and must be represented as a separate layer rather than mixed into production totals: https://www.ifap.pt/portal/pt/pu-areas-declaradas.

The municipal interface exposes municipality maps and selectable years. Its source categories include cereals for grain, dried legumes, potatoes, industrial crops, horticultural crops, forage crops, fresh fruit, small berries, subtropical fruit, citrus, nuts, vines, and olives. The page reports a latest update of 2026-08-03. A complete municipality-by-category extract still needs to be obtained and validated before the game can colour municipalities or calculate monopolies.

The seven map categories intentionally group the source categories, with all source observations required to share the same reference year and tonne unit:
- `cereals`: cereals for grain.
- `vegetables`: horticultural crops.
- `fruit`: fresh fruit, small berries, subtropical fruit, and citrus.
- `grapes`: vines.
- `olives`: olives.
- `nuts`: nuts.
- `other`: dried legumes, potatoes, industrial crops, and forage crops.

Do not fill gaps from national or regional totals. Keep the original PORDATA/INE source category in each observation's provenance so grouped totals remain auditable.

Sources: https://www.pordata.pt/municipios/producao%2Bdas%2Bprincipais%2Bculturas%2Bagricolas-972 ; https://www.pordata.pt/municipios/produtividade%2Bdas%2Bprincipais%2Bculturas%2Bagricolas-973 ; https://www.ine.pt/

## Resource monopoly gameplay

The resource map module grants +10% military regeneration when a faction controls every municipality with a validated observation in at least one category of a family. Multiple monopolies inside the same family do not stack; livestock and agriculture bonuses stack across families. Losing any required municipality removes the corresponding monopoly immediately. The AI receives target-priority and reinforcement-priority signals for these resource groups; this does not change combat formulas or attack eligibility. Bonuses remain inactive while a family has no validated municipal observations.

Additional official source: IFAP publishes annual “Áreas e Animais Declarados” statistics by agricultural region, NUTS and municipality (concelho). These are declared areas/animals from applications, not a census of all farms or actual harvested output. They can support a separate declared-activity layer after extracting the municipality tables, preserving campaign year and declaration definitions. IFAP also publishes animal-statistics files for bovine residents and pig, sheep and goat declarations; geographic fields, definitions and year comparability must be validated before mapping: https://agricultura.gov.pt/portal/pt/estatisticas-candpag-pu-area-e-animais-declarados ; https://www.ifap.pt/portal/estatisticas-animais

## Data contract and monopoly rules

Each future observation must include `municipality_id` (official DICO/DTMN string), `category_id`, `value`, `reference_year`, `status` (`measured`, `estimated`, or `unavailable`), and `source`. Optional original source category and unit fields should be retained. Multiple categories may be present for one municipality; there must be at most one observation per municipality/category/year.

A category monopoly is calculated only over municipalities with valid measured or estimated observations for that category. Unavailable observations do not join the category's monopoly set. Missing data is never coerced to zero.

Only aggregate parish values when official identifiers, coverage, units, and aggregation rules are documented. Do not assign regional totals to municipalities.
