/** Movement in pixels above which a press counts as a drag. */
const DRAG_START = 6;
/** Speed in pixels per millisecond above which the direction decides, not the position. */
const FLICK_SPEED = 0.4;
/** A finger that rested this long before lifting is not a flick. */
const REST_MS = 100;
/** How far a small sheet has to be pulled down to close it. */
const CLOSE_DISTANCE = 40;

export type SheetDrag = {
  startY: number;
  /** Where the sheet was when the drag started: 0 is fully open, `range` is small. */
  startOffset: number;
  range: number;
  offset: number;
  speed: number;
  lastY: number;
  lastTime: number;
  moving: boolean;
};

export function startDrag(y: number, time: number, range: number, expanded: boolean): SheetDrag {
  const startOffset = expanded ? 0 : range;
  return { startY: y, startOffset, range, offset: startOffset, speed: 0, lastY: y, lastTime: time, moving: false };
}

export function moveDrag(drag: SheetDrag, y: number, time: number): SheetDrag {
  const distance = y - drag.startY;
  if (!drag.moving && Math.abs(distance) < DRAG_START) return drag;
  const elapsed = time - drag.lastTime;
  return {
    ...drag,
    moving: true,
    offset: Math.max(0, drag.startOffset + distance),
    speed: elapsed > 0 ? (y - drag.lastY) / elapsed : drag.speed,
    lastY: y,
    lastTime: time,
  };
}

/** Where the sheet goes when it is let go. */
export function endDrag(drag: SheetDrag, time: number): "open" | "small" | "closed" {
  const speed = time - drag.lastTime < REST_MS ? drag.speed : 0;
  const wasSmall = drag.startOffset > 0 || drag.range === 0;
  if (wasSmall && drag.offset - drag.range > CLOSE_DISTANCE) return "closed";
  if (Math.abs(speed) > FLICK_SPEED) return speed < 0 ? "open" : "small";
  return drag.offset < drag.range / 2 ? "open" : "small";
}
