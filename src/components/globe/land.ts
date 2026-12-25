import type { MultiLineString } from "geojson";
import { CanvasTexture } from "three";
import { feature, mesh } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import countriesJson from "world-atlas/countries-50m.json";
import { latLonToVec3, unwrapRing } from "@/lib/geo";

const topology = countriesJson as unknown as Topology<{
  countries: GeometryCollection;
  land: GeometryCollection;
}>;

export function createLandMask(width: number) {
  const height = width / 2;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("2D canvas is not available");

  context.fillStyle = "#000";
  context.fillRect(0, 0, width, height);
  context.fillStyle = "#fff";
  for (const { geometry } of feature(topology, topology.objects.land).features) {
    const polygons =
      geometry.type === "MultiPolygon"
        ? geometry.coordinates
        : geometry.type === "Polygon"
          ? [geometry.coordinates]
          : [];
    // Filled one by one: a single path with all outlines takes far longer to build.
    for (const polygon of polygons) {
      context.beginPath();
      for (const ring of polygon) {
        const outline = unwrapRing(ring);
        const longitudes = outline.map(([lon]) => lon);
        const west = Math.min(...longitudes);
        const east = Math.max(...longitudes);
        // Repeated one turn to each side so parts beyond the date line land on the opposite edge.
        for (const turn of [-360, 0, 360]) {
          if (east + turn < -180 || west + turn > 180) continue;
          outline.forEach(([lon, lat], index) => {
            const x = ((lon + turn + 180) / 360) * width;
            const y = ((90 - lat) / 180) * height;
            if (index === 0) context.moveTo(x, y);
            else context.lineTo(x, y);
          });
          context.closePath();
        }
      }
      context.fill("evenodd");
    }
  }

  const texture = new CanvasTexture(canvas);
  texture.anisotropy = 8;
  return texture;
}

/** Leftover seams in the source data, at the date line and the south pole, are not coastlines. */
function isMapEdge(a: number[], b: number[]) {
  const onDateLine = Math.abs(a[0]) > 179.99 && Math.abs(b[0]) > 179.99;
  const onPole = a[1] < -89.9 && b[1] < -89.9;
  return onDateLine || onPole;
}

function linePositions(lines: MultiLineString, radius: number) {
  const positions: number[] = [];
  for (const line of lines.coordinates) {
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1];
      const b = line[i];
      if (isMapEdge(a, b)) continue;
      positions.push(...latLonToVec3(a[1], a[0], radius), ...latLonToVec3(b[1], b[0], radius));
    }
  }
  return new Float32Array(positions);
}

export const createCoastlinePositions = (radius: number) =>
  linePositions(mesh(topology, topology.objects.land), radius);

/** Only the lines between two countries, without their coasts. */
export const createBorderPositions = (radius: number) =>
  linePositions(mesh(topology, topology.objects.countries, (a, b) => a !== b), radius);
