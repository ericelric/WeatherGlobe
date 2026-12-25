import { useCallback, useRef } from "react";
import type { Language } from "@/lib/language";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { LAYER_KEYS, type LayerKey, type StepBlend, type WeatherManifest } from "@/lib/weatherLayers";
import { useLanguage } from "./LanguageProvider";
import { useDismiss } from "./useDismiss";

export type Layers = Record<LayerKey, boolean>;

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
  const { texts } = useLanguage();
  const ref = useRef<HTMLDivElement>(null);
  const alwaysShown = useMediaQuery(ROOMY);
  const close = useCallback(() => onOpenChange(false), [onOpenChange]);
  useDismiss(ref, open && !alwaysShown, close);

  return (
    <div ref={ref} className="contents">
      <button
        type="button"
        aria-label={texts.weatherLayers}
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
        aria-label={texts.weatherLayers}
        className={`panel absolute right-4 bottom-[calc(var(--dock)+6.875rem)] z-5 max-h-[calc(100dvh-var(--dock)-11.75rem)] w-52 overflow-y-auto rounded-2xl p-4 text-sm sm:right-20 sm:bottom-6 sm:max-h-[calc(100dvh-6.5rem)] roomy:top-20 roomy:right-6 roomy:bottom-auto roomy:block ${open ? "" : "hidden"}`}
      >
        <h2 className="font-semibold">{texts.layersTitle}</h2>
        <ul className="mt-1">
          {LAYER_KEYS.map((key) => (
            <li key={key}>
              <label className="flex cursor-pointer items-center justify-between py-2 phone:py-2.5">
                {texts.layers[key]}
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
              {texts.tryAgain}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

/** For example "Dec 25, 22:23". */
function formatMoment(date: string, language: Language) {
  const moment = new Date(date);
  const day = new Intl.DateTimeFormat(language, { day: "numeric", month: "short" }).format(moment);
  const time = new Intl.DateTimeFormat(language, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  return `${day}, ${time.format(moment)}`;
}

type StatusProps = Pick<Props, "manifest" | "step" | "failed" | "failedLayers">;

function DataStatus({ manifest, step, failed, failedLayers }: StatusProps) {
  const { language, texts } = useLanguage();
  if (failed) return <p>{texts.layersFailed}</p>;
  if (!manifest || !step) return <p>{texts.loadingLayers}</p>;
  if (failedLayers.length > 0) {
    const names = failedLayers.map((layer) => texts.layers[layer]);
    return <p>{texts.notLoaded(new Intl.ListFormat(language).format(names))}</p>;
  }
  if (step.outdated) return <p>{texts.outdated(formatMoment(step.to.time, language))}</p>;
  return (
    <>
      <p>{texts.estimate}</p>
      <p className="mt-0.5">{texts.updated(formatMoment(manifest.updatedAt, language))}</p>
    </>
  );
}
