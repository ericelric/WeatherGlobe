#!/usr/bin/env bash
# Downloads the detailed Earth images shown when zoomed in: 8 × 4 tiles of 45° each, by day and night.
# Only needed to recreate public/textures/tiles. Requires curl and cwebp.
set -euo pipefail
cd "$(dirname "$0")/.."
export output=public/textures/tiles
mkdir -p "$output"

fetch_tile() {
  local name=$1 layer=$2 format=$3 column=$4 row=$5
  local west=$((column * 45 - 180)) north=$((90 - row * 45))
  local source
  source=$(mktemp)
  curl --silent --show-error --fail --retry 4 --max-time 90 --output "$source" \
    "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&SRS=EPSG:4326&STYLES=&LAYERS=$layer&FORMAT=$format&WIDTH=2048&HEIGHT=2048&BBOX=$west,$((north - 45)),$((west + 45)),$north"
  cwebp -quiet -q 80 "$source" -o "$output/$name-$column-$row.webp"
  rm "$source"
}
export -f fetch_tile

for row in 0 1 2 3; do
  for column in 0 1 2 3 4 5 6 7; do
    echo "day BlueMarble_ShadedRelief_Bathymetry image/jpeg $column $row"
    echo "night VIIRS_Black_Marble image/png $column $row"
  done
done | xargs -P 6 -L 1 bash -c 'fetch_tile "$@"' _
