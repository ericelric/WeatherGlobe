import assert from "node:assert/strict";
import { test } from "node:test";
import { nearestCity, parseCity } from "./nearestCity.ts";

const cities = [
  "Lyon|45.75|4.85|FR|522",
  "Villeurbanne|45.77|4.88|FR|131",
  "Milan|45.46|9.19|IT|1236|Mailand",
  "Monza|45.58|9.27|IT|123",
  "Suva|-18.14|178.44|FJ|93",
  "Eastport|0.00|-179.90|FJ|20",
].map(parseCity);
const nameAt = (lat: number, lon: number, maxKm = 50) => nearestCity(cities, lat, lon, maxKm)?.names.en;

test("reads the German name only where it differs", () => {
  assert.deepEqual(cities[2].names, { en: "Milan", de: "Mailand" });
  assert.deepEqual(cities[0].names, { en: "Lyon", de: "Lyon" });
});

test("finds the nearest city within the limit", () => {
  assert.equal(nameAt(45.4, 9.1), "Milan");
  assert.equal(nameAt(25, 5), undefined);
  assert.equal(nameAt(45.46, 9.6, 50), "Milan");
  assert.equal(nameAt(45.46, 9.6, 20), undefined);
});

test("prefers a bigger city that is almost as close", () => {
  assert.equal(nameAt(45.765, 4.868), "Lyon");
  assert.equal(nameAt(45.65, 9.3), "Monza");
});

test("finds a city across the date line", () => {
  assert.equal(nameAt(0, 179.9), "Eastport");
});
