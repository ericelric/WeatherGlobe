import { gzipSync } from "node:zlib";
import { encodeWind, WIND_HEIGHT, WIND_WIDTH } from "../../src/lib/windGrid.ts";
import type { Grid } from "./grib.ts";

/** Keeps every fourth point of the 0.25° grid. */
function thin({ width, height, values }: Grid) {
  const step = width / WIND_WIDTH;
  if ((height - 1) / step + 1 !== WIND_HEIGHT) throw new Error("Unexpected wind grid size");
  return Float32Array.from({ length: WIND_WIDTH * WIND_HEIGHT }, (_, i) => {
    const row = Math.floor(i / WIND_WIDTH) * step;
    return values[row * width + (i % WIND_WIDTH) * step];
  });
}

export function windFile(east: Grid, north: Grid) {
  const bytes = encodeWind({
    width: WIND_WIDTH,
    height: WIND_HEIGHT,
    east: thin(east),
    north: thin(north),
  });
  return gzipSync(bytes, { level: 9 });
}
