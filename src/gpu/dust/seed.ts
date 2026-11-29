import { createRng, gaussian } from '../../lib/rng';
import { FLOATS_PER_GRAIN } from './types';

/** Grains gather loosely along an inclined band, with a thin uniform background. */
export function seedGrains(count: number, seed: number): Float32Array<ArrayBuffer> {
  const rng = createRng(seed);
  const data = new Float32Array(count * FLOATS_PER_GRAIN);
  for (let i = 0; i < count; i++) {
    const banded = rng() < 0.65;
    const x = rng() * 2.4 - 1.2;
    const y = banded ? -0.28 * x + gaussian(rng) * 0.2 : rng() * 2.4 - 1.2;
    data.set([x, y, 0, 0, x, y, 0.15 + Math.pow(rng(), 2) * 0.85, rng()], i * FLOATS_PER_GRAIN);
  }
  return data;
}
