import assert from "node:assert/strict";
import { test } from "node:test";
import { formatCoordinates, latLonToVec3, vec3ToLatLon } from "./geo.ts";
import { pointPlace } from "./places.ts";
import {
  compassDirection,
  dayName,
  describeWeather,
  formatPrecipitation,
  formatTemperature,
  formatWindSpeed,
  localTime,
  parseForecast,
} from "./weather.ts";

const response = (sunrise: string, sunset: string): Parameters<typeof parseForecast>[0] => ({
  utc_offset_seconds: 3600,
  current: {
    interval: 900,
    temperature_2m: 10.1,
    apparent_temperature: 7.2,
    relative_humidity_2m: 93,
    precipitation: 0.15,
    weather_code: 53,
    wind_speed_10m: 18,
    wind_direction_10m: 251,
    is_day: 1,
  },
  daily: {
    time: ["2026-12-24", "2026-12-25"],
    weather_code: [63, 51],
    temperature_2m_max: [11.2, 12.9],
    temperature_2m_min: [9, 10.6],
    precipitation_probability_max: [100, null],
    sunrise: [sunrise, sunrise],
    sunset: [sunset, sunset],
  },
});

test("forecast response is parsed in the place's local time", () => {
  const forecast = parseForecast(response("2026-12-24T08:36", "2026-12-24T16:26"));
  assert.equal(forecast.utcOffsetSeconds, 3600);
  assert.equal(forecast.precipitationMinutes, 15);
  assert.deepEqual(forecast.sun, { rise: "08:36", set: "16:26" });
  assert.deepEqual(forecast.days[1], {
    date: "2026-12-25",
    code: 51,
    high: 12.9,
    low: 10.6,
    rainChance: null,
  });
});

test("local time follows the place's UTC offset", () => {
  const now = Date.parse("2026-12-24T22:40Z");
  assert.equal(localTime(now, 3600), "23:40");
  assert.equal(localTime(now, 20_700), "04:25");
  assert.equal(localTime(now, -12_600), "19:10");
});

test("sun times are left out during polar day and night", () => {
  assert.equal(parseForecast(response("2026-12-24T00:00", "2026-12-25T00:00")).sun, undefined);
  assert.equal(parseForecast(response("1970-01-01T00:00", "1970-01-01T00:00")).sun, undefined);
});

test("values are formatted in both unit systems", () => {
  assert.equal(formatTemperature(-0.4, "metric"), "0°");
  assert.equal(formatTemperature(-19.3, "metric"), "−19°");
  assert.equal(formatTemperature(100, "imperial"), "212°");
  assert.equal(formatWindSpeed(100, "imperial"), "62 mph");
  assert.equal(formatPrecipitation(25.4, "imperial"), "1.00 in");
});

test("compass, day names and weather codes", () => {
  assert.equal(compassDirection(251), "W");
  assert.equal(compassDirection(359), "N");
  assert.equal(dayName("2026-12-24", 0), "Today");
  assert.equal(dayName("2026-12-25", 1), "Fri");
  assert.deepEqual(describeWeather(95), { label: "Thunderstorm", condition: "thunderstorm" });
  assert.equal(describeWeather(1234).condition, "cloudy");
});

test("a picked point converts back to its coordinates", () => {
  for (const [lat, lon] of [[51.5, 7], [-33.9, 151.2], [0, -179.5], [-89, 45]]) {
    const result = vec3ToLatLon(latLonToVec3(lat, lon));
    assert.ok(Math.abs(result.lat - lat) < 1e-6 && Math.abs(result.lon - lon) < 1e-6);
  }
  assert.deepEqual(pointPlace(51.45678, 7.01234), { lat: 51.46, lon: 7.01, name: undefined });
  assert.equal(formatCoordinates(-33.86, 151.21), "33.9°S, 151.2°E");
});
