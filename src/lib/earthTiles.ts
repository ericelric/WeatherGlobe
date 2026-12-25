type LatLon = { lat: number; lon: number };

/** The detailed Earth images are cut into 8 × 4 tiles, counted from 180° W and the north pole. */
export const TILE_DEGREES = 45;
const COLUMNS = 360 / TILE_DEGREES;
const ROWS = 180 / TILE_DEGREES;

export type EarthTile = { column: number; row: number };

const RAD = Math.PI / 180;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function angleBetween(a: LatLon, b: LatLon) {
  const cosine =
    Math.sin(a.lat * RAD) * Math.sin(b.lat * RAD) +
    Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.cos((a.lon - b.lon) * RAD);
  return Math.acos(clamp(cosine, -1, 1)) / RAD;
}

/** Angle in degrees between a point and the closest part of a tile, 0 inside the tile. */
export function angleToTile(point: LatLon, { column, row }: EarthTile) {
  const west = column * TILE_DEGREES - 180;
  const north = 90 - row * TILE_DEGREES;
  const south = north - TILE_DEGREES;
  const eastOfWest = (((point.lon - west) % 360) + 360) % 360;
  if (eastOfWest <= TILE_DEGREES) return Math.max(0, point.lat - north, south - point.lat);

  return Math.min(
    ...[west, west + TILE_DEGREES].flatMap((lon) => {
      const closest =
        Math.atan2(Math.sin(point.lat * RAD), Math.cos(point.lat * RAD) * Math.cos((point.lon - lon) * RAD)) / RAD;
      return [north, south, clamp(closest, south, north)].map((lat) => angleBetween(point, { lat, lon }));
    }),
  );
}

/** Tiles within an angle around a point, closest first. */
export function tilesAround(point: LatLon, maxAngle: number, limit: number): EarthTile[] {
  return Array.from({ length: COLUMNS * ROWS }, (_, i) => ({ column: i % COLUMNS, row: Math.floor(i / COLUMNS) }))
    .map((tile) => ({ tile, angle: angleToTile(point, tile) }))
    .filter(({ angle }) => angle < maxAngle)
    .sort((a, b) => a.angle - b.angle)
    .slice(0, limit)
    .map(({ tile }) => tile);
}

/** Angles from the point below the sun at which the globe shows only the day or only the night image. */
const FULL_DAY_ANGLE = 77;
const FULL_NIGHT_ANGLE = 96;

/** Which of the two images a tile needs. */
export function tileLight(subsolar: LatLon, tile: EarthTile) {
  const antisolar = { lat: -subsolar.lat, lon: subsolar.lon + 180 };
  return {
    day: angleToTile(subsolar, tile) < FULL_NIGHT_ANGLE,
    night: 180 - angleToTile(antisolar, tile) > FULL_DAY_ANGLE,
  };
}

/** How far from the center of the view, in degrees on the globe, the corners of the screen reach. */
export function visibleAngle(distance: number, halfFov: number, aspect: number) {
  const corner = Math.atan(Math.tan(halfFov) * Math.hypot(1, aspect));
  const reach = distance * Math.sin(corner);
  return (reach >= 1 ? Math.acos(1 / distance) : Math.asin(reach) - corner) / RAD;
}
