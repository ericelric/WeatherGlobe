import assert from "node:assert/strict";
import { test } from "node:test";
import { Vector3 } from "three";
import { fingerMove, turnView, type View, wayAround } from "./globeTurn.ts";

const equator: View = { direction: new Vector3(0, 0, 1), roll: 0 };
const close = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} ≠ ${expected}`);

test("the surface follows the fingers", () => {
  const right = turnView(equator, { x: 0.2, y: 0 }, 0);
  close(right.direction.x, -Math.sin(0.2));
  close(right.roll, 0);
  close(turnView(equator, { x: 0, y: 0.2 }, 0).direction.y, Math.sin(0.2));
});

test("the globe turns on beyond a pole, where north is at the bottom", () => {
  const { direction, roll } = turnView(equator, { x: 0, y: 2 }, 0);
  close(direction.y, Math.sin(2));
  close(direction.z, Math.cos(2));
  close(Math.abs(roll), Math.PI);
});

test("small steps across a pole add up without a jump", () => {
  let view = equator;
  for (let step = 0; step < 100; step++) view = turnView(view, { x: 0.001, y: 0.03 }, 0);
  const back = turnView(view, { x: -0.1, y: -3 }, 0);
  assert.ok(back.direction.distanceTo(equator.direction) < 0.01);
});

test("a twist leans the camera the other way and back", () => {
  const twisted = turnView(equator, { x: 0, y: 0 }, 0.5);
  close(twisted.roll, 0.5);
  assert.deepEqual(twisted.direction, equator.direction);
  close(turnView(twisted, { x: 0, y: 0 }, -0.5).roll, 0);
});

test("dragging follows the screen while the globe is twisted", () => {
  const { direction } = turnView({ ...equator, roll: Math.PI / 2 }, { x: 0.2, y: 0 }, 0);
  close(direction.y, -Math.sin(0.2));
});

test("two fingers are read as a way and a twist", () => {
  const move = fingerMove([{ x: 0, y: 0 }, { x: 10, y: 0 }], [{ x: 5, y: -5 }, { x: 5, y: 5 }]);
  close(move.x, 0);
  close(move.y, 0);
  close(move.twist, Math.PI / 2);
  // Across the point where the angle starts again.
  close(fingerMove([{ x: 0, y: 0 }, { x: -10, y: 1 }], [{ x: 0, y: 0 }, { x: -10, y: -1 }]).twist, 2 * Math.atan(0.1));
});

test("a twist around a point off the center moves the globe so that the point stays", () => {
  const point = { x: 30, y: 0 };
  const way = wayAround({ x: 0, y: 0 }, point, point, Math.PI / 2);
  close(way.x, 30);
  close(way.y, -30);
});
