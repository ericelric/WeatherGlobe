import { useEffect, useState } from "react";
import type { Place } from "./places";
import { fetchForecast, type Forecast } from "./weather";

const REFRESH_MS = 15 * 60_000;

type Result = { place: Place; forecast: Forecast | null };

export function useForecast(place: Place) {
  const [result, setResult] = useState<Result | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchForecast(place, controller.signal).then(
      (forecast) => setResult({ place, forecast }),
      () => {
        if (controller.signal.aborted) return;
        // A failed refresh keeps the forecast that is already showing.
        setResult((previous) =>
          previous?.place === place && previous.forecast ? previous : { place, forecast: null },
        );
      },
    );
    return () => controller.abort();
  }, [place, attempt]);

  useEffect(() => {
    const timer = setInterval(() => setAttempt((count) => count + 1), REFRESH_MS);
    return () => clearInterval(timer);
  }, [place]);

  const current = result?.place === place ? result : null;
  return {
    forecast: current?.forecast ?? null,
    failed: current !== null && current.forecast === null,
    retry: () => {
      setResult(null);
      setAttempt((count) => count + 1);
    },
  };
}
