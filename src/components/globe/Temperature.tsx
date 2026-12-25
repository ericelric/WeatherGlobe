import { useMemo } from "react";
import { Vector2 } from "three";
import { TEMPERATURE_BYTES, TEMPERATURE_COLOR_RANGE } from "@/lib/colorScales";
import type { GlobeStyle } from "../StyleSwitch";
import { temperatureRamp } from "./ramps";
import { surfaceVertex, temperatureFragment } from "./shaders";
import { type LayerProps, useStepTextures } from "./useStepTextures";

/** Denser over the photo, whose dark oceans would otherwise shift the colors away from the legend. */
const OPACITY: Record<GlobeStyle, number> = { realistic: 0.86, minimal: 0.8 };

export function Temperature({ globeStyle, ...layer }: LayerProps & { globeStyle: GlobeStyle }) {
  const stepUniforms = useStepTextures("temperature", layer);
  const uniforms = useMemo(
    () =>
      stepUniforms && {
        ...stepUniforms,
        byteScale: { value: new Vector2(TEMPERATURE_BYTES.min, TEMPERATURE_BYTES.step * 255) },
        colorRange: { value: new Vector2(TEMPERATURE_COLOR_RANGE.min, TEMPERATURE_COLOR_RANGE.max) },
        ramp: { value: temperatureRamp },
        opacity: { value: OPACITY[globeStyle] },
      },
    [stepUniforms, globeStyle],
  );
  if (!uniforms) return null;

  return (
    <mesh renderOrder={1}>
      <sphereGeometry args={[1.0006, 128, 96]} />
      <shaderMaterial
        vertexShader={surfaceVertex}
        fragmentShader={temperatureFragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}
