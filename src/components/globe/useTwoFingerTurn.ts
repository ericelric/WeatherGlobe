import { useThree } from "@react-three/fiber";
import { type RefObject, useEffect } from "react";
import type { PerspectiveCamera } from "three";
import { fingerMove, type Point, wayAround } from "@/lib/globeTurn";
import type { GlobeCamera } from "./GlobeCamera";
import { radiansPerPixel } from "./GlobeControls";

/** A pinch is never quite straight. Below these, two fingers only zoom. */
const MIN_WAY = 10;
const MIN_TWIST = Math.PI / 20;
/** When the globe leans less than this at the end, north returns to the top. */
const NEARLY_STRAIGHT = Math.PI / 15;

/** Two fingers turn the globe in every direction and twist it, while the controls zoom with them. */
export function useTwoFingerTurn(controlsRef: RefObject<GlobeCamera | null>, animate: boolean) {
  const events = useThree((state) => state.events.connected) as HTMLElement | undefined;
  const canvas = useThree((state) => state.gl.domElement);

  useEffect(() => {
    const element = events ?? canvas;
    const controller = new AbortController();
    const options = { capture: true, signal: controller.signal };
    const fingers = new Map<number, Point>();
    let start: [Point, Point] | null = null;
    let moving = false;
    let twisting = false;

    const pair = () => (fingers.size === 2 ? ([...fingers.values()] as [Point, Point]) : null);
    const restart = () => {
      if (moving || twisting) controlsRef.current?.straighten(animate, NEARLY_STRAIGHT);
      start = pair();
      moving = false;
      twisting = false;
    };

    /** The middle of the globe on the screen, which is moved while the forecast is open. */
    const globeCenter = (): Point => {
      const { left, top, width, height } = element.getBoundingClientRect();
      const view = (controlsRef.current?.camera as PerspectiveCamera).view;
      return { x: left + width / 2 - (view?.offsetX ?? 0), y: top + height / 2 - (view?.offsetY ?? 0) };
    };

    const onDown = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return;
      // The first finger of a new touch. One whose end was missed must not count any longer.
      if (event.isPrimary) fingers.clear();
      fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      restart();
    };
    const onMove = (event: PointerEvent) => {
      if (!fingers.has(event.pointerId)) return;
      const before = pair();
      fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      const after = pair();
      const controls = controlsRef.current;
      if (!before || !after || !start || !controls) return;

      const { start: from, end: to, x, y, twist } = fingerMove(before, after);
      if (moving || twisting) {
        const way = twisting ? wayAround(globeCenter(), from, to, twist) : { x, y };
        const scale = radiansPerPixel(controls.distance, element.clientHeight);
        controls.turn({ x: way.x * scale, y: way.y * scale }, twisting ? twist : 0);
      }
      const total = fingerMove(start, after);
      moving ||= Math.hypot(total.x, total.y) > MIN_WAY;
      twisting ||= Math.abs(total.twist) > MIN_TWIST;
    };
    const onEnd = (event: PointerEvent) => {
      if (fingers.delete(event.pointerId)) restart();
    };

    element.addEventListener("pointerdown", onDown, options);
    element.addEventListener("pointermove", onMove, options);
    element.addEventListener("pointerup", onEnd, options);
    element.addEventListener("pointercancel", onEnd, options);
    return () => controller.abort();
  }, [events, canvas, controlsRef, animate]);
}
