import assert from "node:assert/strict";
import { test } from "node:test";
import { endDrag, moveDrag, startDrag } from "./sheetDrag.ts";

const RANGE = 400;

/** Drags in even steps, then rests before letting go unless `rest` is 0. */
function drag({ expanded, by, ms, rest = 200 }: { expanded: boolean; by: number; ms: number; rest?: number }) {
  let state = startDrag(500, 0, RANGE, expanded);
  for (let step = 1; step <= 10; step++) state = moveDrag(state, 500 + (by * step) / 10, (ms * step) / 10);
  return endDrag(state, ms + rest);
}

test("a tiny movement is still a tap", () => {
  assert.equal(moveDrag(startDrag(500, 0, RANGE, false), 504, 20).moving, false);
  assert.equal(moveDrag(startDrag(500, 0, RANGE, false), 494, 20).moving, true);
});

test("the sheet follows the finger, but not above fully open", () => {
  assert.equal(moveDrag(startDrag(500, 0, RANGE, false), 400, 100).offset, 300);
  assert.equal(moveDrag(startDrag(500, 0, RANGE, true), 400, 100).offset, 0);
});

test("a slow drag ends at the nearer position", () => {
  assert.equal(drag({ expanded: false, by: -150, ms: 1000 }), "small");
  assert.equal(drag({ expanded: false, by: -250, ms: 1000 }), "open");
  assert.equal(drag({ expanded: true, by: 150, ms: 1000 }), "open");
  assert.equal(drag({ expanded: true, by: 250, ms: 1000 }), "small");
});

test("a short flick decides by its direction, unless the finger rests first", () => {
  assert.equal(drag({ expanded: false, by: -60, ms: 60, rest: 0 }), "open");
  assert.equal(drag({ expanded: true, by: 60, ms: 60, rest: 0 }), "small");
  assert.equal(drag({ expanded: true, by: 60, ms: 60, rest: 200 }), "open");
});

test("only a small sheet can be pulled closed", () => {
  assert.equal(drag({ expanded: false, by: 30, ms: 1000 }), "small");
  assert.equal(drag({ expanded: false, by: 60, ms: 1000 }), "closed");
  assert.equal(drag({ expanded: true, by: 450, ms: 1000 }), "small");
});
