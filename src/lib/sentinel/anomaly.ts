/** Cholesky factor of a symmetric positive-definite matrix. */
function cholesky(a: number[][]): number[][] {
  const n = a.length;
  const l = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
    let s = a[i]![j]!;
    for (let k = 0; k < j; k++) s -= l[i]![k]! * l[j]![k]!;
    l[i]![j] = i === j ? Math.sqrt(Math.max(s, 1e-12)) : s / l[j]![j]!;
  }
  return l;
}

/**
 * Mahalanobis distance of each row from the sample mean. The covariance is shrunk
 * towards its diagonal so it stays invertible when features are correlated.
 */
export function mahalanobis(rows: readonly number[][], shrinkage: number): number[] {
  const n = rows.length, d = rows[0]!.length;
  const mean = Array.from({ length: d }, (_, j) => rows.reduce((s, r) => s + r[j]!, 0) / n);
  const centred = rows.map((r) => r.map((v, j) => v - mean[j]!));
  const cov = Array.from({ length: d }, () => new Array<number>(d).fill(0));
  for (const r of centred) for (let i = 0; i < d; i++) for (let j = 0; j <= i; j++) cov[i]![j]! += (r[i]! * r[j]!) / Math.max(1, n - 1);
  const lambda = Math.min(1, Math.max(shrinkage, 0));
  for (let i = 0; i < d; i++) for (let j = 0; j <= i; j++) {
    if (i !== j) cov[i]![j]! *= 1 - lambda;
    else cov[i]![i]! += 1e-6;
    cov[j]![i] = cov[i]![j]!;
  }
  const l = cholesky(cov);
  return centred.map((r) => {
    const z = new Array<number>(d).fill(0);
    let sum = 0;
    for (let i = 0; i < d; i++) {
      let v = r[i]!;
      for (let k = 0; k < i; k++) v -= l[i]![k]! * z[k]!;
      z[i] = v / l[i]![i]!;
      sum += z[i]! * z[i]!;
    }
    return Math.sqrt(sum);
  });
}
