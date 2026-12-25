import assert from "node:assert/strict";
import { test } from "node:test";
import { subsolarPoint } from "./sun.ts";

const near = (actual: number, expected: number, tolerance: number) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not within ${tolerance} of ${expected}`);

test("sun is over the tropics at the solstices", () => {
  near(subsolarPoint(new Date("2026-06-21T12:00Z")).lat, 23.44, 0.02);
  near(subsolarPoint(new Date("2026-12-21T12:00Z")).lat, -23.44, 0.02);
});

test("sun crosses the equator at the March equinox", () => {
  near(subsolarPoint(new Date("2026-03-20T14:46Z")).lat, 0, 0.02);
});

test("longitude follows the equation of time", () => {
  // Early November the sun runs about 16.4 minutes ahead of the clock, mid February 14.2 behind.
  near(subsolarPoint(new Date("2026-11-03T12:00Z")).lon, -4.11, 0.1);
  near(subsolarPoint(new Date("2026-02-11T12:00Z")).lon, 3.55, 0.1);
});

test("sun moves west and wraps at the date line", () => {
  near(subsolarPoint(new Date("2026-04-15T18:00Z")).lon, -90, 0.3);
  near(Math.abs(subsolarPoint(new Date("2026-04-15T00:00Z")).lon), 180, 0.3);
});
