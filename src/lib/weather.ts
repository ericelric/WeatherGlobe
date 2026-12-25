import type { Place } from "./places";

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
const WEATHER_CODES: Record<number, [label: string, condition: Condition]> = {
  0: ["Clear sky", "clear"],
  1: ["Mostly clear", "partly-cloudy"],
  2: ["Partly cloudy", "partly-cloudy"],
  3: ["Overcast", "cloudy"],
  45: ["Fog", "fog"],
  48: ["Freezing fog", "fog"],
  51: ["Light drizzle", "drizzle"],
  53: ["Drizzle", "drizzle"],
  55: ["Heavy drizzle", "drizzle"],
  56: ["Light freezing drizzle", "drizzle"],
  57: ["Freezing drizzle", "drizzle"],
  61: ["Light rain", "rain"],
  63: ["Rain", "rain"],
  65: ["Heavy rain", "rain"],
  66: ["Light freezing rain", "rain"],
  67: ["Freezing rain", "rain"],
  71: ["Light snow", "snow"],
  73: ["Snow", "snow"],
  75: ["Heavy snow", "snow"],
  77: ["Snow grains", "snow"],
  80: ["Light showers", "rain"],
  81: ["Showers", "rain"],
  82: ["Violent showers", "rain"],
  85: ["Light snow showers", "snow"],
  86: ["Heavy snow showers", "snow"],
  95: ["Thunderstorm", "thunderstorm"],
  96: ["Thunderstorm with hail", "thunderstorm"],
  99: ["Thunderstorm with heavy hail", "thunderstorm"],
};

export function describeWeather(code: number) {
  const [label, condition] = WEATHER_CODES[code] ?? ["Unknown conditions", "cloudy"];
  return { label, condition };
}

export function formatTemperature(celsius: number, units: Units) {
  const value = Math.round(units === "metric" ? celsius : celsius * 1.8 + 32);
  // Adding 0 turns -0 into 0.
  return `${String(value + 0).replace("-", "−")}°`;
}

export function formatWindSpeed(kmh: number, units: Units) {
  return units === "metric" ? `${Math.round(kmh)} km/h` : `${Math.round(kmh / 1.609344)} mph`;
}

export function formatPrecipitation(mm: number, units: Units) {
  return units === "metric" ? `${mm.toFixed(1)} mm` : `${(mm / 25.4).toFixed(2)} in`;
}

/** Rounded for scale labels, without the unit. */
export function formatPrecipitationRate(mm: number, units: Units) {
  return String(units === "metric" ? mm : Number((mm / 25.4).toPrecision(1)));
}

const COMPASS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

export function compassDirection(degrees: number) {
  return COMPASS[Math.round(degrees / 45) % 8];
}

export function dayName(date: string, index: number) {
  if (index === 0) return "Today";
  return new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" }).format(
    new Date(`${date}T12:00Z`),
  );
}
