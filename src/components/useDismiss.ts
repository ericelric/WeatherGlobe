import { type RefObject, useEffect } from "react";

/** Movement in pixels up to which a press still is a tap. */
const TAP_TOLERANCE = 8;

/**
 * Calls `onDismiss` for the Escape key and for taps outside `insideRef` while `active`. Dragging or
 * pinching the globe doesn't count. `insideRef` starts with the button that opens and closes it.
 */
export function useDismiss(insideRef: RefObject<HTMLElement | null>, active: boolean, onDismiss: () => void) {
  useEffect(() => {
    if (!active) return;
    let start: { x: number; y: number } | null = null;

    const onPointerDown = (event: PointerEvent) => {
      start = { x: event.clientX, y: event.clientY };
    };
    const onClick = (event: MouseEvent) => {
      const moved = start ? Math.hypot(event.clientX - start.x, event.clientY - start.y) : 0;
      start = null;
      const target = event.target as Element;
      if (insideRef.current?.contains(target) || moved > TAP_TOLERANCE) return;
      // Tells the globe that this tap is used up, so it doesn't also pick a place.
      if (target instanceof HTMLCanvasElement) event.preventDefault();
      onDismiss();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const inside = insideRef.current;
      if (inside?.contains(document.activeElement)) inside.querySelector("button")?.focus();
      onDismiss();
    };

    const controller = new AbortController();
    const options = { capture: true, signal: controller.signal };
    document.addEventListener("pointerdown", onPointerDown, options);
    document.addEventListener("click", onClick, options);
    document.addEventListener("keydown", onKeyDown, options);
    return () => controller.abort();
  }, [insideRef, active, onDismiss]);
}
