import { encodeTemperature, precipitationPosition } from "../../src/lib/colorScales.ts";
import type { Grid } from "./grib.ts";

const KELVIN = 273.15;
const SECONDS_PER_HOUR = 3600;

/** Visits every `step`th grid point, starting at 180° W like the Earth textures. */
function forEachPixel({ width, height }: Grid, step: number, visit: (source: number) => void) {
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) visit(y * width + ((x + width / 2) % width));
  }
}

/** Every second point is enough, because air temperature changes gradually. */
const TEMPERATURE_STEP = 2;

export function temperatureImage(kelvin: Grid) {
  const width = kelvin.width / TEMPERATURE_STEP;
  const height = (kelvin.height - 1) / TEMPERATURE_STEP + 1;
  const pixels = new Uint8Array(width * height);
  let i = 0;
  forEachPixel(kelvin, TEMPERATURE_STEP, (source) => {
    pixels[i++] = encodeTemperature(kelvin.values[source] - KELVIN);
  });
  return { pixels, width, height };
}

/** Rain goes into the red channel and snow into the green one, so both blend smoothly. */
export function precipitationImage(rate: Grid, snow: Grid) {
  const { width, height } = rate;
  if (snow.width !== width || snow.height !== height) throw new Error("Rain and snow have different grid sizes");
  const pixels = new Uint8Array(width * height * 3);
  let i = 0;
  forEachPixel(rate, 1, (source) => {
    // The model gives kg/m² per second, which equals mm of water per second.
    const level = Math.round(precipitationPosition(rate.values[source] * SECONDS_PER_HOUR) * 255);
    pixels[i + (snow.values[source] > 0.5 ? 1 : 0)] = level;
    i += 3;
  });
  return { pixels, width, height };
}
