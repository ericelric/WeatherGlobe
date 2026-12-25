import type { Grid } from "./grib.ts";

/** How strongly full cover at each height hides the ground. High clouds are mostly thin ice. */
const LOW_OPACITY = 0.92;
const MIDDLE_OPACITY = 0.8;
const HIGH_OPACITY = 0.4;

/** Steps of 1/64 can't be told apart on screen and make the files much smaller. */
const LEVELS = 64;

/**
 * Turns cloud cover in percent into one opacity image (0 clear, 255 opaque).
 * Columns are moved half a turn so the image starts at 180° W like the Earth textures.
 */
export function cloudOpacity(low: Grid, middle: Grid, high: Grid) {
  const { width, height } = low;
  for (const { width: w, height: h } of [middle, high]) {
    if (w !== width || h !== height) throw new Error("Cloud layers have different grid sizes");
  }

  const pixels = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const source = y * width + ((x + width / 2) % width);
      const clear =
        (1 - (LOW_OPACITY * low.values[source]) / 100) *
        (1 - (MIDDLE_OPACITY * middle.values[source]) / 100) *
        (1 - (HIGH_OPACITY * high.values[source]) / 100);
      pixels[y * width + x] = (Math.round((1 - clear) * LEVELS) * 255) / LEVELS;
    }
  }
  return { pixels, width, height };
}
