import type { FeatureMap } from './features';

/** Max-pools every feature map over non-overlapping patches: one token per patch. */
export function patchTokens(maps: readonly FeatureMap[], n: number, patch: number): number[][] {
  const side = Math.floor(n / patch);
  return Array.from({ length: side * side }, (_, t) => {
    const ox = (t % side) * patch, oy = Math.floor(t / side) * patch;
    return maps.map(({ map }) => {
      let best = 0;
      for (let y = oy; y < oy + patch; y++) for (let x = ox; x < ox + patch; x++) best = Math.max(best, map[y * n + x]!);
      return best;
    });
  });
}

/**
 * Scaled dot-product attention with identity query and key projections:
 * A = softmax(T T^T / (temperature * sqrt(d))). No weights are learned.
 */
export function attention(tokens: readonly number[][], temperature: number): number[][] {
  const d = tokens[0]?.length ?? 1;
  const scale = 1 / (Math.max(temperature, 1e-3) * Math.sqrt(d));
  return tokens.map((q) => {
    const logits = tokens.map((k) => k.reduce((s, v, i) => s + v * q[i]!, 0) * scale);
    const max = logits.reduce((a, b) => Math.max(a, b), -Infinity);
    const e = logits.map((l) => Math.exp(l - max));
    const sum = e.reduce((a, b) => a + b, 0);
    return e.map((v) => v / sum);
  });
}
