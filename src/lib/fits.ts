/**
 * A deliberately small FITS reader/writer covering 2-D images: primary HDU or first
 * IMAGE extension, BITPIX 8/16/32/-32/-64, BSCALE/BZERO/BLANK and TAN/linear WCS.
 * Compressed (tiled) images and tables are reported as unsupported.
 */
export type Bitpix = 8 | 16 | 32 | -32 | -64;
export type CardValue = string | number | boolean;
export type FitsHeader = Map<string, CardValue>;

export interface FitsImage {
  header: FitsHeader;
  /** Raw 80-character header records of the displayed HDU. */
  cards: string[];
  width: number;
  height: number;
  bitpix: Bitpix;
  /** Physical values, row 0 at the bottom of the sky image. */
  data: Float32Array;
  /** Number of further planes in a data cube that are not shown. */
  extraPlanes: number;
}

const BLOCK = 2880;
export const MAX_PIXELS = 36_000_000;

function parseValue(raw: string): CardValue {
  const text = raw.trim();
  if (text.startsWith("'")) {
    let out = '';
    for (let i = 1; i < text.length; i++) {
      if (text[i] === "'") {
        if (text[i + 1] === "'") { out += "'"; i++; continue; }
        break;
      }
      out += text[i];
    }
    return out.trimEnd();
  }
  const bare = text.split('/')[0]!.trim();
  if (bare === 'T') return true;
  if (bare === 'F') return false;
  const n = Number(bare.replace(/D/i, 'E'));
  return bare !== '' && Number.isFinite(n) ? n : bare;
}

function readHeader(bytes: Uint8Array, offset: number) {
  const header: FitsHeader = new Map();
  const cards: string[] = [];
  const decoder = new TextDecoder('ascii');
  for (let block = offset; block + BLOCK <= bytes.length; block += BLOCK) {
    for (let i = 0; i < BLOCK; i += 80) {
      const card = decoder.decode(bytes.subarray(block + i, block + i + 80));
      const key = card.slice(0, 8).trim();
      if (key === 'END') return { header, cards, dataStart: block + BLOCK };
      if (!key && !card.trim()) continue;
      cards.push(card.trimEnd());
      if (card.slice(8, 10) === '= ') header.set(key, parseValue(card.slice(10)));
    }
  }
  throw new Error('FITS file is truncated: the header has no END record.');
}

const num = (h: FitsHeader, key: string, fallback: number): number => {
  const v = h.get(key);
  return typeof v === 'number' ? v : fallback;
};

export function parseFits(buffer: ArrayBufferLike): FitsImage {
  const bytes = new Uint8Array(buffer);
  if (bytes.length < BLOCK) throw new Error('File is too small to be a FITS file (minimum 2880 bytes).');
  if (new TextDecoder('ascii').decode(bytes.subarray(0, 8)).trim() !== 'SIMPLE') {
    throw new Error('Not a FITS file: the first header record is not SIMPLE.');
  }

  let offset = 0;
  while (offset + BLOCK <= bytes.length) {
    const { header, cards, dataStart } = readHeader(bytes, offset);
    const naxis = num(header, 'NAXIS', 0);
    const axes = Array.from({ length: naxis }, (_, i) => num(header, `NAXIS${i + 1}`, 0));
    const bitpix = num(header, 'BITPIX', 8) as Bitpix;
    if (![8, 16, 32, -32, -64].includes(bitpix)) throw new Error(`Unsupported BITPIX value ${bitpix}.`);
    const bytesPerPixel = Math.abs(bitpix) / 8;
    const count = naxis === 0 ? 0 : axes.reduce((a, b) => a * b, 1);
    const dataBytes = (count + num(header, 'PCOUNT', 0)) * bytesPerPixel * num(header, 'GCOUNT', 1);
    const extension = header.get('XTENSION');
    const isImage = extension === undefined || extension === 'IMAGE';

    if (isImage && naxis >= 2 && count > 0) {
      const width = axes[0]!, height = axes[1]!;
      const pixels = width * height;
      if (pixels > MAX_PIXELS) throw new Error(`Image is ${width} × ${height}; the viewer is limited to 36 megapixels.`);
      if (dataStart + pixels * bytesPerPixel > bytes.length) throw new Error('FITS file is truncated: pixel data ends early.');
      const view = new DataView(bytes.buffer, bytes.byteOffset + dataStart, pixels * bytesPerPixel);
      const scale = num(header, 'BSCALE', 1), zero = num(header, 'BZERO', 0);
      const blank = header.get('BLANK');
      const data = new Float32Array(pixels);
      for (let i = 0; i < pixels; i++) {
        const at = i * bytesPerPixel;
        const raw =
          bitpix === 8 ? view.getUint8(at)
          : bitpix === 16 ? view.getInt16(at)
          : bitpix === 32 ? view.getInt32(at)
          : bitpix === -32 ? view.getFloat32(at)
          : view.getFloat64(at);
        data[i] = bitpix > 0 && raw === blank ? NaN : raw * scale + zero;
      }
      return { header, cards, width, height, bitpix, data, extraPlanes: count / pixels - 1 };
    }
    offset = dataStart + Math.ceil(dataBytes / BLOCK) * BLOCK;
  }
  throw new Error('No uncompressed 2-D image found. Tables and tile-compressed images are not supported.');
}

