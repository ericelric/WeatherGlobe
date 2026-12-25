import { useEffect, useRef, useState } from "react";
import type { Place } from "@/lib/places";
import { useForecast } from "@/lib/useForecast";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { useMinute } from "@/lib/useMinute";
import {
  compassDirection,
  type DayForecast,
  describeWeather,
  type Forecast,
  formatPercent,
  formatPrecipitation,
  formatTemperature,
  formatWindSpeed,
  localTime,
  otherUnits,
  type Units,
  weekday,
} from "@/lib/weather";
import { CloseButton } from "./CloseButton";
import { useLanguage } from "./LanguageProvider";
import { useSheetDrag } from "./useSheetDrag";
import { WeatherIcon } from "./WeatherIcon";

type Props = {
  place: Place;
  title: string;
  detail: string;
  units: Units;
  onUnitsChange: (units: Units) => void;
  onClose: () => void;
  /** Only matters on phones; wider screens always show everything. */
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
};

export function ForecastPanel({
  place,
  title,
  detail,
  units,
  onUnitsChange,
  onClose,
  expanded,
  onExpandedChange,
}: Props) {
  const { texts } = useLanguage();
  const { forecast, failed, retry } = useForecast(place);
  const sectionRef = useRef<HTMLElement>(null);
  const detailsRef = useRef<HTMLDivElement>(null);

  // The previous place stays until the next one has loaded. Emptying the panel in between makes it flicker.
  const latest = { place, title, detail, forecast };
  const [loaded, setLoaded] = useState<typeof latest | null>(null);
  if (forecast && (loaded?.forecast !== forecast || loaded.title !== title)) setLoaded(latest);
  if (failed && loaded) setLoaded(null);
  const loading = !forecast && !failed;
  const shown = (loading && loaded) || latest;
  const replacing = shown !== latest;
  // Quick answers arrive before the delay is over, so they never dim the panel.
  const dimming = `transition-opacity duration-200 ${replacing ? "opacity-40 delay-300" : ""}`;

  useEffect(() => {
    sectionRef.current?.scrollTo(0, 0);
    detailsRef.current?.scrollTo(0, 0);
  }, [shown.place]);

  const isPhone = useMediaQuery("(width < 40rem)");
  const sheetHandlers = useSheetDrag({
    sheetRef: sectionRef,
    detailsRef,
    enabled: isPhone,
    expanded,
    onExpandedChange,
    onClose,
  });

  return (
    // On phones a sheet that shows only its top part, as high as --peek, until it is pulled up.
    <section
      ref={sectionRef}
      aria-label={texts.weatherFor(shown.title)}
      className={`panel absolute inset-x-0 bottom-0 flex max-h-[calc(100dvh-10rem)] min-h-(--peek) flex-col rounded-t-2xl max-sm:transition-[translate] max-sm:duration-300 max-sm:ease-out max-sm:motion-reduce:transition-none max-sm:starting:translate-y-full sm:inset-x-auto sm:top-20 sm:bottom-auto sm:left-6 sm:block sm:max-h-[calc(100dvh-9rem)] sm:min-h-0 sm:w-88 sm:overflow-y-auto sm:overscroll-contain sm:rounded-2xl ${expanded ? "" : "max-sm:translate-y-[calc(100%-var(--peek))]"}`}
    >
      <div {...sheetHandlers} className="shrink-0 px-5 pt-5 max-[18rem]:px-4 max-sm:h-(--peek) max-sm:touch-none max-sm:select-none">
        <button
          type="button"
          aria-label={texts.fullForecast}
          aria-expanded={expanded}
          className="group absolute inset-x-0 top-0 mx-auto grid h-5 w-20 place-items-center outline-none sm:hidden"
        >
          <span className="h-1 w-9 rounded-full bg-(--muted) opacity-70 group-focus-visible:bg-(--accent) group-focus-visible:opacity-100" />
        </button>
        <div className="pr-8">
          <h2 className={`text-lg leading-snug font-semibold text-balance max-sm:truncate ${dimming}`}>{shown.title}</h2>
          <div className="grid min-h-5 text-sm text-(--muted) *:[grid-area:1/1]">
            <p className={`transition-opacity duration-200 max-sm:truncate ${replacing ? "opacity-0 delay-300" : ""}`}>
              {shown.detail}
            </p>
            <p
              aria-hidden={!replacing}
              className={`transition-opacity ${replacing ? "delay-300 duration-200" : "opacity-0 duration-0"}`}
            >
              {texts.loadingWeather}
            </p>
          </div>
        </div>
        {/* Puts the lines of the X as far from the top as from the right. */}
        <CloseButton data-sheet-action onClick={onClose} aria-label={texts.closeWeather} className="absolute top-2 right-2" />

        <div aria-live="polite" aria-busy={loading} className={dimming}>
          {shown.forecast && <CurrentWeather forecast={shown.forecast} units={units} onUnitsChange={onUnitsChange} />}
          {loading && !replacing && (
            <p className="py-6 text-center text-sm text-(--muted) sm:py-10">{texts.loadingWeather}</p>
          )}
          {failed && (
            <div className="mt-4 flex items-center justify-between gap-3 text-sm sm:mt-0 sm:grid sm:justify-items-center sm:py-8 sm:text-center">
              <p>{texts.weatherFailed}</p>
              <button
                type="button"
                data-sheet-action
                onClick={retry}
                className="focus-ring shrink-0 cursor-pointer rounded-full border border-(--panel-border) px-4 py-2 hover:bg-(--panel-border)"
              >
                {texts.tryAgain}
              </button>
            </div>
          )}
        </div>
      </div>

      <div
        ref={detailsRef}
        // Below the edge of the screen while the sheet is small.
        inert={isPhone && !expanded}
        className="px-5 pb-5 max-[18rem]:px-4 max-sm:min-h-0 max-sm:overflow-y-auto max-sm:overscroll-contain"
      >
        {shown.forecast && (
          <div className={dimming}>
            <CurrentDetails forecast={shown.forecast} units={units} />
            <WeekForecast days={shown.forecast.days} units={units} />
          </div>
        )}
        <p className="mt-4 text-xs text-(--muted)">
          {texts.weatherDataBy}{" "}
          <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className="focus-ring underline underline-offset-2">
            Open-Meteo.com
          </a>
        </p>
      </div>
    </section>
  );
}

