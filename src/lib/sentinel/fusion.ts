/** Attention-weighted mean of all tokens: what "similar patches" look like for each token. */
export function attend(weights: readonly number[][], values: readonly number[][]): number[][] {
  const d = values[0]!.length;
  return weights.map((row) => {
    const out = new Array<number>(d).fill(0);
    row.forEach((w, j) => { for (let k = 0; k < d; k++) out[k]! += w * values[j]![k]!; });
    return out;
  });
}

/**
 * Gated concatenation of local features with their contrast against attended context.
 * gate = 0 keeps only local evidence; gate = 1 weights the contrast equally.
 */
export function fuse(local: readonly number[][], context: readonly number[][], gate: number): number[][] {
  return local.map((row, i) => [...row, ...row.map((v, k) => gate * (v - context[i]![k]!))]);
}
