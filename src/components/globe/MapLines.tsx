import { useEffect, useMemo } from "react";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";

type Props = {
  /** Start and end point of each segment. */
  positions: Float32Array;
  color: string;
  /** In pixels. */
  width: number;
  opacity?: number;
};

/** Drawn above the clouds and color layers, so the map stays recognizable under them. */
export function MapLines({ positions, color, width, opacity = 1 }: Props) {
  const lines = useMemo(() => {
    const geometry = new LineSegmentsGeometry().setPositions(positions);
    const material = new LineMaterial({
      color,
      linewidth: width,
      opacity,
      // Only transparent objects are sorted together with the weather layers.
      transparent: true,
      depthWrite: false,
    });
    return new LineSegments2(geometry, material);
  }, [positions, color, width, opacity]);
  useEffect(
    () => () => {
      lines.geometry.dispose();
      lines.material.dispose();
    },
    [lines],
  );

  return <primitive object={lines} renderOrder={4} />;
}
