import { Vector3 } from "three";

/** A second tap has to follow within this time. A single tap waits as long before it counts. */
export const DOUBLE_TAP_MS = 280;
const DOUBLE_TAP_DISTANCE = 40;
/** A double tap leaves this share of the height above the ground. */
const TAP_ZOOM = 0.5;
/** Pixels a finger slides to change that height by a factor of about 2.7. */
const SLIDE_PIXELS = 130;

export type Touch = { x: number; y: number; time: number };

export const touchDistance = (a: Omit<Touch, "time">, b: Omit<Touch, "time">) => Math.hypot(a.x - b.x, a.y - b.y);

export const isDoubleTap = (first: Touch, second: Touch) =>
  second.time - first.time < DOUBLE_TAP_MS && touchDistance(first, second) < DOUBLE_TAP_DISTANCE;

/** Camera distance after sliding down (closer) or up (farther) by some pixels. */
export const slideZoom = (height: number, pixels: number) => 1 + height * Math.exp(-pixels / SLIDE_PIXELS);

/**
 * Where a double tap takes the camera, for a globe with radius 1. `center` is the direction of the
 * camera and `point` the tapped place, which stays under the finger as far as `minDistance` allows.
 */
export function tapZoom(center: Vector3, distance: number, point: Vector3 | null, minDistance: number) {
  const height = distance - 1;
  const closer = Math.max(minDistance, 1 + height * TAP_ZOOM);
  const direction = center.clone();
  if (point) direction.lerp(point, Math.max(0, 1 - (closer - 1) / height));
  return { distance: closer, center: direction.normalize() };
}
