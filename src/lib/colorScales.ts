/** What the bytes in the layer images mean, shared by the data job and the shaders. */
export const TEMPERATURE_BYTES = { min: -70, step: 0.5 };
/** Rates in mm/h, spread evenly by their logarithm. Byte 0 is the lowest rate, shown as dry. */
export const PRECIPITATION_RANGE = { min: 0.1, max: 50 };

export function encodeTemperature(celsius: number) {
  const level = Math.round((celsius - TEMPERATURE_BYTES.min) / TEMPERATURE_BYTES.step);
  return Math.max(0, Math.min(255, level));
}

/** Position of a rate on the scale, from 0 to 1. */
export function precipitationPosition(rate: number) {
  const { min, max } = PRECIPITATION_RANGE;
  if (rate <= min) return 0;
  return Math.min(1, Math.log(rate / min) / Math.log(max / min));
}

type Stop = [position: number, color: string];

/** Blue below freezing, neutral around it, yellow to dark red above. */
const TEMPERATURE_COLORS: [celsius: number, color: string][] = [
  [-40, "#12306e"],
  [-20, "#3f86cf"],
  [-8, "#a3cdec"],
  [0, "#eceeee"],
  [10, "#f7dc8a"],
  [20, "#f0a040"],
  [30, "#d4472c"],
  [40, "#6e0f22"],
];
/** The range the colors cover. Anything beyond keeps the color at the end. */
export const TEMPERATURE_COLOR_RANGE = { min: -40, max: 40 };

export const temperaturePosition = (celsius: number) =>
  (celsius - TEMPERATURE_COLOR_RANGE.min) / (TEMPERATURE_COLOR_RANGE.max - TEMPERATURE_COLOR_RANGE.min);

export const TEMPERATURE_STOPS: Stop[] = TEMPERATURE_COLORS.map(([celsius, color]) => [
  temperaturePosition(celsius),
  color,
]);
export const RAIN_STOPS: Stop[] = [
  [0, "#c4f7e6"],
  [0.5, "#1fbf9f"],
  [1, "#00564f"],
];
export const SNOW_STOPS: Stop[] = [
  [0, "#f1dcff"],
  [0.5, "#b86cf0"],
  [1, "#56148f"],
];

export const cssGradient = (stops: Stop[]) =>
  `linear-gradient(to right, ${stops.map(([at, color]) => `${color} ${at * 100}%`).join(", ")})`;

const channels = (color: string) => [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16));

/** One row of RGBA pixels with the same colors as the CSS gradient. */
export function rampPixels(stops: Stop[], width: number) {
  const pixels = new Uint8Array(width * 4);
  for (let x = 0; x < width; x++) {
    const position = x / (width - 1);
    const next = Math.max(1, stops.findIndex(([at]) => at >= position));
    const [fromAt, from] = stops[next - 1];
    const [toAt, to] = stops[next];
    const mix = (position - fromAt) / (toAt - fromAt);
    const end = channels(to);
    channels(from).forEach((value, i) => {
      pixels[x * 4 + i] = Math.round(value + (end[i] - value) * mix);
    });
    pixels[x * 4 + 3] = 255;
  }
  return pixels;
}
