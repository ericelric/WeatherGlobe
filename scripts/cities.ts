/**
 * Creates src/lib/cities.json, the list that names points picked on the globe, from GeoNames
 * (https://www.geonames.org/, CC BY 4.0). Only needed to update that list. Requires curl and unzip,
 * and downloads about 210 MB. A folder that already holds the two files can be passed instead.
 */
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";

const SOURCE = "https://download.geonames.org/export/dump";
/** Districts of a city, and places that are abandoned or destroyed. */
const LEFT_OUT = new Set(["PPLX", "PPLQ", "PPLH", "PPLW"]);
/** Smaller cities only get a translated name that GeoNames prefers, as many others are unusual. */
const WELL_KNOWN = 250_000;
const WELL_KNOWN_NEARBY = 90_000;
/** Where smaller cities have German names in common use. Elsewhere those names are outdated or unusual. */
const GERMAN_NAMES_IN = new Set(["DE", "AT", "CH", "LI", "LU", "BE", "NL", "DK", "FR", "IT"]);

type Name = { text: string; preferred: boolean };
type City = { name: string; lat: number; lon: number; country: string; population: number; en: Name[]; de: Name[] };

const folder = process.argv[2] ?? mkdtempSync(join(tmpdir(), "geonames-"));

function open(archive: string, file: string) {
  const path = join(folder, archive);
  if (!existsSync(path)) execFileSync("curl", ["--fail", "--silent", "--show-error", "-o", path, `${SOURCE}/${archive}`]);
  return createInterface({ input: spawn("unzip", ["-p", path, file], { stdio: ["ignore", "pipe", "inherit"] }).stdout });
}

const cities = new Map<string, City>();
for await (const line of open("cities15000.zip", "cities15000.txt")) {
  const [id, name, , , lat, lon, , feature, country, , , , , , population] = line.split("\t");
  if (LEFT_OUT.has(feature)) continue;
  cities.set(id, { name, lat: +lat, lon: +lon, country, population: +population, en: [], de: [] });
}

for await (const line of open("alternateNamesV2.zip", "alternateNamesV2.txt")) {
  const [, id, language, text, preferred, , colloquial, historic] = line.split("\t");
  if ((language !== "en" && language !== "de") || colloquial || historic) continue;
  // Names in two languages at once, and names of whole municipal associations.
  if (text.includes("/") || text.length > 40) continue;
  cities.get(id)?.[language].push({ text, preferred: preferred === "1" });
}

/** The name without accents and punctuation, to recognize another spelling of the same name. */
const plain = (name: string) =>
  name.replace(/[łŁ]/g, "l").normalize("NFD").replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();

function translate({ name, population }: City, names: Name[], wellKnown: number) {
  const translated =
    names.find((entry) => entry.preferred) ??
    names.find(({ text }) => text === name) ??
    (population >= wellKnown ? names[0] : undefined);
  return translated?.text ?? name;
}

function germanName(city: City, english: string) {
  if (GERMAN_NAMES_IN.has(city.country)) return translate(city, city.de, WELL_KNOWN_NEARBY);
  if (city.population < WELL_KNOWN) return english;
  const german = translate(city, city.de, WELL_KNOWN);
  return plain(german) === plain(english) ? english : german;
}

const lines = [...cities.values()]
  .sort((a, b) => a.country.localeCompare(b.country) || b.population - a.population)
  .map((city) => {
    const en = translate(city, city.en, WELL_KNOWN);
    const de = germanName(city, en);
    const fields = [en, city.lat.toFixed(2), city.lon.toFixed(2), city.country, Math.round(city.population / 1000)];
    return [...fields, ...(de === en ? [] : [de])].join("|");
  });
writeFileSync("src/lib/cities.json", `[\n${lines.map((line) => JSON.stringify(line)).join(",\n")}\n]\n`);
console.log(`${lines.length} cities, ${lines.filter((line) => line.split("|").length > 5).length} with a German name`);
