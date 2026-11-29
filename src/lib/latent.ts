import { createRng, gaussian } from './rng';
import { pca, standardize } from './pca';
import { addGalaxy, addNoise, addPointSource } from './sentinel/synth';
import { featureMaps } from './sentinel/features';
import { differenceNoise } from './sentinel/preprocess';

export const LATENT_KINDS = ['empty-sky', 'transient', 'cosmic-ray', 'dipole', 'variable-galaxy', 'satellite-trail'] as const;
export type LatentKind = (typeof LATENT_KINDS)[number];

export const LATENT_LABEL: Record<LatentKind, string> = {
  'empty-sky': 'Noise only',
  transient: 'Point-like transient',
  'cosmic-ray': 'Cosmic ray',
  dipole: 'Misregistration dipole',
  'variable-galaxy': 'Extended brightening',
  'satellite-trail': 'Satellite trail',
};

export interface LatentPoint { id: number; kind: LatentKind; position: [number, number, number] }
export interface LatentDataset { points: LatentPoint[]; explained: number[] }

const N = 24;

function cutout(kind: LatentKind, seed: number): Float32Array {
  const rng = createRng(seed);
  const between = (a: number, b: number) => a + rng() * (b - a);
  const ref = new Float32Array(N * N).fill(120);
  const sci = new Float32Array(N * N).fill(120);
  const cx = between(8, 16), cy = between(8, 16);
  if (kind === 'transient') addPointSource(sci, N, cx, cy, between(2500, 9000));
  if (kind === 'variable-galaxy') addGalaxy(sci, N, cx, cy, between(40, 90), between(3, 5), between(0.5, 0.9), between(0, 3.14));
  if (kind === 'dipole') {
    const a = between(0, 6.28), flux = between(14000, 30000);
    addPointSource(ref, N, cx, cy, flux);
    addPointSource(sci, N, cx + Math.cos(a) * 1.2, cy + Math.sin(a) * 1.2, flux);
  }
  if (kind === 'satellite-trail') {
    const a = between(0, 3.14), peak = between(60, 140);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const d = (x - cx) * Math.sin(a) - (y - cy) * Math.cos(a);
      sci[y * N + x]! += peak * Math.exp(-(d * d) / 3);
    }
  }
  addNoise(ref, rng); addNoise(sci, rng);
  if (kind === 'cosmic-ray') {
    const i = Math.round(cy) * N + Math.round(cx), hit = between(500, 1500);
    sci[i]! += hit;
    sci[i + (rng() > 0.5 ? 1 : N)]! += hit * between(0.2, 0.7) + gaussian(rng);
  }
  const sigma = differenceNoise(sci, ref, 4);
  return sci.map((v, i) => (v - ref[i]!) / sigma[i]!);
}

/** Describes each cutout by pooled filter responses, then projects with PCA. */
export function buildLatentDataset(seed: number, count: number): LatentDataset {
  const kinds: LatentKind[] = Array.from({ length: count }, (_, i) => LATENT_KINDS[i % LATENT_KINDS.length]!);
  const descriptors = kinds.map((kind, i) => {
    const maps = featureMaps(cutout(kind, seed * 100_003 + i), N);
    return maps.flatMap(({ map }) => {
      let max = 0, sum = 0, active = 0;
      for (const v of map) { max = Math.max(max, v); sum += v; if (v > 3) active++; }
      // Logarithms keep one bright source from dominating every component.
      return [Math.log1p(max), Math.log1p(sum / map.length), Math.log1p(active)];
    });
  });
  const result = pca(standardize(descriptors), 3);
  const extent = Math.max(...result.coords.flatMap((c) => c.map(Math.abs)), 1e-9);
  return {
    explained: result.explained,
    points: result.coords.map((c, id) => ({ id, kind: kinds[id]!, position: [c[0]! / extent, c[1]! / extent, c[2]! / extent] })),
  };
}
