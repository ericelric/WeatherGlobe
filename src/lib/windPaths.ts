import type { WindGrid } from "./windGrid.ts";

export const PATH_POINTS = 64;

/** How far, in radians on the globe, a 10 m/s wind carries a particle along its whole path. */
const PATH_LENGTH = 0.35;
const STEP_PER_SPEED = PATH_LENGTH / 10 / (PATH_POINTS - 1);
const RAD = Math.PI / 180;

/** Small seeded generator: paths keep their starting points when the wind data is refreshed. */
function createRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 2 ** 32;
  };
}

type Wind = { east: number; north: number };

/** Interpolates between the four grid points around a position. */
export function sampleWind(grid: WindGrid, lat: number, lon: number, out: Wind) {
  const { width, height, east, north } = grid;
  const column = ((((lon / 360) * width) % width) + width) % width;
  const row = Math.max(0, Math.min(height - 1, ((90 - lat) / 180) * (height - 1)));
  const x0 = Math.floor(column) % width;
  const x1 = (x0 + 1) % width;
  const y0 = Math.min(Math.floor(row), height - 2);
  const fx = column - Math.floor(column);
  const fy = row - y0;

  const a = y0 * width + x0;
  const b = y0 * width + x1;
  const c = a + width;
  const d = b + width;
  const mix = (values: Float32Array) =>
    (values[a] * (1 - fx) + values[b] * fx) * (1 - fy) + (values[c] * (1 - fx) + values[d] * fx) * fy;
  out.east = mix(east);
  out.north = mix(north);
}

/**
 * Follows the wind from random starting points spread evenly over the globe.
 * Returns x, y, z on the unit sphere and the wind speed in m/s for every point of every path.
 */
export function traceWindPaths(grid: WindGrid, count: number, seed = 1) {
  const random = createRandom(seed);
  const points = new Float32Array(count * PATH_POINTS * 4);
  const wind: Wind = { east: 0, north: 0 };
  const velocity = [0, 0, 0];

  const readVelocity = (x: number, y: number, z: number) => {
    sampleWind(grid, Math.asin(Math.max(-1, Math.min(1, y))) / RAD, Math.atan2(-z, x) / RAD, wind);
    // East and north are undefined exactly at the poles.
    const c = Math.max(Math.hypot(x, z), 1e-4);
    velocity[0] = (wind.east * z - wind.north * y * x) / c;
    velocity[1] = wind.north * c;
    velocity[2] = (-wind.east * x - wind.north * y * z) / c;
  };

  for (let path = 0; path < count; path++) {
    let y = random() * 2 - 1;
    const longitude = random() * 2 * Math.PI;
    const ring = Math.sqrt(1 - y * y);
    let x = ring * Math.cos(longitude);
    let z = ring * Math.sin(longitude);

    for (let point = 0; point < PATH_POINTS; point++) {
      readVelocity(x, y, z);
      const offset = (path * PATH_POINTS + point) * 4;
      points[offset] = x;
      points[offset + 1] = y;
      points[offset + 2] = z;
      points[offset + 3] = Math.hypot(wind.east, wind.north);

      // The direction halfway through the step keeps circular winds circular.
      const half = STEP_PER_SPEED / 2;
      readVelocity(x + velocity[0] * half, y + velocity[1] * half, z + velocity[2] * half);
      x += velocity[0] * STEP_PER_SPEED;
      y += velocity[1] * STEP_PER_SPEED;
      z += velocity[2] * STEP_PER_SPEED;
      const length = Math.hypot(x, y, z);
      x /= length;
      y /= length;
      z /= length;
    }
  }
  return points;
}
