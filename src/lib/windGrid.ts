/**
 * Wind grids travel as gzipped bytes instead of images, because some browsers alter image
 * pixels when a page reads them back. Layout: all eastward values, then all northward values,
 * row by row from the north pole, starting at 0° and going east.
 */
export type WindGrid = {
  width: number;
  height: number;
  /** Eastward and northward speed in m/s. */
  east: Float32Array;
  north: Float32Array;
};

export const WIND_WIDTH = 360;
export const WIND_HEIGHT = 181;

/** Square-root steps keep light winds precise; the largest value is about 71 m/s. */
const SCALE = 15;

function encodeSpeed(speed: number) {
  const level = Math.round(Math.sign(speed) * Math.sqrt(Math.abs(speed)) * SCALE);
  return Math.max(-127, Math.min(127, level));
}

const decodeSpeed = (level: number) => (level * Math.abs(level)) / SCALE ** 2;

/** Stores each value as the difference from its western neighbor, which compresses better. */
export function encodeWind({ width, height, east, north }: WindGrid) {
  const bytes = new Int8Array(width * height * 2);
  [east, north].forEach((values, component) => {
    const offset = component * width * height;
    for (let i = 0; i < width * height; i++) {
      const previous = i % width === 0 ? 0 : encodeSpeed(values[i - 1]);
      bytes[offset + i] = encodeSpeed(values[i]) - previous;
    }
  });
  return bytes;
}

export function decodeWind(buffer: ArrayBuffer): WindGrid {
  const size = WIND_WIDTH * WIND_HEIGHT;
  if (buffer.byteLength !== size * 2) throw new Error("Wind data has an unexpected size");

  const levels = new Int8Array(buffer);
  const decode = (offset: number) => {
    const values = new Float32Array(size);
    let level = 0;
    for (let i = 0; i < size; i++) {
      const difference = levels[offset + i];
      // Differences can overflow a byte; shifting wraps them back into range.
      level = i % WIND_WIDTH === 0 ? difference : ((level + difference) << 24) >> 24;
      values[i] = decodeSpeed(level);
    }
    return values;
  };
  return { width: WIND_WIDTH, height: WIND_HEIGHT, east: decode(0), north: decode(size) };
}

export function blendWind(from: WindGrid, to: WindGrid, mix: number): WindGrid {
  const blend = (a: Float32Array, b: Float32Array) => a.map((value, i) => value + (b[i] - value) * mix);
  return { ...from, east: blend(from.east, to.east), north: blend(from.north, to.north) };
}
