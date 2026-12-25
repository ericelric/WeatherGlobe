import { useMemo } from "react";
import { rainRamp, snowRamp } from "./ramps";
import { precipitationFragment, surfaceVertex } from "./shaders";
import { type LayerProps, useStepTextures } from "./useStepTextures";

export function Precipitation(layer: LayerProps) {
  const stepUniforms = useStepTextures("precipitation", layer);
  const uniforms = useMemo(
    () =>
      stepUniforms && {
        ...stepUniforms,
        rainRamp: { value: rainRamp },
        snowRamp: { value: snowRamp },
        opacity: { value: 0.9 },
      },
    [stepUniforms],
  );
  if (!uniforms) return null;

  return (
    <mesh renderOrder={2}>
      <sphereGeometry args={[1.001, 128, 96]} />
      <shaderMaterial
        vertexShader={surfaceVertex}
        fragmentShader={precipitationFragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}
