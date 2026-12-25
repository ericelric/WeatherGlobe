import { geoContains } from "d3-geo";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import countriesJson from "world-atlas/countries-50m.json";
import germanNames from "./germanCountries.json";
import type { Language } from "./language.ts";

const topology = countriesJson as unknown as Topology<{
  countries: GeometryCollection<{ name: string }>;
}>;
const countries = feature(topology, topology.objects.countries).features;

/** The map data shortens long names. */
const FULL_NAMES: Record<string, string> = {
  "Antigua and Barb.": "Antigua and Barbuda",
  "Bosnia and Herz.": "Bosnia and Herzegovina",
  "Br. Indian Ocean Ter.": "British Indian Ocean Territory",
  "Central African Rep.": "Central African Republic",
  "Dem. Rep. Congo": "DR Congo",
  "Dominican Rep.": "Dominican Republic",
  "Eq. Guinea": "Equatorial Guinea",
  "Faeroe Is.": "Faroe Islands",
  "Fr. Polynesia": "French Polynesia",
  "Fr. S. Antarctic Lands": "French Southern Territories",
  "Heard I. and McDonald Is.": "Heard and McDonald Islands",
  "Indian Ocean Ter.": "Australian Indian Ocean Territories",
  "N. Cyprus": "Northern Cyprus",
  "N. Mariana Is.": "Northern Mariana Islands",
  "S. Geo. and the Is.": "South Georgia",
  "S. Sudan": "South Sudan",
  "St. Vin. and Gren.": "St. Vincent and the Grenadines",
  "W. Sahara": "Western Sahara",
};

/** Only the names that differ from English. */
const GERMAN_NAMES: Record<string, string> = germanNames;

export function countryAt(lat: number, lon: number, language: Language): string | undefined {
  const name = countries.find((country) => geoContains(country, [lon, lat]))?.properties.name;
  if (!name) return undefined;
  const english = FULL_NAMES[name] ?? name.replace(/\bIs\.$/, "Islands");
  return language === "de" ? (GERMAN_NAMES[english] ?? english) : english;
}
