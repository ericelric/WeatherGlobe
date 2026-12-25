import type { Language } from "./language.ts";

export type Place = {
  /** Missing for points picked on the globe, which are named by country afterwards. */
  name?: string;
  detail?: string;
  lat: number;
  lon: number;
};

type GeocodingResponse = {
  results?: {
    name: string;
    admin1?: string;
    country?: string;
    latitude: number;
    longitude: number;
  }[];
};

const TIMEOUT_MS = 10_000;

export async function searchPlaces(query: string, language: Language, signal: AbortSignal): Promise<Place[]> {
  const params = new URLSearchParams({ name: query, count: "6", language });
  const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params}`, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
  });
  if (!response.ok) throw new Error(`Place search failed with status ${response.status}`);

  const { results = [] }: GeocodingResponse = await response.json();
  return results.map(({ name, admin1, country, latitude, longitude }) => ({
    name,
    detail: [admin1 === name ? undefined : admin1, country].filter(Boolean).join(", "),
    lat: latitude,
    lon: longitude,
  }));
}

/** Two decimals is about 1 km: plenty for weather, and avoids sharing an exact position. */
const roundCoordinate = (value: number) => Math.round(value * 100) / 100;

export function pointPlace(lat: number, lon: number, name?: string): Place {
  return { lat: roundCoordinate(lat), lon: roundCoordinate(lon), name };
}
