import assert from "node:assert/strict";
import { test } from "node:test";
import { latLonToVec3, unwrapRing } from "./geo.ts";

test("coordinates match the sphere's texture layout", () => {
  const expectVec = (actual: number[], expected: number[]) =>
    actual.forEach((value, i) => assert.ok(Math.abs(value - expected[i]) < 1e-9));
  expectVec(latLonToVec3(0, 0), [1, 0, 0]);
  expectVec(latLonToVec3(0, 90), [0, 0, -1]);
  expectVec(latLonToVec3(90, 0), [0, 1, 0]);
});

test("outlines stay continuous across the date line", () => {
  const ring = [[170, 60], [-170, 60], [-170, 70], [170, 70], [170, 60]];
  assert.deepEqual(unwrapRing(ring), [[170, 60], [190, 60], [190, 70], [170, 70], [170, 60]]);
});

test("an outline around the globe closes at the south pole", () => {
  const ring = [[-170, -70], [-60, -75], [60, -70], [170, -72], [-170, -70]];
  assert.deepEqual(unwrapRing(ring).slice(-3), [[190, -70], [190, -90], [-170, -90]]);
});
