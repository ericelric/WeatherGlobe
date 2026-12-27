import type { Language } from "./language.ts";

export type City = {
  names: Record<Language, string>;
  lat: number;
  lon: number;
  /** Two-letter ISO code. */
  country: string;
  /** In thousands. */
  population: number;
};

const RAD = Math.PI / 180;
const KM_PER_DEGREE = 111.2;
/** A city with ten times the people is preferred if it is up to this much farther away. */
const KM_PER_TENFOLD_POPULATION = 10;

/** Reads a line of cities.json: name, latitude, longitude, country, population and any German name. */
export function parseCity(line: string): City {
  const [en, lat, lon, country, population, de = en] = line.split("|");
  return { names: { en, de }, lat: Number(lat), lon: Number(lon), country, population: Number(population) };
}

function distanceKm(lat: number, lon: number, city: City) {
  const lonDifference = ((city.lon - lon + 540) % 360) - 180;
  const x = lonDifference * Math.cos(((lat + city.lat) / 2) * RAD);
  return Math.hypot(x, city.lat - lat) * KM_PER_DEGREE;
}

export function nearestCity(cities: City[], lat: number, lon: number, maxKm: number): City | undefined {
  let nearest: City | undefined;
  let lowest = Infinity;
  for (const city of cities) {
    if (Math.abs(city.lat - lat) * KM_PER_DEGREE > maxKm) continue;
    const distance = distanceKm(lat, lon, city);
    const score = distance - KM_PER_TENFOLD_POPULATION * Math.log10(Math.max(city.population, 1));
    if (distance > maxKm || score >= lowest) continue;
    nearest = city;
    lowest = score;
  }
  return nearest;
}
