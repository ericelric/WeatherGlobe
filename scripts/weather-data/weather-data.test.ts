import assert from "node:assert/strict";
import { test } from "node:test";
import { inflateSync } from "node:zlib";
import { cloudOpacity } from "./clouds.ts";
import { decodeGrib, type Grid } from "./grib.ts";
import { findRange } from "./noaa.ts";
import { encodePng } from "./png.ts";
import { precipitationImage, temperatureImage } from "./surface.ts";

/** An 8 × 5 test grid written by ECMWF's ecCodes library, once per differencing order. */
const MESSAGES = [
  "R1JJQv//AAIAAAAAAAABIgAAABUBAGIAAAQAAQfXAxcMAAAAAgAAAEgDAAAAACgAAAAABv///////////////////wAAAAgAAAAFAAAAAP////8FXUqAAAAAADCFXUqAEsaEwAKupUACrqVAAAAAACIEAAAAAAAAAP+AAAAAAQAAAAAB//////////////8AAAAxBQAAACgAA0DzMzOACQAACwABAGJY0ZoAAAAAAAAAAg8AAAAADgEAAAAOBAECAAAABgb/AAAAWAdUzb+a00AAwHIB4zbDMpmgxmAAC4A6zapnZmZQA1NFhm0M4ubQmZBouACOYHADE1AM9LP8ANgBBMzLOAABE0rAKZpqNM01PZm4CtM2udGmp5nGNDc3Nzc=",
  "R1JJQv//AAIAAAAAAAABIwAAABUBAGIAAAQAAQfXAxcMAAAAAgAAAEgDAAAAACgAAAAABv///////////////////wAAAAgAAAAFAAAAAP////8FXUqAAAAAADCFXUqAEsaEwAKupUACrqVAAAAAACIEAAAAAAAAAP+AAAAAAQAAAAAB//////////////8AAAAxBQAAACgAA0DzMzOACQAAAAABAGJY0ZoAAAAAAAAAAQ8AAAAAKAEAAAAoAAIDAAAABgb/AAAAWQcAVM0AlJqALsxdmLswcygAAWyqJmLmUpmSZMzI+ZmgBLltsyAzOZhMzlJglMJACAzVmWwAQWU9mA/8AzFWVuzUTKuARcxWZF5gszpP5uzv5huypc03Nzc3",
];
const EXPECTED = [50.0, 81.9, 97.6, 89.9, 64.5, 36.0, 19.0, 19.9, 34.0, 50.3, 58.8, 56.9, 50.5, 48.1, 54.5, 66.3, 73.9, 68.4, 48.8, 23.8, 7.6, 11.2, 35.4, 68.9, 94.4, 98.5, 79.4, 47.6, 20.1, 9.8, 19.6, 40.9, 60.4, 68.3, 64.0, 54.8, 49.9, 53.4, 61.2, 64.5];

test("GRIB2 messages decode to the values the reference library wrote", () => {
  for (const message of MESSAGES) {
    const { width, height, values } = decodeGrib(Buffer.from(message, "base64"));
    assert.deepEqual([width, height], [8, 5]);
    values.forEach((value, i) => assert.ok(Math.abs(value - EXPECTED[i]) < 0.06, `point ${i}: ${value}`));
  }
});

test("damaged GRIB2 messages are rejected", () => {
  const message = Buffer.from(MESSAGES[0], "base64");
  assert.throws(() => decodeGrib(message.subarray(0, 100)));
  assert.throws(() => decodeGrib(Buffer.from("<html>not found</html>")));
});

const grid = (values: number[]): Grid => ({ width: 4, height: 1, values: Float32Array.from(values) });

test("cloud opacity weighs the layers and starts at 180° W", () => {
  const clear = grid([0, 0, 0, 0]);
  const { pixels } = cloudOpacity(grid([100, 0, 0, 0]), clear, grid([0, 100, 0, 0]));
  assert.equal(pixels[0], 0);
  assert.equal(pixels[1], 0);
  assert.ok(pixels[2] > 220, "low cloud is nearly opaque");
  assert.ok(pixels[3] > 80 && pixels[3] < 120, "high cloud is thin");
});

test("byte ranges come from the NOAA index", () => {
  const index = "1:0:d=2026:LCDC:low cloud layer:3 hour fcst:\n2:500:d=2026:LCDC:low cloud layer:0-3 hour ave fcst:";
  assert.deepEqual(findRange(index, "LCDC:low cloud layer:3 hour fcst"), { start: 0, end: 499 });
  assert.deepEqual(findRange(index, "LCDC:low cloud layer:0-3 hour ave fcst"), { start: 500, end: undefined });
  assert.throws(() => findRange(index, "TMP:surface"));
});

test("PNG rows are stored as differences from the row above", () => {
  const png = encodePng({ pixels: Uint8Array.from([10, 20, 15, 5]), width: 2, height: 2 });
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [2, 2]);
  const length = png.readUInt32BE(33);
  assert.deepEqual([...inflateSync(png.subarray(41, 41 + length))], [2, 10, 20, 2, 5, 241]);
});

test("temperature keeps every second point and starts at 180° W", () => {
  const values = Float32Array.from({ length: 12 }, (_, i) => 273.15 + i);
  const { pixels, width, height } = temperatureImage({ width: 4, height: 3, values });
  assert.deepEqual([width, height], [2, 2]);
  assert.deepEqual([...pixels], [2, 0, 10, 8].map((celsius) => 140 + celsius * 2));
});

test("rain and snow go into separate channels", () => {
  const heavy = 50 / 3600;
  const { pixels } = precipitationImage(grid([heavy, heavy, 0, 0]), grid([0, 1, 1, 0]));
  assert.deepEqual([...pixels], [0, 0, 0, 0, 0, 0, 255, 0, 0, 0, 255, 0]);
});
