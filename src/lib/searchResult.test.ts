import assert from "node:assert/strict";
import { test } from "node:test";
import { resultFor } from "./searchResult.ts";

const lisbon = { name: "Lisbon", detail: "Portugal", lat: 38.7, lon: -9.1 };
const found = { query: "Lisbon", places: [lisbon], failed: false };

test("typing the same city again needs no new search", () => {
  assert.deepEqual(resultFor(found, "Lisbon"), { places: [lisbon], status: "done" });
});

test("places stay while someone types on or deletes letters", () => {
  assert.deepEqual(resultFor(found, "lisbon p"), { places: [lisbon], status: "searching" });
  assert.deepEqual(resultFor(found, "Lis"), { places: [lisbon], status: "searching" });
});

test("a different text starts empty", () => {
  assert.deepEqual(resultFor(found, "Oslo"), { places: [], status: "searching" });
  assert.deepEqual(resultFor(null, "Oslo"), { places: [], status: "searching" });
});

test("a failure only counts for the text it belongs to", () => {
  const failed = { query: "Oslo", places: [], failed: true };
  assert.equal(resultFor(failed, "Oslo").status, "failed");
  assert.equal(resultFor(failed, "Oslo N").status, "searching");
});
