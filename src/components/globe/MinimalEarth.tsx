import { useEffect, useMemo } from "react";
import { Color, Vector3 } from "three";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { createBorderPositions, createCoastlinePositions, createLandMask } from "./land";
import { MapLines } from "./MapLines";
import { minimalFragment, surfaceVertex } from "./shaders";

const PALETTES = {
  light: { background: "#eef1f3", sea: "#d5dee4", land: "#fbfbf9", line: "#3a4b57", shade: "#5d7385", strength: 0.26 },
  dark: { background: "#11161b", sea: "#1b242c", land: "#35424d", line: "#b4c4cf", shade: "#070a0d", strength: 0.45 },
};

/** Light lines would get lost on the bright temperature colors. */
const LINES_ON_COLORS = "#1f2b34";
const LINE_RADIUS = 1.0015;

type Props = { sun: Vector3; temperatureVisible: boolean };

export default function MinimalEarth({ sun, temperatureVisible }: Props) {
  const palette = useMediaQuery("(prefers-color-scheme: dark)") ? PALETTES.dark : PALETTES.light;
  const maskWidth = useMediaQuery("(max-width: 768px)") ? 2048 : 4096;
  const mask = useMemo(() => createLandMask(maskWidth), [maskWidth]);
  const coastlines = useMemo(() => createCoastlinePositions(LINE_RADIUS), []);
  const borders = useMemo(() => createBorderPositions(LINE_RADIUS), []);
  const lineColor = temperatureVisible ? LINES_ON_COLORS : palette.line;
  useEffect(() => () => mask.dispose(), [mask]);

  const uniforms = useMemo(
    () => ({
      landMask: { value: mask },
      landColor: { value: new Color(palette.land) },
      seaColor: { value: new Color(palette.sea) },
      shadeColor: { value: new Color(palette.shade) },
      shadeStrength: { value: palette.strength },
      sunDirection: { value: sun },
    }),
    [mask, palette, sun],
  );

  return (
    <>
      <color attach="background" args={[palette.background]} />
      <mesh>
        <sphereGeometry args={[1, 128, 96]} />
        <shaderMaterial
          vertexShader={surfaceVertex}
          fragmentShader={minimalFragment}
          uniforms={uniforms}
        />
      </mesh>
      <MapLines positions={borders} color={lineColor} width={0.9} opacity={0.5} />
      <MapLines positions={coastlines} color={lineColor} width={1.1} />
    </>
  );
}
