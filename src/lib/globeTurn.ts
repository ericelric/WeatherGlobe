import { Vector3 } from "three";

/** Where the camera is, seen from the center of the globe, and how far it leans away from north. */
export type View = { direction: Vector3; roll: number };
export type Point = { x: number; y: number };

const NORTH = new Vector3(0, 1, 0);
const EAST = new Vector3(1, 0, 0);

/** The directions to the right and up on a screen that has north at the top. */
function northUp(direction: Vector3) {
  const right = NORTH.clone().cross(direction);
  if (right.lengthSq() < 1e-12) right.copy(EAST);
  right.normalize();
  return { right, up: direction.clone().cross(right) };
}

/**
 * Turns the globe with the fingers, without a stop at the poles. `x` and `y` are the way across the
 * surface in radians, to the right and down, and `twist` is clockwise.
 */
export function turnView({ direction, roll }: View, { x, y }: Point, twist: number): View {
  const { right, up } = northUp(direction);
  const screenRight = right.clone().multiplyScalar(Math.cos(roll)).addScaledVector(up, Math.sin(roll));
  const screenUp = up.clone().multiplyScalar(Math.cos(roll)).addScaledVector(right, -Math.sin(roll));

  // The camera goes the opposite way, so the surface follows the fingers.
  const way = screenRight.multiplyScalar(-x).addScaledVector(screenUp, y);
  const angle = way.length();
  const next = direction.clone();
  if (angle > 0) {
    const axis = direction.clone().cross(way).normalize();
    next.applyAxisAngle(axis, angle).normalize();
    screenUp.applyAxisAngle(axis, angle);
  }
  screenUp.applyAxisAngle(next, twist);

  const after = northUp(next);
  return { direction: next, roll: Math.atan2(-screenUp.dot(after.right), screenUp.dot(after.up)) };
}

type Fingers = [Point, Point];

const middle = ([a, b]: Fingers) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const angle = ([a, b]: Fingers) => Math.atan2(b.y - a.y, b.x - a.x);

/** How two fingers moved: the way of their middle in pixels, and their clockwise twist in radians. */
export function fingerMove(from: Fingers, to: Fingers) {
  const [start, end] = [middle(from), middle(to)];
  const turned = angle(to) - angle(from);
  return {
    start,
    end,
    x: end.x - start.x,
    y: end.y - start.y,
    twist: Math.atan2(Math.sin(turned), Math.cos(turned)),
  };
}

/** The way that keeps the place below the fingers there, although the globe twists around `center`. */
export function wayAround(center: Point, start: Point, end: Point, twist: number): Point {
  const [x, y] = [start.x - center.x, start.y - center.y];
  return {
    x: end.x - center.x - (x * Math.cos(twist) - y * Math.sin(twist)),
    y: end.y - center.y - (x * Math.sin(twist) + y * Math.cos(twist)),
  };
}
