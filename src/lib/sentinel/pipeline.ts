import { standardize } from '../pca';
import { makeScene, addPointSource } from './synth';
import { rejectCosmicRays, tiledBackground, differenceNoise, sigmaClippedStats } from './preprocess';
import { featureMaps, type FeatureMap } from './features';
import { patchTokens, attention } from './attention';
import { attend, fuse } from './fusion';
import { mahalanobis } from './anomaly';
import { classify } from './interpret';
import type { Candidate, Scene } from './types';

export interface PipelineParams {
  seed: number;
  subtractBackground: boolean;
  rejectCosmicRays: boolean;
  /** Normalise the difference by its expected noise, giving signal-to-noise units. */
  noiseNormalise: boolean;
  temperature: number;
  gate: number;
  shrinkage: number;
}

export const DEFAULT_PARAMS: PipelineParams = {
  seed: 42, subtractBackground: true, rejectCosmicRays: false, noiseNormalise: true,
  temperature: 1, gate: 0.5, shrinkage: 0.35,
};

export const PATCH = 8;
export const CANDIDATE_COUNT = 5;

export interface PipelineResult {
  scene: Scene;
  reference: Float32Array;
  science: Float32Array;
  difference: Float32Array;
  rejectedPixels: number;
  skyLevel: number;
  skyNoise: number;
  maps: FeatureMap[];
  tokens: number[][];
  weights: number[][];
  fused: number[][];
  scores: number[];
  candidates: Candidate[];
  pointConcentration: number;
}

function measure(img: Float32Array, n: number, cx: number, cy: number) {
  let peak = 0, px = cx, py = cy;
  // Peak of the strongest positive pixel within the patch neighbourhood.
  for (let y = Math.max(0, cy - 5); y <= Math.min(n - 1, cy + 5); y++)
    for (let x = Math.max(0, cx - 5); x <= Math.min(n - 1, cx + 5); x++)
      if (img[y * n + x]! > peak) { peak = img[y * n + x]!; px = x; py = y; }
  let box = 0, negative = 0;
  for (let y = Math.max(0, py - 4); y <= Math.min(n - 1, py + 4); y++)
    for (let x = Math.max(0, px - 4); x <= Math.min(n - 1, px + 4); x++) {
      const v = img[y * n + x]!;
      if (Math.abs(x - px) <= 2 && Math.abs(y - py) <= 2) box += Math.max(v, 0);
      negative = Math.max(negative, -v);
    }
  return { peak, px, py, concentration: box > 0 ? peak / box : 0, negativeRatio: peak > 0 ? negative / peak : 0 };
}

/** Concentration of an ideal noiseless point source, measured the same way. */
function idealConcentration(sigma: number): number {
  const img = new Float32Array(21 * 21);
  addPointSource(img, 21, 10, 10, 1000, sigma);
  return measure(img, 21, 10, 10).concentration;
}

export function runPipeline(params: PipelineParams): PipelineResult {
  const scene = makeScene(params.seed);
  const n = scene.size;
  let science: Float32Array = scene.science;
  const reference = scene.reference;
  let rejectedPixels = 0;
  if (params.rejectCosmicRays) {
    const noise = differenceNoise(science, science, scene.readNoise).map((v) => v / Math.SQRT2);
    const cleaned = rejectCosmicRays(science, n, noise);
    science = cleaned.image; rejectedPixels = cleaned.rejected;
  }
  const bgSci = tiledBackground(science, n, 32), bgRef = tiledBackground(reference, n, 32);
  const sigma = differenceNoise(science, reference, scene.readNoise);
  const prep = (img: Float32Array, bg: Float32Array) => (params.subtractBackground ? img.map((v, i) => v - bg[i]!) : Float32Array.from(img));
  const sci = prep(science, bgSci), ref = prep(reference, bgRef);
  // Without background subtraction an epoch-to-epoch sky offset would survive here.
  const raw = sci.map((v, i) => v - ref[i]!);
  const skyNoise = sigmaClippedStats(raw).std || 1;
  const difference = raw.map((v, i) => v / (params.noiseNormalise ? sigma[i]! : skyNoise));

  const maps = featureMaps(difference, n);
  const tokens = patchTokens(maps, n, PATCH);
  const std = standardize(tokens);
  const weights = attention(std, params.temperature);
  const fused = fuse(std, attend(weights, std), params.gate);
  const scores = mahalanobis(fused, params.shrinkage);

  const side = n / PATCH;
  const pointConcentration = idealConcentration(scene.psfSigma);
  const refPeakNoise = sigmaClippedStats(ref).std || 1;
  const candidates: Candidate[] = [];
  const ranked = scores.map((score, token) => ({ score, token })).sort((a, b) => b.score - a.score);
  for (const { score, token } of ranked) {
    if (candidates.length >= CANDIDATE_COUNT) break;
    const cx = (token % side) * PATCH + PATCH / 2, cy = Math.floor(token / side) * PATCH + PATCH / 2;
    const m = measure(difference, n, cx, cy);
    // One physical source spills into neighbouring patches; keep its best token only.
    if (candidates.some((c) => Math.hypot(c.x - m.px, c.y - m.py) < 11)) continue;
    const matched = scene.truth.find((t) => Math.hypot(t.x - m.px, t.y - m.py) <= 5) ?? null;
    const metrics = { peakSnr: m.peak, concentration: m.concentration, negativeRatio: m.negativeRatio };
    candidates.push({
      x: m.px, y: m.py, token, score, ...metrics,
      referenceSnr: ref[m.py * n + m.px]! / refPeakNoise,
      classification: classify(metrics, pointConcentration),
      matched,
    });
  }
  return {
    scene, reference: ref, science: sci, difference, rejectedPixels,
    skyLevel: bgSci.reduce((a, b) => a + b, 0) / bgSci.length, skyNoise,
    maps, tokens, weights, fused, scores, candidates, pointConcentration,
  };
}
