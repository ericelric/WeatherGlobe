import { CameraControls, CameraControlsImpl } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { type RefObject, useCallback, useEffect, useRef } from "react";
import { MathUtils, Spherical } from "three";
import { latLonToVec3 } from "@/lib/geo";
import { GlobeCamera } from "./GlobeCamera";
import { useTwoFingerTurn } from "./useTwoFingerTurn";

export const FIELD_OF_VIEW = 35;
export const MIN_DISTANCE = 1.3;
const SMOOTH_TIME = 0.25;
const FLIGHT_SMOOTH_TIME = 0.55;
const START_LATITUDE = 22;
/** Two fingers on a touchscreen need a faster zoom than a mouse wheel to follow the fingers. */
const WHEEL_ZOOM_SPEED = 0.5;
const TOUCH_ZOOM_SPEED = 1.2;
/** Limits one step of a mouse wheel with the Ctrl key, which looks like a very fast pinch. */
const MAX_PINCH_STEP = 25;
const HALF_FOV = (FIELD_OF_VIEW / 2) * (Math.PI / 180);

const { ACTION } = CameraControlsImpl;

/** Distance at which the globe and its glow fit the smaller side of the screen. */
function fitDistance(aspect: number) {
  const halfAngle = Math.min(HALF_FOV, Math.atan(Math.tan(HALF_FOV) * aspect));
  return 1.17 / Math.sin(halfAngle);
}

/** Rough longitude from the clock's UTC offset, so visitors start near home without a location prompt. */
function homeLongitude() {
  return -new Date().getTimezoneOffset() / 4;
}

/** How far a drag by one pixel turns the globe, so the surface stays under the pointer. */
export const radiansPerPixel = (distance: number, screenHeight: number) =>
  (2 * (distance - 1) * Math.tan(HALF_FOV)) / screenHeight;

/** The distance a running zoom ends at, so quick steps add up instead of starting halfway. */
export const targetDistance = (controls: CameraControls) => controls.getSpherical(new Spherical()).radius;

/** Zooms at the normal pace, also while the globe is still on its slower way to a place. */
export function zoomTo(controls: CameraControls, distance: number, animate: boolean) {
  controls.smoothTime = SMOOTH_TIME;
  void controls.dollyTo(distance, animate);
}

/**
 * Turns the globe to a place, keeping the zoom level unless a closer one is given. `straighten`
 * also brings north back to the top.
 */
export async function flyTo(
  controls: GlobeCamera,
  { lat, lon }: { lat: number; lon: number },
  { animate, maxDistance = Infinity, straighten = false }: { animate: boolean; maxDistance?: number; straighten?: boolean },
) {
  const distance = Math.min(targetDistance(controls), maxDistance);
  if (straighten) controls.straighten(animate);
  controls.smoothTime = FLIGHT_SMOOTH_TIME;
  const flight = controls.setLookAt(...latLonToVec3(lat, lon, distance), 0, 0, 0, animate);
  // Takes the short way around instead of undoing earlier turns.
  controls.normalizeRotations();
  await flight;
  controls.smoothTime = SMOOTH_TIME;
}

type Props = { controlsRef: RefObject<GlobeCamera | null>; animate: boolean };

export function GlobeControls({ controlsRef, animate }: Props) {
  const fit = fitDistance(useThree(({ size }) => size.width / size.height));
  useTwoFingerTurn(controlsRef, animate);
  const previousFit = useRef<number | null>(null);

  // Rotation speed follows the zoom level so the surface stays under the pointer while dragging.
  const matchDragToZoom = useCallback(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const speed = ((controls.distance - 1) * Math.tan(HALF_FOV)) / Math.PI;
    controls.azimuthRotateSpeed = speed;
    controls.polarRotateSpeed = speed;
  }, [controlsRef]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    if (previousFit.current === null) {
      controls.setLookAt(...latLonToVec3(START_LATITUDE, homeLongitude(), fit), 0, 0, 0, false);
    } else {
      controls.dollyTo(targetDistance(controls) * (fit / previousFit.current), false);
    }
    previousFit.current = fit;
    matchDragToZoom();
  }, [controlsRef, fit, matchDragToZoom]);

  // Browsers report a trackpad pinch as a wheel event with the Ctrl key. CameraControls would answer
  // with a slow lens zoom, which has no limits and never loads the detailed images.
  const events = useThree((state) => state.events.connected) as HTMLElement | undefined;
  const canvas = useThree((state) => state.gl.domElement);
  useEffect(() => {
    const element = events ?? canvas;
    const onWheel = (event: WheelEvent) => {
      const controls = controlsRef.current;
      if (!controls) return;
      controls.dollySpeed = WHEEL_ZOOM_SPEED;
      if (!event.ctrlKey) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const step = MathUtils.clamp(event.deltaY, -MAX_PINCH_STEP, MAX_PINCH_STEP);
      // Scales the height above the ground, so the zoom feels the same near and far.
      const height = targetDistance(controls) - 1;
      zoomTo(controls, 1 + height * Math.exp(step / 100), true);
    };
    const onPointerDown = (event: PointerEvent) => {
      const controls = controlsRef.current;
      if (controls) controls.dollySpeed = event.pointerType === "touch" ? TOUCH_ZOOM_SPEED : WHEEL_ZOOM_SPEED;
    };
    element.addEventListener("wheel", onWheel, { capture: true, passive: false });
    element.addEventListener("pointerdown", onPointerDown, { capture: true });
    return () => {
      element.removeEventListener("wheel", onWheel, { capture: true });
      element.removeEventListener("pointerdown", onPointerDown, { capture: true });
    };
  }, [events, canvas, controlsRef]);

  return (
    <CameraControls
      ref={controlsRef}
      impl={GlobeCamera}
      makeDefault
      minDistance={MIN_DISTANCE}
      maxDistance={fit * 1.5}
      smoothTime={SMOOTH_TIME}
      draggingSmoothTime={0.1}
      dollySpeed={WHEEL_ZOOM_SPEED}
      mouseButtons={{
        left: ACTION.ROTATE,
        middle: ACTION.DOLLY,
        right: ACTION.NONE,
        wheel: ACTION.DOLLY,
      }}
      touches={{ one: ACTION.TOUCH_ROTATE, two: ACTION.TOUCH_DOLLY, three: ACTION.NONE }}
      onUpdate={matchDragToZoom}
    />
  );
}
