import cityLines from "./cities.json";
import { countryAt } from "./country";
import type { Language } from "./language";
import { nearestCity, parseCity } from "./nearestCity";
import type { Texts } from "./texts";

export type PointName = { name: string; detail?: string };

const cities = cityLines.map(parseCity);

/** Shorter at sea, so only clicks that just miss the coast get the name of a city. */
const MAX_KM = { land: 50, water: 20 };

/** The short names suit most countries ("Hong Kong" and not "Hong Kong SAR China"), but not "UK" and "US". */
const WITH_LONG_NAME = new Set(["GB", "US"]);

function countryName(code: string, language: Language) {
  const style = WITH_LONG_NAME.has(code) ? "long" : "short";
  return new Intl.DisplayNames(language, { type: "region", style }).of(code);
}

export function namePoint(lat: number, lon: number, language: Language, texts: Texts): PointName {
  const country = countryAt(lat, lon, language);
  const city = nearestCity(cities, lat, lon, country ? MAX_KM.land : MAX_KM.water);
  if (!city) return { name: country ?? texts.openWater };
  // The country of the city, which can be across the border from the point.
  return { name: texts.near(city.names[language]), detail: countryName(city.country, language) };
}
