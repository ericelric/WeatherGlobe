import assert from "node:assert/strict";
import { test } from "node:test";
import { Vector3 } from "three";
import { isDoubleTap, slideZoom, tapZoom } from "./tapZoom.ts";

const first = { x: 100, y: 100, time: 0 };
const center = new Vector3(0, 0, 1);

test("two taps belong together when they are quick and close", () => {
  assert.equal(isDoubleTap(first, { x: 110, y: 105, time: 200 }), true);
  assert.equal(isDoubleTap(first, { x: 110, y: 105, time: 400 }), false);
  assert.equal(isDoubleTap(first, { x: 200, y: 100, time: 200 }), false);
});

test("sliding down zooms in, up zooms out, and never reaches the ground", () => {
  assert.equal(slideZoom(4, 0), 5);
  assert.ok(slideZoom(4, 100) < 5);
  assert.ok(slideZoom(4, -100) > 5);
  assert.ok(slideZoom(4, 1000) > 1);
});

test("a double tap halves the height above the ground", () => {
  const { distance, center: after } = tapZoom(center, 5, null, 1.6);
  assert.equal(distance, 3);
  assert.ok(after.distanceTo(center) < 1e-9);
});

test("a double tap moves towards the tapped point without passing it", () => {
  const point = new Vector3(0.3, 0, 1).normalize();
  const { center: after } = tapZoom(center, 5, point, 1.6);
  assert.ok(after.x > 0 && after.x < point.x);
  assert.ok(Math.abs(after.length() - 1) < 1e-9);
});

test("at the closest zoom a double tap changes nothing", () => {
  const { distance, center: after } = tapZoom(center, 1.6, new Vector3(1, 0, 0), 1.6);
  assert.equal(distance, 1.6);
  assert.ok(after.distanceTo(center) < 1e-9);
});