export interface EncodeOptions {
  width: number;
  height: number;
  data: Float32Array;
  bitpix: Bitpix;
  cards?: [string, CardValue][];
  /** Write an IMAGE extension HDU instead of a primary HDU. */
  extension?: boolean;
}

function formatCard(key: string, value: CardValue): string {
  const v =
    typeof value === 'string' ? `'${value.replace(/'/g, "''").padEnd(8)}'`
    : typeof value === 'boolean' ? (value ? 'T' : 'F').padStart(20)
    : String(value).toUpperCase().padStart(20);
  return `${key.padEnd(8)}= ${v}`.padEnd(80).slice(0, 80);
}

export function encodeFits({ width, height, data, bitpix, cards = [], extension = false }: EncodeOptions): ArrayBuffer {
  const empty = width === 0 || height === 0;
  const records = [
    extension ? formatCard('XTENSION', 'IMAGE') : formatCard('SIMPLE', true),
    formatCard('BITPIX', bitpix),
    formatCard('NAXIS', empty ? 0 : 2),
    ...(empty ? [] : [formatCard('NAXIS1', width), formatCard('NAXIS2', height)]),
    ...(extension ? [formatCard('PCOUNT', 0), formatCard('GCOUNT', 1)] : []),
    ...cards.map(([k, v]) => formatCard(k, v)),
    'END'.padEnd(80),
  ].join('');
  const headerLength = Math.ceil(records.length / BLOCK) * BLOCK;
  const bytesPerPixel = Math.abs(bitpix) / 8;
  const pixels = empty ? 0 : width * height;
  const total = headerLength + Math.ceil((pixels * bytesPerPixel) / BLOCK) * BLOCK;
  const out = new Uint8Array(total);
  out.fill(32, 0, headerLength);
  for (let i = 0; i < records.length; i++) out[i] = records.charCodeAt(i);
  const view = new DataView(out.buffer, headerLength);
  for (let i = 0; i < pixels; i++) {
    const at = i * bytesPerPixel, v = data[i]!;
    if (bitpix === 8) view.setUint8(at, v);
    else if (bitpix === 16) view.setInt16(at, v);
    else if (bitpix === 32) view.setInt32(at, v);
    else if (bitpix === -32) view.setFloat32(at, v);
    else view.setFloat64(at, v);
  }
  return out.buffer;
}

/** World coordinates (degrees) of a zero-based pixel, for TAN or small-field linear WCS. */
export function pixelToWorld(header: FitsHeader, x: number, y: number): { ra: number; dec: number } | null {
  const get = (k: string) => (typeof header.get(k) === 'number' ? (header.get(k) as number) : null);
  const crval1 = get('CRVAL1'), crval2 = get('CRVAL2'), crpix1 = get('CRPIX1'), crpix2 = get('CRPIX2');
  if (crval1 === null || crval2 === null || crpix1 === null || crpix2 === null) return null;
  if (!String(header.get('CTYPE1') ?? '').startsWith('RA')) return null;
  const hasCd = get('CD1_1') !== null || get('CD2_2') !== null;
  const dx = x + 1 - crpix1, dy = y + 1 - crpix2;
  let xi: number, eta: number;
  if (hasCd) {
    xi = (get('CD1_1') ?? 0) * dx + (get('CD1_2') ?? 0) * dy;
    eta = (get('CD2_1') ?? 0) * dx + (get('CD2_2') ?? 0) * dy;
  } else {
    const d1 = get('CDELT1'), d2 = get('CDELT2');
    if (d1 === null || d2 === null) return null;
    xi = d1 * ((get('PC1_1') ?? 1) * dx + (get('PC1_2') ?? 0) * dy);
    eta = d2 * ((get('PC2_1') ?? 0) * dx + (get('PC2_2') ?? 1) * dy);
  }
  // Inverse gnomonic (TAN) projection about the reference point.
  const rad = Math.PI / 180;
  const X = xi * rad, Y = eta * rad, d0 = crval2 * rad;
  const denominator = Math.cos(d0) - Y * Math.sin(d0);
  const ra = crval1 + Math.atan2(X, denominator) / rad;
  const dec = Math.atan2(Math.sin(d0) + Y * Math.cos(d0), Math.hypot(X, denominator)) / rad;
  return { ra: ((ra % 360) + 360) % 360, dec };
}
