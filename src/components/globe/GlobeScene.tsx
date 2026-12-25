import { Canvas, type ThreeEvent } from "@react-three/fiber";
import { type KeyboardEvent, lazy, Suspense, useEffect, useMemo, useRef } from "react";
import { Vector3 } from "three";
import { latLonToVec3, vec3ToLatLon } from "@/lib/geo";
import { type Place, pointPlace } from "@/lib/places";
import { subsolarPoint } from "@/lib/sun";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { useLanguage } from "../LanguageProvider";
import type { Layers } from "../LayerPanel";
import type { GlobeStyle } from "../StyleSwitch";
import { Clouds } from "./Clouds";
import type { GlobeCamera } from "./GlobeCamera";
import { FIELD_OF_VIEW, flyTo, GlobeControls, targetDistance, zoomTo } from "./GlobeControls";
import { PlaceMarker } from "./PlaceMarker";
import { Precipitation } from "./Precipitation";
import { RealisticEarth } from "./RealisticEarth";
import { Temperature } from "./Temperature";
import { useDoubleTapZoom } from "./useDoubleTapZoom";
import type { LayerProps } from "./useStepTextures";
import { DrawnSignal, useStyleFade } from "./useStyleFade";
import { type Sheet, ViewShift } from "./ViewShift";
import { Wind } from "./Wind";

const MinimalEarth = lazy(() => import("./MinimalEarth"));

const ZOOM_STEP = 0.8;
const KEY_ROTATION = Math.PI / 18;
const NAMED_PLACE_DISTANCE = 2.8;
/** Pointer movement in pixels above which a press counts as a drag. */
const CLICK_TOLERANCE = 5;

function sunDirection(time: number) {
  const { lat, lon } = subsolarPoint(new Date(time));
  return new Vector3(...latLonToVec3(lat, lon));
}

type Props = {
  globeStyle: GlobeStyle;
  /** Called when the globe is drawn in a new style and starts to fade in. */
  onStyleShown: (style: GlobeStyle) => void;
  time: number;
  layers: Layers;
  /** Null until the weather data has loaded. */
  data: Omit<LayerProps, "onResult"> | null;
  onLayerResult: LayerProps["onResult"];
  place: Place | null;
  sheet: Sheet;
  onPick: (place: Place) => void;
};

export default function GlobeScene({
  globeStyle,
  onStyleShown,
  time,
  layers,
  data,
  onLayerResult,
  place,
  sheet,
  onPick,
}: Props) {
  const { texts } = useLanguage();
  const sun = useMemo(() => sunDirection(time), [time]);
  const controlsRef = useRef<GlobeCamera | null>(null);
  const { drawnStyle, threeRef, coverRef, onDrawn } = useStyleFade(globeStyle, onStyleShown);
  const animate = !useMediaQuery("(prefers-reduced-motion: reduce)");

  useEffect(() => {
    if (!place || !controlsRef.current) return;
    void flyTo(controlsRef.current, place, {
      animate,
      maxDistance: place.name ? NAMED_PLACE_DISTANCE : undefined,
      straighten: place.name !== undefined,
    });
  }, [place, animate]);

  const { onGlobeClick, handlers: tapHandlers } = useDoubleTapZoom(controlsRef, {
    animate,
    onTap: (point) => {
      const { lat, lon } = vec3ToLatLon(point.toArray());
      onPick(pointPlace(lat, lon));
    },
  });
  const pick = (event: ThreeEvent<MouseEvent>) => {
    if (event.delta <= CLICK_TOLERANCE) onGlobeClick(event);
  };

  const zoom = (factor: number) => {
    const controls = controlsRef.current;
    if (controls) zoomTo(controls, targetDistance(controls) * factor, animate);
  };
  const rotate = (azimuth: number, polar: number) =>
    void controlsRef.current?.rotate(azimuth, polar, animate);

  const onKeyDown = (event: KeyboardEvent) => {
    const actions: Record<string, () => void> = {
      ArrowLeft: () => rotate(-KEY_ROTATION, 0),
      ArrowRight: () => rotate(KEY_ROTATION, 0),
      ArrowUp: () => rotate(0, -KEY_ROTATION),
      ArrowDown: () => rotate(0, KEY_ROTATION),
      "+": () => zoom(ZOOM_STEP),
      "=": () => zoom(ZOOM_STEP),
      "-": () => zoom(1 / ZOOM_STEP),
    };
    const action = actions[event.key];
    if (!action || event.metaKey || event.ctrlKey || event.altKey) return;
    event.preventDefault();
    action();
  };

  return (
    <>
      <div
        role="group"
        aria-label={texts.globeHelp}
        tabIndex={0}
        onKeyDown={onKeyDown}
        {...tapHandlers}
        className="absolute inset-0 cursor-grab outline-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-(--accent)"
      >
        <Canvas
          flat
          frameloop="demand"
          dpr={[1, 2]}
          camera={{ fov: FIELD_OF_VIEW, near: 0.05, far: 200 }}
          onCreated={(state) => {
            threeRef.current = state;
          }}
        >
          <GlobeControls controlsRef={controlsRef} animate={animate} />
          <ViewShift sheet={sheet} animate={animate} />
          <mesh onClick={pick}>
            <sphereGeometry args={[1, 64, 48]} />
            <meshBasicMaterial colorWrite={false} depthWrite={false} />
          </mesh>
          {data && layers.temperature && (
            <Temperature {...data} globeStyle={drawnStyle} onResult={onLayerResult} />
          )}
          {data && layers.precipitation && <Precipitation {...data} onResult={onLayerResult} />}
          {data && layers.clouds && (
            <Clouds
              {...data}
              sun={sun}
              globeStyle={drawnStyle}
              windVisible={layers.wind}
              colorsVisible={layers.temperature || layers.precipitation}
              onResult={onLayerResult}
            />
          )}
          {data && layers.wind && (
            <Wind {...data} globeStyle={drawnStyle} animate={animate} onResult={onLayerResult} />
          )}
          {place && <PlaceMarker place={place} />}
          <Suspense fallback={null}>
            {drawnStyle === "realistic" ? (
              <RealisticEarth sun={sun} />
            ) : (
              <MinimalEarth sun={sun} temperatureVisible={layers.temperature} />
            )}
            <DrawnSignal key={drawnStyle} onDrawn={onDrawn} />
          </Suspense>
        </Canvas>
        <div ref={coverRef} className="pointer-events-none absolute inset-0" />
      </div>
      {/* On phones people pinch or double-tap instead. */}
      <div className="panel absolute right-6 bottom-6 flex flex-col overflow-hidden rounded-xl phone:hidden">
        <button type="button" aria-label={texts.zoomIn} onClick={() => zoom(ZOOM_STEP)} className="panel-button">
          +
        </button>
        <button type="button" aria-label={texts.zoomOut} onClick={() => zoom(1 / ZOOM_STEP)} className="panel-button">
          −
        </button>
      </div>
    </>
  );
}
