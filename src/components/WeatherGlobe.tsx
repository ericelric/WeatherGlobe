"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useMemo, useRef, useState } from "react";
import icon from "@/app/icon.svg";
import { formatCoordinates } from "@/lib/geo";
import type { Place } from "@/lib/places";
import type { PointName } from "@/lib/pointName";
import { useMinute } from "@/lib/useMinute";
import { useUnits } from "@/lib/useUnits";
import { useWeatherManifest } from "@/lib/useWeatherManifest";
import { blendSteps, LAYER_KEYS, type LayerKey, mapLayers } from "@/lib/weatherLayers";
import { CloseButton } from "./CloseButton";
import { ForecastPanel } from "./ForecastPanel";
import { GlobeErrorBoundary } from "./GlobeErrorBoundary";
import { useLanguage } from "./LanguageProvider";
import { LayerPanel, type Layers } from "./LayerPanel";
import { Legends } from "./Legends";
import { LocateButton } from "./LocateButton";
import { PlaceSearch } from "./PlaceSearch";
import { type GlobeStyle, StyleSwitch } from "./StyleSwitch";

const GlobeScene = dynamic(() => import("./globe/GlobeScene"), { ssr: false, loading: GlobeLoading });

function GlobeLoading() {
  const { texts } = useLanguage();
  return <p className="absolute inset-0 grid place-content-center text-sm">{texts.loadingGlobe}</p>;
}

