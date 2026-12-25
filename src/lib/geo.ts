import type { Language } from "./language.ts";

export type Vec3 = [x: number, y: number, z: number];

const RAD = Math.PI / 180;
const ONE_DECIMAL = { minimumFractionDigits: 1, maximumFractionDigits: 1 };

/** Matches the UV layout of three's SphereGeometry with an equirectangular texture starting at 180°W. */
export function latLonToVec3(lat: number, lon: number, radius = 1): Vec3 {
  const phi = lat * RAD;
  const lambda = lon * RAD;
  return [
    radius * Math.cos(phi) * Math.cos(lambda),
    radius * Math.sin(phi),
    -radius * Math.cos(phi) * Math.sin(lambda),
  ];
}

/**
 * Makes longitudes continuous where an outline crosses the date line, so it can be drawn on a flat map.
 * An outline that circles the globe (Antarctica) is closed along the south pole.
 */
export function unwrapRing(ring: number[][]): number[][] {
  let offset = 0;
  const result = ring.map(([lon, lat], index) => {
    if (index > 0) {
      const step = lon - ring[index - 1][0];
      if (step > 180) offset -= 360;
      else if (step < -180) offset += 360;
    }
    return [lon + offset, lat];
  });

  const first = result[0];
  const last = result[result.length - 1];
  if (Math.abs(last[0] - first[0]) > 180) result.push([last[0], -90], [first[0], -90]);
  return result;
}

export function vec3ToLatLon([x, y, z]: Vec3) {
  return {
    lat: Math.asin(y / Math.hypot(x, y, z)) / RAD,
    lon: Math.atan2(-z, x) / RAD,
  };
}

export function formatCoordinates(lat: number, lon: number, language: Language) {
  const format = (value: number, positive: string, negative: string) =>
    `${Math.abs(value).toLocaleString(language, ONE_DECIMAL)}°${value < 0 ? negative : positive}`;
  return `${format(lat, "N", "S")}, ${format(lon, language === "de" ? "O" : "E", "W")}`;
}
