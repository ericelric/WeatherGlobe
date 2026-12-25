import { useMemo } from "react";
import { Color, type Vector3 } from "three";
import { useMediaQuery } from "@/lib/useMediaQuery";
import type { GlobeStyle } from "../StyleSwitch";
import { cloudFragment, surfaceVertex } from "./shaders";
import { type LayerProps, useStepTextures } from "./useStepTextures";

/** Clouds step back a little so the wind streaks stay visible on top of them. */
const WITH_WIND = 0.8;
/** Over a color layer they are only a hint, so the colors still match the legend. */
const WITH_COLORS = 0.35;

/** How strongly made-up fine structure breaks up cloud edges. The data has one value about every 28 km. */
const DETAIL: Record<GlobeStyle, number> = { realistic: 0.6, minimal: 0 };

const LOOKS = {
  realistic: { day: "#ffffff", night: "#1a2233", opacity: 0.95 },
  minimalLight: { day: "#8599a8", night: "#6f8393", opacity: 0.5 },
  minimalDark: { day: "#c4d1db", night: "#8c9ba7", opacity: 0.42 },
};

type Props = LayerProps & {
  sun: Vector3;
  globeStyle: GlobeStyle;
  windVisible: boolean;
  colorsVisible: boolean;
};

export function Clouds({ sun, globeStyle, windVisible, colorsVisible, ...layer }: Props) {
  const stepUniforms = useStepTextures("clouds", layer);
  const darkScheme = useMediaQuery("(prefers-color-scheme: dark)");
  const look =
    globeStyle === "realistic" ? LOOKS.realistic : darkScheme ? LOOKS.minimalDark : LOOKS.minimalLight;

  const strength = colorsVisible ? WITH_COLORS : windVisible ? WITH_WIND : 1;

  const uniforms = useMemo(
    () =>
      stepUniforms && {
        ...stepUniforms,
        dayColor: { value: new Color(look.day) },
        nightColor: { value: new Color(look.night) },
        maxOpacity: { value: look.opacity * strength },
        detail: { value: DETAIL[globeStyle] },
        sunDirection: { value: sun },
      },
    [stepUniforms, look, strength, globeStyle, sun],
  );
  if (!uniforms) return null;

  return (
    <mesh renderOrder={3}>
      <sphereGeometry args={[1.0025, 128, 96]} />
      <shaderMaterial
        vertexShader={surfaceVertex}
        fragmentShader={cloudFragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}
