export function median(values: number[]): number {
  if (values.length === 0) return 0;
  values.sort((a, b) => a - b);
  const m = values.length >> 1;
  return values.length % 2 ? values[m]! : (values[m - 1]! + values[m]!) / 2;
}

export function sigmaClippedStats(data: ArrayLike<number>, kappa = 3, iterations = 5) {
  let values = Array.from(data).filter(Number.isFinite);
  let mean = 0, std = 0;
  for (let it = 0; it <= iterations; it++) {
    mean = values.reduce((a, b) => a + b, 0) / (values.length || 1);
    std = Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / (values.length || 1));
    if (it === iterations) break;
    const centre = median([...values]);
    const kept = values.filter((v) => Math.abs(v - centre) <= kappa * std);
    if (kept.length === values.length || kept.length === 0) break;
    values = kept;
  }
  return { mean, std, count: values.length };
}

/** Median in tiles, bilinearly interpolated between tile centres (extrapolated at edges). */
export function tiledBackground(img: Float32Array, n: number, tile: number): Float32Array {
  const t = Math.ceil(n / tile);
  const grid = new Float32Array(t * t);
  for (let ty = 0; ty < t; ty++) for (let tx = 0; tx < t; tx++) {
    const v: number[] = [];
    for (let y = ty * tile; y < Math.min(n, (ty + 1) * tile); y++)
      for (let x = tx * tile; x < Math.min(n, (tx + 1) * tile); x++) v.push(img[y * n + x]!);
    grid[ty * t + tx] = median(v);
  }
  const out = new Float32Array(n * n);
  const half = (tile - 1) / 2;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const gx = (x - half) / tile, gy = (y - half) / tile;
    const x0 = Math.max(0, Math.min(t - 2, Math.floor(gx))), y0 = Math.max(0, Math.min(t - 2, Math.floor(gy)));
    const fx = t > 1 ? gx - x0 : 0, fy = t > 1 ? gy - y0 : 0;
    const g = (i: number, j: number) => grid[Math.min(j, t - 1) * t + Math.min(i, t - 1)]!;
    out[y * n + x] =
      (g(x0, y0) * (1 - fx) + g(x0 + 1, y0) * fx) * (1 - fy) + (g(x0, y0 + 1) * (1 - fx) + g(x0 + 1, y0 + 1) * fx) * fy;
  }
  return out;
}

function neighbourhood(img: Float32Array, n: number, x: number, y: number, r: number, skipCentre: boolean) {
  const v: number[] = [];
  for (let j = Math.max(0, y - r); j <= Math.min(n - 1, y + r); j++)
    for (let i = Math.max(0, x - r); i <= Math.min(n - 1, x + r); i++)
      if (!(skipCentre && i === x && j === y)) v.push(img[j * n + i]!);
  return v;
}

/**
 * Replaces pixels that are much sharper than the point-spread function allows.
 * Light that has passed through the optics spreads over neighbouring pixels, so its
 * peak cannot greatly exceed the surrounding median; a direct detector hit can.
 * `noise` is the expected per-pixel standard deviation (scalar or map).
 */
export function rejectCosmicRays(img: Float32Array, n: number, noise: number | Float32Array) {
  const image = Float32Array.from(img);
  let rejected = 0;
  // A second pass catches the fainter neighbour of a two-pixel hit.
  for (let pass = 0; pass < 2; pass++) {
    const source = Float32Array.from(image);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const i = y * n + x, v = source[i]!;
      const sigma = typeof noise === 'number' ? noise : noise[i]!;
      const local = median(neighbourhood(source, n, x, y, 1, true));
      const floor = median(neighbourhood(source, n, x, y, 4, false));
      const excess = v - local;
      if (excess > 6 * sigma && excess > 0.55 * (v - floor)) { image[i] = local; rejected++; }
    }
  }
  return { image, rejected };
}

/** Per-pixel standard deviation of the difference of two exposures. */
export function differenceNoise(a: Float32Array, b: Float32Array, readNoise: number): Float32Array {
  const out = new Float32Array(a.length);
  for (let i = 0; i < a.length; i++)
    out[i] = Math.sqrt(Math.max(a[i]!, 0) + Math.max(b[i]!, 0) + 2 * readNoise * readNoise);
  return out;
}

export const asinhNormalize = (img: Float32Array, soft: number): Float32Array => img.map((v) => Math.asinh(v / soft));
