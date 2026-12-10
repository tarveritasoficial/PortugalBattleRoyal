# Livestock and agricultural data — provenance and limitations

## Current validated coverage

The first implementation pass establishes strict local dataset schemas and category identifiers. It deliberately contains no municipality observations yet. Empty municipality arrays mean NOT YET VALIDATED, not zero production or zero animals.

## Livestock

Preferred reference: INE Agricultural Census 2019 (Recenseamento Agrícola 2019).

The INE historical livestock indicator surfaced through dados.gov.pt (indicator 0010419) is described at agricultural-region/island resolution; a related series is available at NUTS-2013 resolution. Neither is sufficient to create municipality values. Parish-level census tables and official parish-to-municipality identifiers must be verified before aggregation.

Sources: https://www.ine.pt/ ; https://ra2019.ine.pt/ ; https://dados.gov.pt/pt/datasets/efetivo-animal-n-o-das-exploracoes-agricolas/

## Agriculture

Preferred source: PORDATA municipal indicator 972 (production of main agricultural crops), backed by INE. Its interface exposes municipality maps and selectable years. A complete municipality-by-category extract must be obtained and validated before any map or monopoly membership is populated.

Sources: https://www.pordata.pt/municipios/producao%2Bdas%2Bprincipais%2Bculturas%2Bagricolas-972 ; https://www.pordata.pt/municipios/produtividade%2Bdas%2Bprincipais%2Bculturas%2Bagricolas-973 ; https://www.pordata.pt/en/municipalities/value%2Bof%2Bthe%2Bagricultural%2Bproduction%2Btotal%2Band%2Bby%2Btype-956 ; https://www.ine.pt/

## Data contract

Each future municipality observation must include municipality_id (existing DICO/DTMN string), category_id, value, unit, reference_year, status (measured, estimated, or unavailable), source, and confidence. Optional fields must remain null when absent. Never coerce null to zero.

Only aggregate parish values when official identifiers, coverage, units, and aggregation rules are documented. Do not assign regional totals to municipalities.
