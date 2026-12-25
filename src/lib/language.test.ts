import assert from "node:assert/strict";
import { test } from "node:test";
import { preferredLanguage } from "./language.ts";
import { TEXTS } from "./texts.ts";
import { weatherCodes } from "./weather.ts";

test("picks the first supported language of the browser", () => {
  assert.equal(preferredLanguage("de-AT,de;q=0.9,en;q=0.8"), "de");
  assert.equal(preferredLanguage("en-US,en;q=0.9,de;q=0.8"), "en");
  assert.equal(preferredLanguage("fr-FR,fr;q=0.9,de;q=0.6,en;q=0.4"), "de");
  assert.equal(preferredLanguage("en;q=0.5, de;q=0.7"), "de");
});

test("falls back to English", () => {
  assert.equal(preferredLanguage(null), "en");
  assert.equal(preferredLanguage("*"), "en");
  assert.equal(preferredLanguage("fr-FR,de;q=0"), "en");
});

test("every weather code has a text in both languages", () => {
  for (const { weather } of Object.values(TEXTS)) {
    assert.deepEqual(Object.keys(weather).map(Number), weatherCodes);
  }
});
