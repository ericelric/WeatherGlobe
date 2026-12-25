import assert from "node:assert/strict";
import { test } from "node:test";
import { angleToTile, tileLight, tilesInView } from "./earthTiles.ts";

const berlin = { lat: 52.5, lon: 13.4 };

test("measures the angle to the closest part of a tile", () => {
  assert.equal(angleToTile(berlin, { column: 4, row: 0 }), 0);
  assert.equal(angleToTile(berlin, { column: 4, row: 1 }), 7.5);
  const west = angleToTile(berlin, { column: 3, row: 0 });
  assert.ok(west > 8 && west < 8.3, `${west}`);
});

test("finds the tiles on both sides of the date line", () => {
  const points = [
    { lat: 20, lon: 179 },
    { lat: 20, lon: -179 },
    { lat: 21, lon: 180 },
  ];
  assert.deepEqual(tilesInView(points, points[0], 8), [
    { column: 7, row: 1 },
    { column: 0, row: 1 },
  ]);
});

test("lists every tile once, the closest to the center first, up to the limit", () => {
  const points = [{ lat: -60, lon: 13 }, { lat: 10, lon: 13 }, berlin, { lat: 50, lon: 20 }];
  assert.deepEqual(tilesInView(points, berlin, 2), [
    { column: 4, row: 0 },
    { column: 4, row: 1 },
  ]);
});

test("the poles belong to the first and last row", () => {
  const poles = [{ lat: 90, lon: 0 }, { lat: -90, lon: 0 }];
  assert.deepEqual(tilesInView(poles, poles[0], 8).map(({ row }) => row), [0, 3]);
});

test("tiles far from the twilight zone need only one image", () => {
  const noonOverGreenwich = { lat: 0, lon: 0 };
  assert.deepEqual(tileLight(noonOverGreenwich, { column: 4, row: 1 }), { day: true, night: false });
  assert.deepEqual(tileLight(noonOverGreenwich, { column: 0, row: 1 }), { day: false, night: true });
  assert.deepEqual(tileLight(noonOverGreenwich, { column: 6, row: 1 }), { day: true, night: true });
});
