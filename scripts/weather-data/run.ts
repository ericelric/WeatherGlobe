/**
 * Downloads the current NOAA GFS forecast and writes the layer files the globe loads.
 * Usage: node scripts/weather-data/run.ts [output folder, default public/weather]
 */
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  LAYER_KEYS,
  type LayerKey,
  mapLayers,
  type WeatherManifest,
} from "../../src/lib/weatherLayers.ts";
import { cloudOpacity } from "./clouds.ts";
import { fetchFields, findLatestRun } from "./noaa.ts";
import { encodePng } from "./png.ts";
import { precipitationImage, temperatureImage } from "./surface.ts";
import { windFile } from "./wind.ts";

/** Covers the wait for the next run, plus two missed runs. */
const FORECAST_HOURS = [3, 6, 9, 12, 15, 18, 21, 24];
const CLOUD_FIELDS = ["LCDC:low cloud layer", "MCDC:middle cloud layer", "HCDC:high cloud layer"];
const WIND_FIELDS = ["UGRD:10 m above ground", "VGRD:10 m above ground"];
const SURFACE_FIELDS = ["TMP:2 m above ground", "PRATE:surface", "CSNOW:surface"];

const kilobytes = (data: Buffer) => `${Math.round(data.length / 1024)} KB`;

const output = process.argv[2] ?? "public/weather";
const run = await findLatestRun(new Date(), Math.max(...FORECAST_HOURS));
console.log(`NOAA GFS run ${run.toISOString()}`);
await mkdir(output, { recursive: true });

const steps: WeatherManifest["steps"] = [];
// One step after the other: downloading everything at once makes single files time out.
for (const hour of FORECAST_HOURS) {
  const [low, middle, high, east, north, temperature, rate, snow] = await fetchFields(run, hour, [
    ...CLOUD_FIELDS,
    ...WIND_FIELDS,
    ...SURFACE_FIELDS,
  ]);
  const time = new Date(run.getTime() + hour * 3_600_000).toISOString();
  const files: Record<LayerKey, Buffer> = {
    clouds: encodePng(cloudOpacity(low, middle, high)),
    wind: windFile(east, north),
    temperature: encodePng(temperatureImage(temperature)),
    precipitation: encodePng(precipitationImage(rate, snow)),
  };

  // Named by the time shown, so pages holding an older manifest still find their files.
  const suffix = time.slice(0, 13);
  const fileName = (layer: LayerKey) => `${layer}-${suffix}.${layer === "wind" ? "bin" : "png"}`;
  const names = mapLayers(fileName);
  await Promise.all(LAYER_KEYS.map((layer) => writeFile(join(output, names[layer]), files[layer])));
  console.log(
    `${suffix}: ${LAYER_KEYS.map((layer) => `${layer} ${kilobytes(files[layer])}`).join(", ")}`,
  );
  steps.push({ time, ...names });
}

const manifest: WeatherManifest = {
  modelRun: run.toISOString(),
  updatedAt: new Date().toISOString(),
  steps,
};
await writeFile(join(output, "manifest.json"), JSON.stringify(manifest, null, 2));

const current = new Set(steps.flatMap((step) => LAYER_KEYS.map((layer) => step[layer])));
for (const file of await readdir(output)) {
  const isLayerFile = LAYER_KEYS.some((layer) => file.startsWith(`${layer}-`));
  if (isLayerFile && !current.has(file)) await rm(join(output, file));
}
