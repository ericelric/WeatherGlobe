import {
  cssGradient,
  precipitationPosition,
  RAIN_STOPS,
  SNOW_STOPS,
  TEMPERATURE_STOPS,
  temperaturePosition,
} from "@/lib/colorScales";
import { formatPrecipitationRate, formatTemperature, otherUnits, type Units } from "@/lib/weather";
import { useLanguage } from "./LanguageProvider";
import type { Layers } from "./LayerPanel";

const TEMPERATURE_TICKS = [-40, -20, 0, 20, 40];
const PRECIPITATION_TICKS = [0.5, 2, 10, 50];

type Props = {
  layers: Layers;
  units: Units;
  onUnitsChange: (units: Units) => void;
  /** Small screens have no room for it next to the layers panel, the forecast or a message. */
  hiddenOnSmallScreens: boolean;
};

/** Color scales for the layers that are switched on and use color. */
export function Legends({ layers, units, onUnitsChange, hiddenOnSmallScreens }: Props) {
  const { language, texts } = useLanguage();
  if (!layers.temperature && !layers.precipitation) return null;
  const switchUnits = () => onUnitsChange(otherUnits(units));

  return (
    <section
      aria-label={texts.legend}
      className={`panel absolute bottom-[calc(var(--dock)+5.375rem)] left-4 w-56 gap-3 rounded-2xl px-4 py-3 text-xs sm:right-21 sm:bottom-6 sm:left-auto ${hiddenOnSmallScreens ? "hidden roomy:grid" : "grid"}`}
    >
      {layers.temperature && (
        <div>
          <Heading title={texts.layers.temperature} unit={units === "metric" ? "°C" : "°F"} onSwitch={switchUnits} units={units} />
          <Bar gradient={cssGradient(TEMPERATURE_STOPS)} />
          <Ticks
            ticks={TEMPERATURE_TICKS.map((celsius) => [
              temperaturePosition(celsius),
              formatTemperature(celsius, units),
            ])}
          />
        </div>
      )}
      {layers.precipitation && (
        <div>
          <Heading title={texts.layers.precipitation} unit={units === "metric" ? "mm/h" : "in/h"} onSwitch={switchUnits} units={units} />
          <div className="grid grid-cols-[auto_1fr] items-center gap-x-2">
            <span>{texts.rain}</span>
            <Bar gradient={cssGradient(RAIN_STOPS)} />
            <span>{texts.snow}</span>
            <Bar gradient={cssGradient(SNOW_STOPS)} />
            <span />
            <Ticks
              ticks={PRECIPITATION_TICKS.map((rate) => [
                precipitationPosition(rate),
                formatPrecipitationRate(rate, units, language),
              ])}
            />
          </div>
        </div>
      )}
    </section>
  );
}

type HeadingProps = { title: string; unit: string; units: Units; onSwitch: () => void };

function Heading({ title, unit, units, onSwitch }: HeadingProps) {
  const { texts } = useLanguage();
  return (
    <div className="mb-1 flex items-center justify-between">
      <h2 className="font-semibold">{title}</h2>
      <button
        type="button"
        onClick={onSwitch}
        aria-label={`${unit}, ${texts.switchUnits[otherUnits(units)]}`}
        className="focus-ring -mr-1.5 cursor-pointer rounded-full border border-(--panel-border) px-2 py-1 hover:bg-(--panel-border)"
      >
        {unit}
      </button>
    </div>
  );
}

function Bar({ gradient }: { gradient: string }) {
  return <div aria-hidden="true" className="my-1 h-2 rounded-full" style={{ background: gradient }} />;
}

function Ticks({ ticks }: { ticks: [position: number, label: string][] }) {
  return (
    <ol className="relative h-4 text-(--muted) tabular-nums">
      {ticks.map(([position, label]) => (
        <li
          key={position}
          className="absolute"
          // Moves from left-aligned at the start to right-aligned at the end, so no label sticks out.
          style={{ left: `${position * 100}%`, translate: `${position === 0 ? 0 : position === 1 ? -100 : -50}%` }}
        >
          {label}
        </li>
      ))}
    </ol>
  );
}
