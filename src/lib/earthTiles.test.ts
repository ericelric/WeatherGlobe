import assert from "node:assert/strict";
import { test } from "node:test";
import { angleToTile, tileLight, tilesAround, visibleAngle } from "./earthTiles.ts";

const berlin = { lat: 52.5, lon: 13.4 };

test("measures the angle to the closest part of a tile", () => {
  assert.equal(angleToTile(berlin, { column: 4, row: 0 }), 0);
  assert.equal(angleToTile(berlin, { column: 4, row: 1 }), 7.5);
  const west = angleToTile(berlin, { column: 3, row: 0 });
  assert.ok(west > 8 && west < 8.3, `${west}`);
});

test("finds tiles across the date line", () => {
  const columns = tilesAround({ lat: 20, lon: 179 }, 5, 8).map((tile) => tile.column);
  assert.deepEqual(columns.sort(), [0, 7]);
});

test("lists the closest tiles first, up to the limit", () => {
  const tiles = tilesAround(berlin, 60, 3);
  assert.equal(tiles.length, 3);
  assert.deepEqual(tiles[0], { column: 4, row: 0 });
});

test("tiles far from the twilight zone need only one image", () => {
  const noonOverGreenwich = { lat: 0, lon: 0 };
  assert.deepEqual(tileLight(noonOverGreenwich, { column: 4, row: 1 }), { day: true, night: false });
  assert.deepEqual(tileLight(noonOverGreenwich, { column: 0, row: 1 }), { day: false, night: true });
  assert.deepEqual(tileLight(noonOverGreenwich, { column: 6, row: 1 }), { day: true, night: true });
});

test("the visible part ends at the horizon when zoomed out", () => {
  const halfFov = (17.5 * Math.PI) / 180;
  assert.ok(visibleAngle(1.6, halfFov, 1.6) < 30);
  assert.ok(Math.abs(visibleAngle(4, halfFov, 1.6) - 75.5) < 0.1);
});
