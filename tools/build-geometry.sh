#!/usr/bin/env bash
# Regenerates the game's map files from the full local CAOP-derived GeoJSON.
# Borders are simplified once per shared edge, so neighbours never drift apart.
set -euo pipefail
cd "$(dirname "$0")/.."
MAPSHAPER="npx --yes mapshaper@0.6"
$MAPSHAPER data/portugal-municipalities.geojson \
  -simplify interval=80 keep-shapes -clean \
  -o precision=0.00001 format=geojson data/portugal-municipalities-render.geojson force
$MAPSHAPER data/portugal-municipalities-render.geojson \
  -dissolve NUTIII_DSG \
  -o precision=0.00001 format=geojson geojson-type=FeatureCollection data/portugal-nuts3.geojson force
