import { type MouseEvent, type PointerEvent, type RefObject, useEffect, useEffectEvent, useRef } from "react";
import { endDrag, moveDrag, type SheetDrag, startDrag } from "@/lib/sheetDrag";

/** On a button inside the sheet that does something else. */
const isAction = ({ target }: MouseEvent) => (target as Element).closest("[data-sheet-action]") !== null;

type Options = {
  /** The sheet. Its first child is the part that stays visible while the sheet is small. */
  sheetRef: RefObject<HTMLElement | null>;
  /** The scrolling part below. Pulled down from its start, it takes the sheet along. */
  detailsRef: RefObject<HTMLElement | null>;
  enabled: boolean;
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
  onClose: () => void;
};

/**
 * Makes a bottom sheet follow the finger. Returns the handlers for its top part, where a tap also
 * switches between small and open.
 */
export function useSheetDrag({ sheetRef, detailsRef, enabled, expanded, onExpandedChange, onClose }: Options) {
  const drag = useRef<SheetDrag | null>(null);
  const dragged = useRef(false);

  const start = (y: number, time: number) => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    const top = sheet.firstElementChild as HTMLElement;
    drag.current = startDrag(y, time, Math.max(0, sheet.offsetHeight - top.offsetHeight), expanded);
  };
  const move = (y: number, time: number) => {
    if (!drag.current || !sheetRef.current) return;
    drag.current = moveDrag(drag.current, y, time);
    if (!drag.current.moving) return;
    sheetRef.current.style.transition = "none";
    sheetRef.current.style.translate = `0 ${drag.current.offset}px`;
  };
  const cancel = () => {
    drag.current = null;
    // Without the inline position the sheet slides from here to where its classes put it.
    sheetRef.current?.style.removeProperty("translate");
    sheetRef.current?.style.removeProperty("transition");
  };
  const end = (time: number) => {
    const last = drag.current;
    cancel();
    if (!last?.moving) return;
    const result = endDrag(last, time);
    if (result === "closed") onClose();
    else onExpandedChange(result === "open");
  };

  const onDetailsStart = useEffectEvent((event: TouchEvent) => {
    // A second finger ends the drag.
    if (event.touches.length > 1) return cancel();
    if (detailsRef.current && detailsRef.current.scrollTop <= 0) start(event.touches[0].clientY, event.timeStamp);
  });
  const onDetailsMove = useEffectEvent((event: TouchEvent) => {
    const current = drag.current;
    if (!current) return;
    const y = event.touches[0].clientY;
    // Upwards the browser scrolls the details, and then the rest of this touch belongs to it.
    if (!current.moving && (y < current.startY || !event.cancelable)) return cancel();
    if (event.cancelable && y !== current.startY) event.preventDefault();
    move(y, event.timeStamp);
  });
  const onDetailsEnd = useEffectEvent((event: TouchEvent) => end(event.timeStamp));
  const onDetailsCancel = useEffectEvent(cancel);

  // Touch events, because the browser takes over pointer events to scroll. React's own touchmove
  // handlers can't prevent that scrolling.
  const detailsActive = enabled && expanded;
  useEffect(() => {
    const details = detailsRef.current;
    if (!detailsActive || !details) return;
    const controller = new AbortController();
    const { signal } = controller;
    details.addEventListener("touchstart", (event) => onDetailsStart(event), { signal, passive: true });
    details.addEventListener("touchmove", (event) => onDetailsMove(event), { signal, passive: false });
    details.addEventListener("touchend", (event) => onDetailsEnd(event), { signal });
    details.addEventListener("touchcancel", () => onDetailsCancel(), { signal });
    return () => controller.abort();
  }, [detailsActive, detailsRef]);

  if (!enabled) return {};
  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      dragged.current = false;
      if (!event.isPrimary || event.button !== 0) return;
      // Follows a fast mouse that leaves the sheet. The buttons would lose their click this way.
      if (!isAction(event)) event.currentTarget.setPointerCapture(event.pointerId);
      start(event.clientY, event.timeStamp);
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (!drag.current || !event.isPrimary) return;
      // The mouse was let go outside the sheet.
      if (event.buttons === 0) return cancel();
      move(event.clientY, event.timeStamp);
      if (!drag.current.moving || dragged.current) return;
      dragged.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => end(event.timeStamp),
    onPointerCancel: cancel,
    onClick: (event: MouseEvent<HTMLElement>) => {
      // The end of a drag is no tap. Clicks from the keyboard have no count, and no drag before them.
      if ((dragged.current && event.detail > 0) || isAction(event)) return;
      onExpandedChange(!expanded);
    },
  };
}
