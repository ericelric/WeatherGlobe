import { useThree } from "@react-three/fiber";
import type { RootState } from "@react-three/fiber";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { GlobeStyle } from "../StyleSwitch";

/** The panel colors change over the same time, see globals.css. */
const FADE_MS = 500;

/**
 * Fades between the globe styles: a picture of the old globe covers the canvas until the new one is
 * drawn. Returns the style to draw, which changes only after that picture was taken.
 */
export function useStyleFade(globeStyle: GlobeStyle, onStyleShown: (style: GlobeStyle) => void) {
  const [drawnStyle, setDrawnStyle] = useState(globeStyle);
  const threeRef = useRef<RootState | null>(null);
  const coverRef = useRef<HTMLDivElement>(null);
  const picture = useRef<HTMLCanvasElement | null>(null);

  useLayoutEffect(() => {
    if (globeStyle === drawnStyle) return;
    if (threeRef.current && coverRef.current) {
      const next = takePicture(threeRef.current, picture.current);
      picture.current = next;
      coverRef.current.replaceChildren(next);
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the old globe has to stay until its picture is taken
    setDrawnStyle(globeStyle);
  }, [globeStyle, drawnStyle]);

  const onDrawn = useCallback(() => {
    onStyleShown(drawnStyle);
    const old = picture.current;
    if (!old) return;
    const fade = old.animate({ opacity: [1, 0] }, { duration: FADE_MS, easing: "ease-in-out", fill: "forwards" });
    fade.onfinish = () => {
      old.remove();
      if (picture.current === old) picture.current = null;
    };
  }, [drawnStyle, onStyleShown]);

  return { drawnStyle, threeRef, coverRef, onDrawn };
}

function takePicture({ get }: RootState, unfinished: HTMLCanvasElement | null) {
  const { gl, scene, camera } = get();
  // The browser clears the canvas after showing it, so it has to be drawn again right before copying.
  gl.render(scene, camera);

  const picture = document.createElement("canvas");
  picture.width = gl.domElement.width;
  picture.height = gl.domElement.height;
  picture.className = "absolute inset-0 size-full";
  const context = picture.getContext("2d");
  if (!context) return picture;
  context.drawImage(gl.domElement, 0, 0);
  if (unfinished) {
    // Someone switched back during a fade: continue from what is on screen.
    context.globalAlpha = Number(getComputedStyle(unfinished).opacity);
    context.drawImage(unfinished, 0, 0, picture.width, picture.height);
  }
  return picture;
}

/** Reports when everything next to it has loaded and was drawn once. */
export function DrawnSignal({ onDrawn }: { onDrawn: () => void }) {
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    invalidate();
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(onDrawn);
    });
    return () => cancelAnimationFrame(frame);
  }, [invalidate, onDrawn]);

  return null;
}