/**
 * Shared, so the weather text starts on the same line as the values below. The first column fits "−33°C".
 * Below 18rem are phones with a very large text size.
 */
const COLUMNS = "grid grid-cols-[11.25rem_minmax(0,1fr)] max-[22.5rem]:grid-cols-[8.75rem_minmax(0,1fr)] max-[18rem]:grid-cols-[8.25rem_minmax(0,1fr)]";

type CurrentWeatherProps = Pick<Props, "units" | "onUnitsChange"> & { forecast: Forecast };

function CurrentWeather({ forecast, units, onUnitsChange }: CurrentWeatherProps) {
  const { texts } = useLanguage();
  const { label, condition } = describeWeather(forecast.code, texts);
  return (
    <div className={`${COLUMNS} mt-3 min-h-14 items-center`}>
      <div className="flex items-center gap-3 max-[22.5rem]:gap-2">
        <WeatherIcon condition={condition} isDay={forecast.isDay} className="size-12 shrink-0 max-[22.5rem]:size-10 max-[18rem]:size-8" />
        {/* Also the switch between °C and °F, without looking like a button. */}
        <button
          type="button"
          data-sheet-action
          onClick={() => onUnitsChange(otherUnits(units))}
          className="focus-ring shrink-0 cursor-pointer rounded-lg text-5xl font-light tracking-tight tabular-nums max-[22.5rem]:text-4xl"
        >
          {formatTemperature(forecast.temperature, units).replace("°", "")}
          {/* Raised by the height of its capitals, so its top lines up with the digits. */}
          <span className="ml-0.5 align-[0.71em] text-[0.5em] leading-none font-normal">
            {units === "metric" ? "°C" : "°F"}
          </span>
          <span className="sr-only">, {texts.switchTo(units === "metric" ? "°F" : "°C")}</span>
        </button>
      </div>
      <div className="text-sm">
        <p className="line-clamp-2 font-medium">{label}</p>
        <p className="whitespace-nowrap text-(--muted)">{texts.feelsLike(formatTemperature(forecast.feelsLike, units))}</p>
      </div>
    </div>
  );
}

