import { crc32, deflateSync } from "node:zlib";

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const FILTER_UP = 2;
const COLOR_GRAY = 0;
const COLOR_RGB = 2;

function chunk(type: string, data: Buffer) {
  const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
  const result = Buffer.alloc(body.length + 8);
  result.writeUInt32BE(data.length, 0);
  body.copy(result, 4);
  result.writeUInt32BE(crc32(body), body.length + 4);
  return result;
}

type Image = { pixels: Uint8Array; width: number; height: number };

/** 8-bit PNG: grayscale with one byte per pixel, or RGB with three. */
export function encodePng({ pixels, width, height }: Image) {
  const channels = pixels.length / (width * height);
  if (channels !== 1 && channels !== 3) throw new Error("Unexpected number of pixels");
  const rowLength = width * channels;

  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = channels === 3 ? COLOR_RGB : COLOR_GRAY;

  const rows = Buffer.alloc((rowLength + 1) * height);
  for (let y = 0; y < height; y++) {
    const start = y * (rowLength + 1);
    rows[start] = FILTER_UP;
    for (let x = 0; x < rowLength; x++) {
      const above = y > 0 ? pixels[(y - 1) * rowLength + x] : 0;
      rows[start + 1 + x] = pixels[y * rowLength + x] - above;
    }
  }

  return Buffer.concat([
    SIGNATURE,
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(rows, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
