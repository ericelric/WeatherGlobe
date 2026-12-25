import { useCallback, useRef } from "react";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { LAYER_KEYS, type LayerKey, type StepBlend, type WeatherManifest } from "@/lib/weatherLayers";
import { useDismiss } from "./useDismiss";

export type Layers = Record<LayerKey, boolean>;

const LABELS: Record<LayerKey, string> = {
  clouds: "Clouds",
  wind: "Wind",
  temperature: "Temperature",
  precipitation: "Rain and snow",
};

/** The `roomy` variant in globals.css. */
const ROOMY = "(width >= 40rem) and (height >= 37.5rem)";

type Props = {
  /** Only matters on small screens; others always show the panel. */
  open: boolean;
  onOpenChange: (open: boolean) => void;
  layers: Layers;
  onChange: (layers: Layers) => void;
  manifest: WeatherManifest | null;
  step: StepBlend | null;
  /** No weather data at all. */
  failed: boolean;
  failedLayers: LayerKey[];
  onRetry: () => void;
};

export function LayerPanel({
  open,
  onOpenChange,
  layers,
  onChange,
  manifest,
  step,
  failed,
  failedLayers,
  onRetry,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const alwaysShown = useMediaQuery(ROOMY);
  const close = useCallback(() => onOpenChange(false), [onOpenChange]);
  useDismiss(ref, open && !alwaysShown, close);

  return (
    <div ref={ref} className="contents">
      <button
        type="button"
        aria-label="Weather layers"
        aria-expanded={open}
        aria-controls="layer-panel"
        onClick={() => onOpenChange(!open)}
        className="panel focus-ring under-sheet absolute right-4 bottom-[calc(var(--dock)+3.625rem)] grid size-11 cursor-pointer place-items-center rounded-xl sm:right-6 sm:bottom-31 sm:phone:bottom-6 roomy:hidden"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" aria-hidden="true" className="size-5">
          <path d="m12 3.5 8.5 4.5-8.5 4.5L3.5 8Z" />
          <path d="m3.5 12.25 8.5 4.5 8.5-4.5M3.5 16.5 12 21l8.5-4.5" strokeLinecap="round" />
        </svg>
      </button>
      <section
        id="layer-panel"
        aria-label="Weather layers"
        className={`panel absolute right-4 bottom-[calc(var(--dock)+6.875rem)] z-5 max-h-[calc(100dvh-var(--dock)-11.75rem)] w-52 overflow-y-auto rounded-2xl p-4 text-sm sm:right-20 sm:bottom-6 sm:max-h-[calc(100dvh-6.5rem)] roomy:top-20 roomy:right-6 roomy:bottom-auto roomy:block ${open ? "" : "hidden"}`}
      >
        <h2 className="font-semibold">Layers</h2>
        <ul className="mt-1">
          {LAYER_KEYS.map((key) => (
            <li key={key}>
              <label className="flex cursor-pointer items-center justify-between py-2">
                {LABELS[key]}
                <input
                  type="checkbox"
                  role="switch"
                  checked={layers[key]}
                  onChange={(event) => onChange({ ...layers, [key]: event.target.checked })}
                  className="switch focus-ring"
                />
              </label>
            </li>
          ))}
        </ul>
        <div role="status" className="mt-1 border-t border-(--panel-border) pt-3 text-xs text-(--muted)">
          <DataStatus manifest={manifest} step={step} failed={failed} failedLayers={failedLayers} />
          {(failed || failedLayers.length > 0) && (
            <button
              type="button"
              onClick={onRetry}
              className="focus-ring mt-2 cursor-pointer rounded-full border border-(--panel-border) px-3 py-1.5 text-(--ink) hover:bg-(--panel-border)"
            >
              Try again
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

const formatTime = (date: string) =>
  new Intl.DateTimeFormat("en", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(
    new Date(date),
  );
const formatDay = (date: string) =>
  new Intl.DateTimeFormat("en", { day: "numeric", month: "short" }).format(new Date(date));

/** For example "Wind and temperature". */
function listLayers(layers: LayerKey[]) {
  const names = layers.map((layer) => LABELS[layer].toLowerCase());
  const list = new Intl.ListFormat("en").format(names);
  return list.charAt(0).toUpperCase() + list.slice(1);
}

type StatusProps = Pick<Props, "manifest" | "step" | "failed" | "failedLayers">;

function DataStatus({ manifest, step, failed, failedLayers }: StatusProps) {
  if (failed) return <p>The weather layers couldn’t be loaded.</p>;
  if (!manifest || !step) return <p>Loading layers…</p>;
  if (failedLayers.length > 0) return <p>{listLayers(failedLayers)} couldn’t be loaded.</p>;
  if (step.outdated) {
    return <p>Out of date: showing {formatDay(step.to.time)}, {formatTime(step.to.time)}.</p>;
  }
  return (
    <>
      <p>NOAA estimate for right now</p>
      <p className="mt-0.5">
        Updated {formatDay(manifest.updatedAt)}, {formatTime(manifest.updatedAt)}
      </p>
    </>
  );
}
