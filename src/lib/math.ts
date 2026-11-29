export type Vec3 = [number, number, number];

export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smoothstep = (a: number, b: number, x: number): number => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
/** Frame-rate independent exponential approach of `current` towards `target`. */
export const damp = (current: number, target: number, rate: number, dtSeconds: number): number =>
  lerp(current, target, 1 - Math.exp(-rate * dtSeconds));
/** Two decimals: identical text in server-rendered and client-rendered markup. */
export const round2 = (v: number): number => Math.round(v * 100) / 100;
