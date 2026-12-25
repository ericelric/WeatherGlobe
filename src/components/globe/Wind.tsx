import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Color,
  DataTexture,
  DoubleSide,
  FloatType,
  type InstancedBufferGeometry,
  RGBAFormat,
  type ShaderMaterial,
  Vector2,
} from "three";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { blendWind, decodeWind, type WindGrid } from "@/lib/windGrid";
import { PATH_POINTS, traceWindPaths } from "@/lib/windPaths";
import type { GlobeStyle } from "../StyleSwitch";
import { FIELD_OF_VIEW } from "./GlobeControls";
import { windFragment, windVertex } from "./shaders";
import type { LayerProps } from "./useStepTextures";

const LOOKS = {
  realistic: { line: "#ffffff", edge: "#0a1a30", edgeOpacity: 0.75 },
  minimalLight: { line: "#22394a", edge: "#ffffff", edgeOpacity: 0.35 },
  minimalDark: { line: "#ffffff", edge: "#0b1218", edgeOpacity: 0.4 },
};

const PATHS = { large: 8000, small: 3500 };
const TRAIL_POINTS = 14;
/** Seconds a streak needs for one path, and the share of the path it covers, at REFERENCE_SCALE. */
const PATH_SECONDS = 7;
const TRAIL_SHARE = 0.32;
/** Screen pixels per radian of globe surface at which the values above apply. */
const REFERENCE_SCALE = 400;
/** The paths are recalculated this many times between two model steps, about every 20 minutes. */
const BLEND_STAGES = 9;

/** A strip of quads: x runs from tail (0) to head (1), y across the line (-1 to 1). */
const STRIP_POSITIONS = new Float32Array(
  Array.from({ length: TRAIL_POINTS }, (_, i) => {
    const along = i / (TRAIL_POINTS - 1);
    return [along, -1, 0, along, 1, 0];
  }).flat(),
);
const STRIP_INDEX = new Uint16Array(
  Array.from({ length: TRAIL_POINTS - 1 }, (_, i) => {
    const a = i * 2;
    return [a, a + 1, a + 2, a + 2, a + 1, a + 3];
  }).flat(),
);

async function loadWind(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal });
  if (!response.ok || !response.body) throw new Error(`Wind data failed with status ${response.status}`);
  const unzipped = response.body.pipeThrough(new DecompressionStream("gzip"));
  return decodeWind(await new Response(unzipped).arrayBuffer());
}

function useWindGrids({ manifest, step, onResult }: LayerProps) {
  const [grids, setGrids] = useState<{ from: WindGrid; to: WindGrid } | null>(null);
  const fromUrl = step.from.wind;
  const toUrl = step.to.wind;

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([loadWind(fromUrl, controller.signal), loadWind(toUrl, controller.signal)]).then(
      ([from, to]) => {
        if (controller.signal.aborted) return;
        setGrids({ from, to });
        onResult("wind", true);
      },
      () => {
        if (!controller.signal.aborted) onResult("wind", false);
      },
    );
    return () => controller.abort();
    // A new manifest can bring newer data under the same file names.
  }, [manifest, fromUrl, toUrl, onResult]);

  return grids;
}

type Props = LayerProps & {
  globeStyle: GlobeStyle;
  /** Without animation the streaks stand still and still show the direction. */
  animate: boolean;
};

export function Wind({ globeStyle, animate, ...layer }: Props) {
  const geometry = useRef<InstancedBufferGeometry>(null);
  const material = useRef<ShaderMaterial>(null);
  const grids = useWindGrids(layer);
  const count = useMediaQuery("(max-width: 768px)") ? PATHS.small : PATHS.large;
  const darkScheme = useMediaQuery("(prefers-color-scheme: dark)");
  const look =
    globeStyle === "realistic" ? LOOKS.realistic : darkScheme ? LOOKS.minimalDark : LOOKS.minimalLight;

  const mix = Math.round(layer.step.mix * BLEND_STAGES) / BLEND_STAGES;
  const paths = useMemo(() => {
    if (!grids) return null;
    const points = traceWindPaths(blendWind(grids.from, grids.to, mix), count);
    const texture = new DataTexture(points, PATH_POINTS, count, RGBAFormat, FloatType);
    texture.needsUpdate = true;
    return texture;
  }, [grids, mix, count]);
  useEffect(() => () => paths?.dispose(), [paths]);

  const uniforms = useMemo(
    () => ({
      paths: { value: paths },
      cycles: { value: 0 },
      trail: { value: TRAIL_SHARE },
      lineWidth: { value: 4.4 },
      screenSize: { value: new Vector2(1, 1) },
      lineColor: { value: new Color() },
      edgeColor: { value: new Color() },
      edgeOpacity: { value: 0 },
    }),
    [paths],
  );

  useFrame(({ camera, size, invalidate }, delta) => {
    if (!material.current || !geometry.current) return;
    const values = material.current.uniforms;
    const halfFov = (FIELD_OF_VIEW / 2) * (Math.PI / 180);
    const pixelsPerRadian = size.height / (2 * Math.tan(halfFov) * (camera.position.length() - 1));
    // Zoomed in, a streak covers less of the globe, so it looks equally long and fast on screen.
    const scale = Math.min(REFERENCE_SCALE / pixelsPerRadian, 1.5);

    values.trail.value = TRAIL_SHARE * scale;
    values.screenSize.value.set(size.width, size.height);
    values.lineColor.value.set(look.line);
    values.edgeColor.value.set(look.edge);
    values.edgeOpacity.value = look.edgeOpacity;
    geometry.current.instanceCount = Math.round(count * Math.min(1, 0.6 / scale));

    if (animate) {
      values.cycles.value += (Math.min(delta, 0.1) / PATH_SECONDS) * scale;
      invalidate();
    }
  });

  if (!paths) return null;
  return (
    <mesh frustumCulled={false} renderOrder={5}>
      <instancedBufferGeometry ref={geometry} instanceCount={0}>
        <bufferAttribute attach="attributes-position" args={[STRIP_POSITIONS, 3]} />
        <bufferAttribute attach="index" args={[STRIP_INDEX, 1]} />
      </instancedBufferGeometry>
      <shaderMaterial
        ref={material}
        vertexShader={windVertex}
        fragmentShader={windFragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        side={DoubleSide}
      />
    </mesh>
  );
}
