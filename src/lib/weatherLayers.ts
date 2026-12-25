/** The layers, in the order the panel lists them. */
export const LAYER_KEYS = ["clouds", "wind", "temperature", "precipitation"] as const;
export type LayerKey = (typeof LAYER_KEYS)[number];

export const mapLayers = <Value>(value: (layer: LayerKey) => Value) =>
  Object.fromEntries(LAYER_KEYS.map((layer) => [layer, value(layer)])) as Record<LayerKey, Value>;

/** Written by scripts/weather-data and read by the site. */
export type WeatherManifest = {
  /** Start of the NOAA model run the data comes from. */
  modelRun: string;
  updatedAt: string;
  /** Model steps in time order, with the file for each layer. */
  steps: ({ time: string } & Record<LayerKey, string>)[];
};

export type StepBlend = {
  from: WeatherManifest["steps"][number];
  to: WeatherManifest["steps"][number];
  /** 0 shows `from`, 1 shows `to`. */
  mix: number;
  /** The data ends before the requested time. */
  outdated: boolean;
};

/** The two model steps around a moment, and how far it is between them. */
export function blendSteps({ steps }: WeatherManifest, now: number): StepBlend {
  const times = steps.map((step) => Date.parse(step.time));
  const next = times.findIndex((time) => time > now);
  const last = steps.length - 1;

  if (next === -1) {
    return { from: steps[last], to: steps[last], mix: 0, outdated: now > times[last] };
  }
  if (next === 0) return { from: steps[0], to: steps[0], mix: 0, outdated: false };
  return {
    from: steps[next - 1],
    to: steps[next],
    mix: (now - times[next - 1]) / (times[next] - times[next - 1]),
    outdated: false,
  };
}
