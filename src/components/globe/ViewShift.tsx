import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { MathUtils } from "three";
import { remInPixels } from "@/lib/rem";

/** The forecast on phones: closed, small, or pulled up. */
export type Sheet = "closed" | "peek" | "full";

/** In rem. These follow the panel sizes in WeatherGlobe and ForecastPanel. */
const WIDE_LAYOUT = 40;
const PANEL_WIDTH = 23.5;
const PHONE_HEADER = 4.375;
const PEEK_HEIGHT = 10;
const FULL_HEIGHT = 39;
/** A pulled up sheet always leaves this much of the globe and the header free. */
const FULL_MARGIN = 10;

/** How far to move the globe. All sizes are in rem. */
function targetShift(width: number, height: number, sheet: Sheet) {
  if (sheet === "closed") return { x: 0, y: 0 };
  if (width >= WIDE_LAYOUT) return { x: -PANEL_WIDTH / 2, y: 0 };
  const covered = sheet === "full" ? Math.min(FULL_HEIGHT, height - FULL_MARGIN) : PEEK_HEIGHT;
  const visibleCenter = (PHONE_HEADER + height - covered) / 2;
  return { x: 0, y: height / 2 - visibleCenter };
}

/** Moves the globe to the middle of the space that the forecast panel leaves free. */
export function ViewShift({ sheet, animate }: { sheet: Sheet; animate: boolean }) {
  const { width, height } = useThree(({ size }) => size);
  const invalidate = useThree((state) => state.invalidate);
  const shift = useRef({ x: 0, y: 0 });

  useEffect(() => invalidate(), [invalidate, sheet, width, height]);

  useFrame(({ camera }, delta) => {
    if (!("setViewOffset" in camera)) return;
    const rem = remInPixels();
    const target = targetShift(width / rem, height / rem, sheet);
    target.x *= rem;
    target.y *= rem;
    const current = shift.current;
    const step = Math.min(delta, 0.05);
    current.x = animate ? MathUtils.damp(current.x, target.x, 7, step) : target.x;
    current.y = animate ? MathUtils.damp(current.y, target.y, 7, step) : target.y;

    if (Math.hypot(target.x - current.x, target.y - current.y) < 0.3) Object.assign(current, target);
    else invalidate();
    camera.setViewOffset(width, height, current.x, current.y, width, height);
  });

  return null;
}
