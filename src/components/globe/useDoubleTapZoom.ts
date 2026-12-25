import type { CameraControls } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { type MouseEvent, type PointerEvent, type RefObject, useEffect, useRef } from "react";
import { Vector3 } from "three";
import { vec3ToLatLon } from "@/lib/geo";
import { DOUBLE_TAP_MS, isDoubleTap, slideZoom, tapZoom, type Touch, touchDistance } from "@/lib/tapZoom";
import { flyTo, MIN_DISTANCE, targetDistance, zoomTo } from "./GlobeControls";

/** Movement in pixels up to which a touch still is a tap. */
const TAP_TOLERANCE = 8;

type Tap = Touch & {
  /** Where it hit the globe. */
  point: Vector3 | null;
  timer?: ReturnType<typeof setTimeout>;
};
type Slide = Touch & { pointerId: number; height: number; point: Vector3 | null; moving: boolean };

/**
 * Zoom with one finger on touchscreens: a double tap zooms in, and sliding the finger after the
 * second tap zooms in (down) or out (up). The handlers belong on an element around the canvas and
 * keep these touches away from the globe's own controls.
 */
export function useDoubleTapZoom(
  controlsRef: RefObject<CameraControls | null>,
  { animate, onTap }: { animate: boolean; onTap: (point: Vector3) => void },
) {
  const isTouch = useRef(false);
  const down = useRef<Touch | null>(null);
  const firstTap = useRef<Tap | null>(null);
  const slide = useRef<Slide | null>(null);
  const ignoreClick = useRef(false);

  const takeFirstTap = () => {
    const tap = firstTap.current;
    firstTap.current = null;
    clearTimeout(tap?.timer);
    return tap;
  };
  useEffect(() => () => clearTimeout(firstTap.current?.timer), []);

  const zoomIn = (point: Vector3 | null) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const direction = controls.getPosition(new Vector3()).normalize();
    const { center, distance } = tapZoom(direction, targetDistance(controls), point, MIN_DISTANCE);
    void flyTo(controls, vec3ToLatLon(center.toArray()), { animate, maxDistance: distance });
  };

  return {
    /**
     * For clicks on the globe. Touches wait until it is clear that no second tap follows. A click
     * that already closed something else can only start a double tap.
     */
    onGlobeClick: ({ point, nativeEvent }: ThreeEvent<globalThis.MouseEvent>) => {
      const usedUp = nativeEvent.defaultPrevented;
      const tap = firstTap.current;
      if (!isTouch.current || !tap) {
        if (!usedUp) onTap(point);
        return;
      }
      tap.point = point.clone();
      if (usedUp) return;
      tap.timer = setTimeout(() => {
        firstTap.current = null;
        onTap(point);
      }, DOUBLE_TAP_MS);
    },
    handlers: {
      onPointerDownCapture: (event: PointerEvent) => {
        isTouch.current = event.pointerType === "touch";
        if (slide.current) return event.stopPropagation();
        ignoreClick.current = false;
        down.current = null;
        const tap = takeFirstTap();
        // A second finger starts a pinch.
        if (!isTouch.current || !event.isPrimary) return;

        const touch = { x: event.clientX, y: event.clientY, time: event.timeStamp };
        if (!tap || !isDoubleTap(tap, touch) || !controlsRef.current) {
          down.current = touch;
          return;
        }
        event.stopPropagation();
        ignoreClick.current = true;
        slide.current = {
          ...touch,
          pointerId: event.pointerId,
          height: targetDistance(controlsRef.current) - 1,
          point: tap.point,
          moving: false,
        };
      },
      onPointerMoveCapture: (event: PointerEvent) => {
        const current = slide.current;
        if (!current) return;
        event.stopPropagation();
        if (event.pointerId !== current.pointerId) return;
        const distance = event.clientY - current.y;
        if (!current.moving && Math.abs(distance) < TAP_TOLERANCE) return;
        current.moving = true;
        if (controlsRef.current) zoomTo(controlsRef.current, slideZoom(current.height, distance), animate);
      },
      onPointerUpCapture: (event: PointerEvent) => {
        const current = slide.current;
        if (current) {
          event.stopPropagation();
          if (event.pointerId !== current.pointerId) return;
          slide.current = null;
          if (!current.moving) zoomIn(current.point);
          return;
        }
        const start = down.current;
        down.current = null;
        if (!start || touchDistance({ x: event.clientX, y: event.clientY }, start) > TAP_TOLERANCE) return;
        if (event.timeStamp - start.time > DOUBLE_TAP_MS) return;
        firstTap.current = { ...start, time: event.timeStamp, point: null };
      },
      onPointerCancelCapture: () => {
        slide.current = null;
        down.current = null;
      },
      onClickCapture: (event: MouseEvent) => {
        if (ignoreClick.current) event.stopPropagation();
      },
    },
  };
}
