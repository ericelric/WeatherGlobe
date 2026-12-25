import assert from "node:assert/strict";
import { test } from "node:test";
import { vec3ToLatLon } from "./geo.ts";
import { blendWind, decodeWind, encodeWind, WIND_HEIGHT, WIND_WIDTH, type WindGrid } from "./windGrid.ts";
import { PATH_POINTS, sampleWind, traceWindPaths } from "./windPaths.ts";

const createGrid = (wind: (lat: number, lon: number) => [east: number, north: number]): WindGrid => {
  const size = WIND_WIDTH * WIND_HEIGHT;
  const grid = {
    width: WIND_WIDTH,
    height: WIND_HEIGHT,
    east: new Float32Array(size),
    north: new Float32Array(size),
  };
  for (let i = 0; i < size; i++) {
    [grid.east[i], grid.north[i]] = wind(90 - Math.floor(i / WIND_WIDTH), i % WIND_WIDTH);
  }
  return grid;
};

const pointAt = (points: Float32Array, path: number, point: number) => {
  const offset = (path * PATH_POINTS + point) * 4;
  return vec3ToLatLon([points[offset], points[offset + 1], points[offset + 2]]);
};
const turn = (from: number, to: number) => ((to - from + 540) % 360) - 180;

test("wind survives encoding, including sharp changes and storms", () => {
  const grid = createGrid((lat, lon) => (lon % 2 ? [60, -60] : [-60, lat / 10]));
  const decoded = decodeWind(encodeWind(grid).buffer);
  grid.east.forEach((value, i) => assert.ok(Math.abs(decoded.east[i] - value) < 0.6));
  grid.north.forEach((value, i) => assert.ok(Math.abs(decoded.north[i] - value) < 0.6));
  assert.throws(() => decodeWind(new ArrayBuffer(10)));
});

test("sampling interpolates and wraps around 0° longitude", () => {
  const grid = createGrid((lat, lon) => [lon === 0 ? 10 : 0, lat]);
  const out = { east: 0, north: 0 };
  sampleWind(grid, 20.5, -0.5, out);
  assert.ok(Math.abs(out.east - 5) < 1e-4);
  assert.ok(Math.abs(out.north - 20.5) < 1e-4);
  sampleWind(grid, -90, 359.9, out);
  assert.ok(Number.isFinite(out.east));
});

test("an eastward wind moves particles east, a northward wind north", () => {
  const east = traceWindPaths(createGrid(() => [10, 0]), 200);
  const north = traceWindPaths(createGrid((lat) => [0, Math.abs(lat) < 60 ? 10 : 0]), 200);
  for (let path = 0; path < 200; path++) {
    const start = pointAt(east, path, 0);
    if (Math.abs(start.lat) < 60) {
      const end = pointAt(east, path, PATH_POINTS - 1);
      assert.ok(turn(start.lon, end.lon) > 15);
      assert.ok(Math.abs(end.lat - start.lat) < 0.1);
    }
    const from = pointAt(north, path, 0);
    if (Math.abs(from.lat) < 30) {
      const to = pointAt(north, path, PATH_POINTS - 1);
      assert.ok(to.lat - from.lat > 19 && Math.abs(turn(from.lon, to.lon)) < 0.1);
    }
  }
});

test("paths are repeatable, stay on the globe and carry the wind speed", () => {
  const grid = createGrid((lat, lon) => [20 * Math.sin(lon / 20), 15 * Math.cos(lat / 9)]);
  const points = traceWindPaths(grid, 500);
  assert.deepEqual(points, traceWindPaths(grid, 500));
  for (let i = 0; i < points.length; i += 4) {
    assert.ok(Math.abs(Math.hypot(points[i], points[i + 1], points[i + 2]) - 1) < 1e-5);
    assert.ok(points[i + 3] >= 0 && points[i + 3] < 26);
  }
});

test("blending moves between two moments", () => {
  const blended = blendWind(createGrid(() => [0, 4]), createGrid(() => [10, 8]), 0.25);
  assert.equal(blended.east[100], 2.5);
  assert.equal(blended.north[100], 5);
});
