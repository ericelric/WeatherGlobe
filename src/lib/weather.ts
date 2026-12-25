import type { Language } from "./language.ts";
import type { Place } from "./places";
import type { Texts } from "./texts.ts";

export type Units = "metric" | "imperial";

export const otherUnits = (units: Units): Units => (units === "metric" ? "imperial" : "metric");

export type Condition =
  | "clear"
  | "partly-cloudy"
  | "cloudy"
  | "fog"
  | "drizzle"
  | "rain"
  | "snow"
  | "thunderstorm";

type ForecastResponse = {
  utc_offset_seconds: number;
  current: {
    /** Length in seconds of the period the precipitation is added up over. */
    interval: number;
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    precipitation: number;
    weather_code: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
    is_day: 0 | 1;
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max: (number | null)[];
    sunrise: string[];
    sunset: string[];
  };
};

export type DayForecast = {
  date: string;
  code: number;
  high: number;
  low: number;
  rainChance: number | null;
};

export type Forecast = {
  utcOffsetSeconds: number;
  temperature: number;
  feelsLike: number;
  humidity: number;
  precipitation: number;
  /** The precipitation fell in this many minutes up to the latest reading. */
  precipitationMinutes: number;
  code: number;
  windSpeed: number;
  windDirection: number;
  isDay: boolean;
  /** Missing during polar day and polar night. */
  sun?: { rise: string; set: string };
  days: DayForecast[];
};

const CURRENT_FIELDS =
  "temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_direction_10m,is_day";
const DAILY_FIELDS =
  "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset";
const TIMEOUT_MS = 10_000;

const clockTime = (isoTime: string) => isoTime.slice(11, 16);

/** Clock time at a place, HH:MM. */
export const localTime = (now: number, utcOffsetSeconds: number) =>
  clockTime(new Date(now + utcOffsetSeconds * 1000).toISOString());

function sunTimes(rise: string, set: string): Forecast["sun"] {
  const hours = (Date.parse(`${set}Z`) - Date.parse(`${rise}Z`)) / 3_600_000;
  return hours > 0 && hours < 23.9 ? { rise: clockTime(rise), set: clockTime(set) } : undefined;
}

export function parseForecast({ utc_offset_seconds, current, daily }: ForecastResponse): Forecast {
  return {
    utcOffsetSeconds: utc_offset_seconds,
    temperature: current.temperature_2m,
    feelsLike: current.apparent_temperature,
    humidity: current.relative_humidity_2m,
    precipitation: current.precipitation,
    precipitationMinutes: current.interval / 60,
    code: current.weather_code,
    windSpeed: current.wind_speed_10m,
    windDirection: current.wind_direction_10m,
    isDay: current.is_day === 1,
    sun: sunTimes(daily.sunrise[0], daily.sunset[0]),
    days: daily.time.map((date, index) => ({
      date,
      code: daily.weather_code[index],
      high: daily.temperature_2m_max[index],
      low: daily.temperature_2m_min[index],
      rainChance: daily.precipitation_probability_max[index],
    })),
  };
}

export async function fetchForecast(place: Place, signal: AbortSignal): Promise<Forecast> {
  const params = new URLSearchParams({
    latitude: String(place.lat),
    longitude: String(place.lon),
    current: CURRENT_FIELDS,
    daily: DAILY_FIELDS,
    forecast_days: "7",
    timezone: "auto",
    // The default snaps to land, which is wrong for points picked at sea.
    cell_selection: place.name ? "land" : "nearest",
  });
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
  });
  if (!response.ok) throw new Error(`Forecast failed with status ${response.status}`);
  return parseForecast(await response.json());
}

/** WMO weather interpretation codes, as returned by Open-Meteo. */
const CONDITIONS: Record<number, Condition> = {
  0: "clear",
  1: "partly-cloudy",
  2: "partly-cloudy",
  3: "cloudy",
  45: "fog",
  48: "fog",
  51: "drizzle",
  53: "drizzle",
  55: "drizzle",
  56: "drizzle",
  57: "drizzle",
  61: "rain",
  63: "rain",
  65: "rain",
  66: "rain",
  67: "rain",
  71: "snow",
  73: "snow",
  75: "snow",
  77: "snow",
  80: "rain",
  81: "rain",
  82: "rain",
  85: "snow",
  86: "snow",
  95: "thunderstorm",
  96: "thunderstorm",
  99: "thunderstorm",
};

export const weatherCodes = Object.keys(CONDITIONS).map(Number);

export function describeWeather(code: number, texts: Texts) {
  return { label: texts.weather[code] ?? texts.unknownWeather, condition: CONDITIONS[code] ?? "cloudy" };
}

const formatDecimal = (value: number, digits: number, language: Language) =>
  value.toLocaleString(language, { minimumFractionDigits: digits, maximumFractionDigits: digits });

export function formatTemperature(celsius: number, units: Units) {
  const value = Math.round(units === "metric" ? celsius : celsius * 1.8 + 32);
  // Adding 0 turns -0 into 0.
  return `${String(value + 0).replace("-", "−")}°`;
}

export function formatWindSpeed(kmh: number, units: Units) {
  return units === "metric" ? `${Math.round(kmh)} km/h` : `${Math.round(kmh / 1.609344)} mph`;
}

export function formatPrecipitation(mm: number, units: Units, language: Language) {
  return units === "metric" ? `${formatDecimal(mm, 1, language)} mm` : `${formatDecimal(mm / 25.4, 2, language)} in`;
}

/** "93%" in English, "93 %" in German. */
export const formatPercent = (percent: number, language: Language) =>
  (percent / 100).toLocaleString(language, { style: "percent" });

/** Rounded for scale labels, without the unit. */
export function formatPrecipitationRate(mm: number, units: Units, language: Language) {
  return (units === "metric" ? mm : Number((mm / 25.4).toPrecision(1))).toLocaleString(language);
}

export function compassDirection(degrees: number, texts: Texts) {
  return texts.compass[Math.round(degrees / 45) % 8];
}

/** Short weekday, such as "Fri". */
export function weekday(date: string, language: Language) {
  return new Intl.DateTimeFormat(language, { weekday: "short", timeZone: "UTC" }).format(
    new Date(`${date}T12:00Z`),
  );
}
