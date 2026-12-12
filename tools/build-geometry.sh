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
# NUTS II outlines are the NUTS III ones merged by data/nuts2.json (NUTS 2013, matching NUTIII_DSG).
NUTS2=$(node -e 'const m=require("./data/nuts2.json");console.log(JSON.stringify(Object.fromEntries(Object.entries(m).flatMap(([k,v])=>v.map(n=>[n,k])))))')
$MAPSHAPER data/portugal-nuts3.geojson \
  -each "NUTII_DSG=($NUTS2)[NUTIII_DSG]" \
  -dissolve NUTII_DSG \
  -o precision=0.00001 format=geojson geojson-type=FeatureCollection data/portugal-nuts2.geojson force
