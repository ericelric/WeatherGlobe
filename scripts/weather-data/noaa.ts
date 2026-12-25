import { decodeGrib } from "./grib.ts";

const BUCKET = "https://noaa-gfs-bdp-pds.s3.amazonaws.com";
const HOUR_MS = 3_600_000;
const RUN_INTERVAL_HOURS = 6;
const RUNS_TO_TRY = 5;
const ATTEMPTS = 3;

/** Reads the whole answer before returning, so a download that stalls halfway is retried too. */
async function request(url: string, init: RequestInit = {}) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, { ...init, signal: AbortSignal.timeout(30_000) });
      if (response.status >= 500) throw new Error(`Status ${response.status}`);
      return { status: response.status, ok: response.ok, body: await response.arrayBuffer() };
    } catch (error) {
      if (attempt === ATTEMPTS) throw new Error(`Request failed: ${url}`, { cause: error });
      await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
    }
  }
}

function fileUrl(run: Date, forecastHour: number) {
  const date = run.toISOString().slice(0, 10).replaceAll("-", "");
  const hour = run.toISOString().slice(11, 13);
  const step = String(forecastHour).padStart(3, "0");
  return `${BUCKET}/gfs.${date}/${hour}/atmos/gfs.t${hour}z.pgrb2.0p25.f${step}`;
}

/** The newest model run that is already uploaded up to the given forecast hour. */
export async function findLatestRun(now: Date, lastForecastHour: number) {
  const interval = RUN_INTERVAL_HOURS * HOUR_MS;
  const newest = Math.floor(now.getTime() / interval) * interval;
  for (let i = 0; i < RUNS_TO_TRY; i++) {
    const run = new Date(newest - i * interval);
    const response = await request(`${fileUrl(run, lastForecastHour)}.idx`, { method: "HEAD" });
    if (response.ok) return run;
  }
  throw new Error("No recent NOAA model run is available");
}

/** Byte range of one field, from the index that NOAA publishes next to each file. */
export function findRange(index: string, field: string) {
  const lines = index.trim().split("\n");
  const position = lines.findIndex((line) => line.includes(`:${field}:`));
  if (position === -1) throw new Error(`NOAA file has no field "${field}"`);
  const start = Number(lines[position].split(":")[1]);
  const next = lines[position + 1]?.split(":")[1];
  return { start, end: next ? Number(next) - 1 : undefined };
}

/** Downloads only the requested fields instead of the full file of about 500 MB. */
export async function fetchFields(run: Date, forecastHour: number, fields: string[]) {
  const url = fileUrl(run, forecastHour);
  const indexResponse = await request(`${url}.idx`);
  if (!indexResponse.ok) throw new Error(`NOAA index is missing: ${url}.idx`);
  const index = new TextDecoder().decode(indexResponse.body);

  return Promise.all(
    fields.map(async (field) => {
      const { start, end } = findRange(index, `${field}:${forecastHour} hour fcst`);
      const response = await request(url, { headers: { Range: `bytes=${start}-${end ?? ""}` } });
      if (response.status !== 206) throw new Error(`NOAA didn't return the requested part of ${url}`);
      return decodeGrib(new Uint8Array(response.body));
    }),
  );
}
