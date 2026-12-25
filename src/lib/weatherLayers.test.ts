import assert from "node:assert/strict";
import { test } from "node:test";
import { blendSteps, mapLayers, type WeatherManifest } from "./weatherLayers.ts";

const manifest: WeatherManifest = {
  modelRun: "2026-12-24T06:00:00.000Z",
  updatedAt: "2026-12-24T10:20:00.000Z",
  steps: [9, 12, 15].map((hour) => ({
    time: new Date(Date.UTC(2026, 11, 24, hour)).toISOString(),
    ...mapLayers(() => `${hour}.png`),
  })),
};
const at = (hour: number, minute = 0) => {
  const { from, to, mix, outdated } = blendSteps(manifest, Date.UTC(2026, 11, 24, hour, minute));
  return [from.clouds, to.clouds, mix, outdated];
};

test("blends between the steps around the current time", () => {
  assert.deepEqual(at(9), ["9.png", "12.png", 0, false]);
  assert.deepEqual(at(13, 30), ["12.png", "15.png", 0.5, false]);
});

test("holds the nearest step outside the covered time", () => {
  assert.deepEqual(at(8), ["9.png", "9.png", 0, false]);
  assert.deepEqual(at(15), ["15.png", "15.png", 0, false]);
  assert.deepEqual(at(16), ["15.png", "15.png", 0, true]);
});
