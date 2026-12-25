import { useEffect, useState } from "react";
import { mapLayers, type WeatherManifest } from "./weatherLayers";

/** Where the scheduled job publishes its files. Locally, `npm run data` writes them to public/weather. */
const DATA_URL = (process.env.NEXT_PUBLIC_WEATHER_DATA_URL ?? "/weather").replace(/\/$/, "");
const REFRESH_MS = 30 * 60_000;
const TIMEOUT_MS = 10_000;

async function fetchManifest(signal: AbortSignal): Promise<WeatherManifest> {
  const response = await fetch(`${DATA_URL}/manifest.json`, {
    cache: "no-cache",
    signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
  });
  if (!response.ok) throw new Error(`Weather data failed with status ${response.status}`);
  const manifest: WeatherManifest = await response.json();
  return {
    ...manifest,
    steps: manifest.steps.map((step) => ({
      ...step,
      ...mapLayers((layer) => `${DATA_URL}/${step[layer]}`),
    })),
  };
}

export function useWeatherManifest() {
  const [manifest, setManifest] = useState<WeatherManifest | null>(null);
  const [failed, setFailed] = useState(false);
  const [request, setRequest] = useState({ forced: false });

  useEffect(() => {
    const controller = new AbortController();
    fetchManifest(controller.signal).then(
      (next) => {
        // Layers load their files again for every new manifest object, so unchanged data keeps the old one.
        setManifest((current) =>
          !request.forced && current?.updatedAt === next.updatedAt ? current : next,
        );
        setFailed(false);
      },
      () => {
        if (!controller.signal.aborted) setFailed(true);
      },
    );
    return () => controller.abort();
  }, [request]);

  useEffect(() => {
    const timer = setInterval(() => setRequest({ forced: false }), REFRESH_MS);
    return () => clearInterval(timer);
  }, []);

  return {
    manifest,
    /** A failed refresh doesn't matter while earlier data is still there. */
    failed: failed && !manifest,
    /** Also loads the layer files again. */
    reload: () => {
      setFailed(false);
      setRequest({ forced: true });
    },
  };
}