export function WeatherGlobe() {
  const { language, texts } = useLanguage();
  const [globeStyle, setGlobeStyle] = useState<GlobeStyle>("realistic");
  /** Follows `globeStyle` once the globe is ready, so the panels and the globe change together. */
  const [shownStyle, setShownStyle] = useState(globeStyle);
  const [units, setUnits] = useUnits();
  const [place, setPlace] = useState<Place | null>(null);
  const [pointName, setPointName] = useState<(PointName & { place: Place }) | null>(null);
  /** On phones: whether the forecast sheet is pulled up. */
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const [layers, setLayers] = useState<Layers>({
    clouds: true,
    wind: true,
    temperature: false,
    precipitation: false,
  });
  const [layersOpen, setLayersOpen] = useState(false);
  /** Whether the minimal globe is only shown because of the temperature layer. */
  const minimalForTemperature = useRef(false);
  const [failedLayers, setFailedLayers] = useState<Layers>(() => mapLayers(() => false));

  const changeStyle = (style: GlobeStyle) => {
    minimalForTemperature.current = false;
    setGlobeStyle(style);
  };
  /** The temperature colors are easier to read on the minimal globe, so it comes and goes with them. */
  const changeLayers = (next: Layers) => {
    setLayers(next);
    if (next.temperature === layers.temperature) return;
    if (next.temperature && globeStyle === "realistic") {
      minimalForTemperature.current = true;
      setGlobeStyle("minimal");
    } else if (!next.temperature && minimalForTemperature.current) {
      changeStyle("realistic");
    }
  };

  const time = useMinute();
  const { manifest, failed: manifestFailed, reload } = useWeatherManifest();
  const data = useMemo(
    () => manifest && { manifest, step: blendSteps(manifest, time) },
    [manifest, time],
  );
  const onLayerResult = useCallback(
    (layer: LayerKey, ok: boolean) => setFailedLayers((failed) => ({ ...failed, [layer]: !ok })),
    [],
  );
  const visibleFailures = LAYER_KEYS.filter((layer) => layers[layer] && failedLayers[layer]);

  const selections = useRef(0);
  const showPlace = (next: Place) => {
    selections.current++;
    setPlace(next);
    setLayersOpen(false);
    setLocationError(null);
  };

  /** The returned check turns false once another place was picked while the location was loading. */
  const startLocating = () => {
    setLocationError(null);
    const selection = selections.current;
    return () => selection === selections.current;
  };

  const pickPoint = async (point: Place) => {
    showPlace(point);
    // The city list and the country map are only downloaded once someone clicks the globe.
    const pointName = await import("@/lib/pointName").then(
      ({ namePoint }) => namePoint(point.lat, point.lon, language, texts),
      (): PointName => ({ name: texts.selectedPoint }),
    );
    setPointName({ ...pointName, place: point });
  };

  const closePlace = () => {
    setPlace(null);
    setSheetExpanded(false);
  };
  const expandSheet = (expanded: boolean) => {
    setSheetExpanded(expanded);
    if (expanded) setLayersOpen(false);
  };
  /** Stays the same function, because the layers card listens for taps with it. */
  const openLayers = useCallback((open: boolean) => {
    setLayersOpen(open);
    // On phones the message would cover the card.
    if (open) setLocationError(null);
  }, []);
  const sheet = !place ? "closed" : sheetExpanded ? "full" : "peek";

  const coordinates = place && formatCoordinates(place.lat, place.lon, language);
  const picked = pointName?.place === place ? pointName : null;
  const title = place?.name ?? picked?.name;

  return (
    <main
      data-globe={shownStyle}
      data-sheet={sheet}
      // On phones, --dock is where the search sits and everything above it is placed from there. An open
      // forecast sheet covers the search; --peek is how much of the sheet shows before it is pulled up.
      className={`fixed inset-0 overflow-hidden bg-(--ground) text-(--ink) [--peek:10rem] ${place ? "[--dock:calc(var(--peek)-2.875rem)]" : "[--dock:1rem]"}`}
    >
      <GlobeErrorBoundary>
        <GlobeScene
          globeStyle={globeStyle}
          onStyleShown={setShownStyle}
          time={time}
          layers={layers}
          data={data}
          onLayerResult={onLayerResult}
          place={place}
          sheet={sheet}
          onPick={pickPoint}
        />
      </GlobeErrorBoundary>
      {/* On phones the search sits at the bottom, where the forecast sheet covers it. */}
      <header className="pointer-events-none absolute inset-x-4 top-4 z-10 flex items-center justify-between gap-2 sm:inset-x-6 sm:top-6 sm:items-start sm:gap-4">
        {/* As wide as the forecast panel below it. */}
        <div className="sm:pointer-events-auto sm:w-88 sm:min-w-0">
          <div className="group sm:relative sm:isolate sm:flex sm:h-11.5 sm:items-center">
            <h1 className="flex shrink-0 items-center gap-2 font-title text-[1.03125rem] font-bold whitespace-nowrap max-sm:over-globe sm:w-1/2 sm:pl-3.5">
              <Image src={icon} alt="" className="size-6.5" />
              <span className="max-[22.5rem]:sr-only">Weather Globe</span>
            </h1>
            <div className="absolute left-1/2 h-5 w-px -translate-x-1/2 bg-(--panel-border) max-sm:hidden" />
            {/* Not positioned on wide screens, so its background and results span the whole bar. */}
            <div className={`pointer-events-auto flex h-11.5 min-w-0 flex-1 items-center max-sm:fixed max-sm:inset-x-4 max-sm:bottom-(--dock) max-sm:isolate ${place ? "max-sm:hidden" : ""}`}>
              {/* A layer of its own: a blurred parent would switch off the blur of the result list. */}
              <div className="panel absolute inset-0 -z-10 rounded-full group-has-[input:focus-visible]:outline-2 group-has-[input:focus-visible]:outline-offset-2 group-has-[input:focus-visible]:outline-(--accent)" />
              <PlaceSearch onSelect={showPlace} onFocus={() => setLocationError(null)} />
              <LocateButton onStart={startLocating} onLocate={showPlace} onError={setLocationError} />
            </div>
          </div>
          {locationError && (
            <div
              role="alert"
              className="panel pointer-events-auto flex items-center gap-2 rounded-2xl py-2 pr-2 pl-4.5 text-sm max-sm:fixed max-sm:right-18 max-sm:bottom-[calc(var(--dock)+3.625rem)] max-sm:left-4 sm:mt-2"
            >
              <p className="flex-1">{locationError}</p>
              <CloseButton onClick={() => setLocationError(null)} aria-label={texts.closeMessage} className="relative shrink-0" />
            </div>
          )}
        </div>
        <div className="pointer-events-auto shrink-0">
          <StyleSwitch value={globeStyle} onChange={changeStyle} />
        </div>
      </header>
      <p className="over-globe under-sheet pointer-events-none absolute bottom-[calc(var(--dock)+3.625rem)] left-4 text-xs sm:bottom-6 sm:left-6">
        {texts.credits[shownStyle]}
        <span aria-hidden="true"> · </span>
        {/* In a new tab, so the globe keeps its place and layers. The invisible edge makes it easier to tap. */}
        <Link
          href={`/${language}/privacy`}
          target="_blank"
          className="focus-ring pointer-events-auto relative underline underline-offset-2 before:absolute before:-inset-x-2 before:-inset-y-3"
        >
          {texts.privacy}
        </Link>
      </p>
      <Legends
        layers={layers}
        units={units}
        onUnitsChange={setUnits}
        hiddenOnSmallScreens={layersOpen || place !== null || locationError !== null}
      />
      <LayerPanel
        open={layersOpen}
        onOpenChange={openLayers}
        layers={layers}
        onChange={changeLayers}
        manifest={manifest}
        step={data?.step ?? null}
        failed={manifestFailed}
        failedLayers={visibleFailures}
        onRetry={reload}
      />
      {place && coordinates && (
        <ForecastPanel
          place={place}
          title={title ?? coordinates}
          detail={place.detail || picked?.detail || (title ? coordinates : "")}
          units={units}
          onUnitsChange={setUnits}
          onClose={closePlace}
          expanded={sheetExpanded}
          onExpandedChange={expandSheet}
        />
      )}
    </main>
  );
}