function CurrentDetails({ forecast, units }: { forecast: Forecast; units: Units }) {
  const { language, texts } = useLanguage();
  const now = useMinute();
  const direction = compassDirection(forecast.windDirection, texts);
  const details = [
    [texts.layers.wind, texts.wind(formatWindSpeed(forecast.windSpeed, units), direction)],
    [texts.humidity, formatPercent(forecast.humidity, language)],
    [
      texts.precipitation(forecast.precipitationMinutes),
      formatPrecipitation(forecast.precipitation, units, language),
    ],
    ...(forecast.sun ? [[texts.sun, `${forecast.sun.rise} – ${forecast.sun.set}`]] : []),
    [texts.localTime, localTime(now, forecast.utcOffsetSeconds)],
  ];

  return (
    <dl className={`${COLUMNS} gap-y-2.5 text-sm sm:mt-4`}>
      {details.map(([term, value]) => (
        <div key={term}>
          <dt className="text-xs text-(--muted)">{term}</dt>
          <dd className="tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function WeekForecast({ days, units }: { days: DayForecast[]; units: Units }) {
  const { language, texts } = useLanguage();
  const coldest = Math.min(...days.map((day) => day.low));
  const warmest = Math.max(...days.map((day) => day.high));
  const span = Math.max(warmest - coldest, 1);

  return (
    <>
      <h3 className="mt-5 border-t border-(--panel-border) pt-4 text-sm font-semibold">{texts.nextDays}</h3>
      <ol className="mt-1">
        {days.map((day, index) => {
          const { label, condition } = describeWeather(day.code, texts);
          return (
            <li
              key={day.date}
              className="grid grid-cols-[3rem_1.5rem_3.25rem_2.25rem_1fr_2.25rem] items-center gap-x-2 py-1 max-[18rem]:grid-cols-[3rem_1.5rem_3.25rem_1fr_2.25rem] text-sm tabular-nums"
            >
              <span>{index === 0 ? texts.today : weekday(day.date, language)}</span>
              <span title={label}>
                <WeatherIcon condition={condition} className="size-6" />
                <span className="sr-only">{label}</span>
              </span>
              <span
                title={texts.rainChance}
                className="flex items-center justify-end gap-1 text-xs text-(--muted)"
              >
                <svg viewBox="0 0 12 12" className="size-2.5" fill="currentColor" aria-hidden="true">
                  <path d="M6 .8c2 2.5 3.6 4.4 3.6 6.4a3.6 3.6 0 0 1-7.2 0C2.4 5.2 4 3.3 6 .8Z" />
                </svg>
                <span className="sr-only">{texts.rainChance} </span>
                {day.rainChance === null ? "–" : formatPercent(day.rainChance, language)}
              </span>
              <span className="text-right text-(--muted)">
                <span className="sr-only">{texts.low} </span>
                {formatTemperature(day.low, units)}
              </span>
              <span className="relative h-1.5 rounded-full bg-(--panel-border) max-[18rem]:hidden" aria-hidden="true">
                <span
                  className="absolute inset-y-0 min-w-1.5 rounded-full bg-(--accent)"
                  style={{
                    left: `${((day.low - coldest) / span) * 100}%`,
                    right: `${((warmest - day.high) / span) * 100}%`,
                  }}
                />
              </span>
              <span className="text-right">
                <span className="sr-only">{texts.high} </span>
                {formatTemperature(day.high, units)}
              </span>
            </li>
          );
        })}
      </ol>
    </>
  );
}
