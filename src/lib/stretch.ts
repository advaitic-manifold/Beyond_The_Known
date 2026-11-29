import { clamp } from './math';

export type Stretch = 'linear' | 'sqrt' | 'log' | 'asinh';
export type ColormapName = 'grey' | 'inverted' | 'viridis' | 'heat';

/** Percentile display limits from a subsample, ignoring non-finite pixels. */
export function percentileLimits(data: ArrayLike<number>, lowPct: number, highPct: number): [number, number] {
  const step = Math.max(1, Math.floor(data.length / 100_000));
  const sample: number[] = [];
  for (let i = 0; i < data.length; i += step) if (Number.isFinite(data[i]!)) sample.push(data[i]!);
  if (sample.length === 0) return [0, 1];
  sample.sort((a, b) => a - b);
  const at = (p: number) => sample[Math.round(clamp(p / 100, 0, 1) * (sample.length - 1))]!;
  return [at(lowPct), at(highPct)];
}

export function stretchValue(v: number, lo: number, hi: number, kind: Stretch): number {
  if (!(hi > lo) || !Number.isFinite(v)) return 0;
  const t = clamp((v - lo) / (hi - lo), 0, 1);
  switch (kind) {
    case 'linear': return t;
    case 'sqrt': return Math.sqrt(t);
    case 'log': return Math.log10(1 + 999 * t) / 3;
    case 'asinh': return Math.asinh(10 * t) / Math.asinh(10);
  }
}

export function histogram(data: ArrayLike<number>, bins: number, lo: number, hi: number): number[] {
  const counts = new Array<number>(bins).fill(0);
  if (!(hi > lo)) return counts;
  for (let i = 0; i < data.length; i++) {
    const v = data[i]!;
    if (v < lo || v > hi || !Number.isFinite(v)) continue;
    counts[Math.min(bins - 1, Math.floor(((v - lo) / (hi - lo)) * bins))]!++;
  }
  return counts;
}

type Rgb = [number, number, number];
const RAMPS: Record<ColormapName, Rgb[]> = {
  grey: [[0, 0, 0], [255, 255, 255]],
  inverted: [[255, 255, 255], [0, 0, 0]],
  viridis: [[68, 1, 84], [59, 82, 139], [33, 145, 140], [94, 201, 98], [253, 231, 37]],
  heat: [[0, 0, 0], [87, 16, 61], [188, 55, 56], [249, 142, 9], [252, 255, 200]],
};

export function colormap(name: ColormapName, t: number): Rgb {
  const ramp = RAMPS[name];
  const x = clamp(t, 0, 1) * (ramp.length - 1);
  const i = Math.min(Math.floor(x), ramp.length - 2), f = x - i;
  return [0, 1, 2].map((k) => Math.round(ramp[i]![k]! + (ramp[i + 1]![k]! - ramp[i]![k]!) * f)) as Rgb;
}
