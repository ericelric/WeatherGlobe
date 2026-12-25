import assert from "node:assert/strict";
import { test } from "node:test";
import { encodeTemperature, precipitationPosition, rampPixels } from "./colorScales.ts";

test("temperatures fit into half-degree steps", () => {
  assert.equal(encodeTemperature(-70), 0);
  assert.equal(encodeTemperature(0), 140);
  assert.equal(encodeTemperature(21.3), 183);
  assert.equal(encodeTemperature(-95), 0);
  assert.equal(encodeTemperature(80), 255);
});

test("precipitation rates are spread by their logarithm", () => {
  assert.equal(precipitationPosition(0), 0);
  assert.equal(precipitationPosition(0.1), 0);
  assert.equal(precipitationPosition(50), 1);
  assert.equal(precipitationPosition(200), 1);
  const [one, ten] = [precipitationPosition(1), precipitationPosition(10)];
  assert.ok(Math.abs(ten - one - one) < 1e-9);
});

test("color ramps pass through their stops", () => {
  const pixels = rampPixels([[0, "#000000"], [0.5, "#ff0000"], [1, "#ffffff"]], 5);
  const colors = Array.from({ length: 5 }, (_, i) => [...pixels.subarray(i * 4, i * 4 + 4)]);
  assert.deepEqual(colors, [
    [0, 0, 0, 255],
    [128, 0, 0, 255],
    [255, 0, 0, 255],
    [255, 128, 128, 255],
    [255, 255, 255, 255],
  ]);
});
