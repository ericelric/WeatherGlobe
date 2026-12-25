/**
 * Minimal GRIB2 reader for NOAA GFS fields: one message, a regular lat/lon grid and
 * "complex packing with spatial differencing" (data template 5.3).
 * Format reference: https://www.nco.ncep.noaa.gov/pmb/docs/grib2/grib2_doc/
 */
export type Grid = {
  width: number;
  height: number;
  /** Row by row from the north pole, each row starting at 0° and going east. */
  values: Float32Array;
};

class BitReader {
  private bytes: Uint8Array;
  private position = 0;

  constructor(bytes: Uint8Array) {
    this.bytes = bytes;
  }

  read(bits: number) {
    let value = 0;
    let remaining = bits;
    while (remaining > 0) {
      const byte = this.bytes[this.position >> 3];
      if (byte === undefined) throw new Error("GRIB data section ended early");
      const available = 8 - (this.position & 7);
      const take = Math.min(available, remaining);
      value = value * 2 ** take + ((byte >> (available - take)) & ((1 << take) - 1));
      this.position += take;
      remaining -= take;
    }
    return value;
  }

  /** GRIB stores negative numbers as a sign bit followed by the magnitude. */
  readSigned(bits: number) {
    const sign = this.read(1);
    const magnitude = this.read(bits - 1);
    return sign ? -magnitude : magnitude;
  }

  readArray(count: number, bits: number) {
    const values = Array.from({ length: count }, () => this.read(bits));
    this.position = Math.ceil(this.position / 8) * 8;
    return values;
  }
}

const signed16 = (view: DataView, offset: number) => {
  const raw = view.getUint16(offset);
  return raw & 0x8000 ? -(raw & 0x7fff) : raw;
};

function readSections(message: Uint8Array) {
  const text = (start: number, end: number) => String.fromCharCode(...message.subarray(start, end));
  if (text(0, 4) !== "GRIB" || message[7] !== 2) throw new Error("Not a GRIB2 message");

  const sections = new Map<number, Uint8Array>();
  const view = new DataView(message.buffer, message.byteOffset, message.byteLength);
  let offset = 16;
  while (text(offset, offset + 4) !== "7777") {
    if (offset + 5 > message.length) throw new Error("GRIB2 message is cut off");
    const length = view.getUint32(offset);
    sections.set(message[offset + 4], message.subarray(offset, offset + length));
    offset += length;
  }
  return (number: number) => {
    const bytes = sections.get(number);
    if (!bytes) throw new Error(`GRIB2 section ${number} is missing`);
    return { bytes, view: new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength) };
  };
}

function readGridSize({ view }: { view: DataView }) {
  const template = view.getUint16(12);
  const scanMode = view.getUint8(71);
  const firstLatitude = view.getInt32(46);
  const firstLongitude = view.getInt32(50);
  if (template !== 0 || scanMode !== 0 || firstLatitude !== 90_000_000 || firstLongitude !== 0) {
    throw new Error("Unexpected GRIB2 grid layout");
  }
  return { width: view.getUint32(30), height: view.getUint32(34) };
}

export function decodeGrib(message: Uint8Array): Grid {
  const section = readSections(message);
  const { width, height } = readGridSize(section(3));
  const { view: packing } = section(5);

  const count = packing.getUint32(5);
  const template = packing.getUint16(9);
  if (template !== 3) throw new Error(`Unsupported GRIB2 packing 5.${template}`);
  if (section(6).bytes[5] !== 255) throw new Error("GRIB2 bitmaps are not supported");
  if (packing.getUint8(22) !== 0) throw new Error("GRIB2 missing values are not supported");
  if (count !== width * height) throw new Error("GRIB2 grid size doesn't match its data");

  const reference = packing.getFloat32(11);
  const binaryScale = 2 ** signed16(packing, 15);
  const decimalScale = 10 ** signed16(packing, 17);
  const groupCount = packing.getUint32(31);
  const order = packing.getUint8(47);
  const descriptorBits = packing.getUint8(48) * 8;
  if (order !== 1 && order !== 2) throw new Error(`Unsupported GRIB2 differencing order ${order}`);

  const reader = new BitReader(section(7).bytes.subarray(5));
  const firstValues = Array.from({ length: order }, () => reader.readSigned(descriptorBits));
  const minimum = reader.readSigned(descriptorBits);

  const references = reader.readArray(groupCount, packing.getUint8(19));
  const widths = reader.readArray(groupCount, packing.getUint8(36));
  const lengths = reader.readArray(groupCount, packing.getUint8(46));
  const widthReference = packing.getUint8(35);
  const lengthReference = packing.getUint32(37);
  const lengthIncrement = packing.getUint8(41);
  const lastLength = packing.getUint32(42);

  const packed = new Float64Array(count);
  let index = 0;
  for (let group = 0; group < groupCount; group++) {
    const bits = widthReference + widths[group];
    const length =
      group === groupCount - 1 ? lastLength : lengthReference + lengths[group] * lengthIncrement;
    for (let i = 0; i < length; i++) packed[index++] = references[group] + reader.read(bits);
  }
  if (index !== count) throw new Error("GRIB2 groups don't add up to the grid size");

  for (let i = 0; i < count; i++) {
    if (i < order) packed[i] = firstValues[i];
    else if (order === 1) packed[i] += minimum + packed[i - 1];
    else packed[i] += minimum + 2 * packed[i - 1] - packed[i - 2];
  }

  return {
    width,
    height,
    values: Float32Array.from(packed, (value) => (reference + value * binaryScale) / decimalScale),
  };
}
