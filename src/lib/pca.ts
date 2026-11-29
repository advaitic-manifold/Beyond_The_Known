export interface PcaResult {
  coords: number[][];
  /** Fraction of total variance carried by each returned component. */
  explained: number[];
  components: number[][];
}

/** Cyclic Jacobi eigen-decomposition of a small symmetric matrix. */
function jacobiEigen(matrix: number[][]) {
  const n = matrix.length;
  const a = matrix.map((r) => [...r]);
  const v: number[][] = matrix.map((_, i) => matrix.map((__, j): number => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += a[p]![q]! ** 2;
    if (off < 1e-18) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p]![q]!) < 1e-15) continue;
      const theta = (a[q]![q]! - a[p]![p]!) / (2 * a[p]![q]!);
      const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
      const c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) {
        const akp = a[k]![p]!, akq = a[k]![q]!;
        a[k]![p] = c * akp - s * akq; a[k]![q] = s * akp + c * akq;
      }
      for (let k = 0; k < n; k++) {
        const apk = a[p]![k]!, aqk = a[q]![k]!;
        a[p]![k] = c * apk - s * aqk; a[q]![k] = s * apk + c * aqk;
        const vkp = v[k]![p]!, vkq = v[k]![q]!;
        v[k]![p] = c * vkp - s * vkq; v[k]![q] = s * vkp + c * vkq;
      }
    }
  }
  return a.map((row, i) => ({ value: row[i]!, vector: v.map((r) => r[i]!) })).sort((x, y) => y.value - x.value);
}

/** Zero-mean, unit-variance columns. Constant columns become zero. */
export function standardize(rows: readonly number[][]): number[][] {
  const d = rows[0]?.length ?? 0, n = rows.length;
  const mean = Array.from({ length: d }, (_, j) => rows.reduce((s, r) => s + r[j]!, 0) / n);
  const std = Array.from({ length: d }, (_, j) => Math.sqrt(rows.reduce((s, r) => s + (r[j]! - mean[j]!) ** 2, 0) / n));
  return rows.map((r) => r.map((v, j) => (std[j]! > 1e-9 ? (v - mean[j]!) / std[j]! : 0)));
}

export function pca(rows: readonly number[][], k: number): PcaResult {
  const n = rows.length, d = rows[0]!.length;
  const mean = Array.from({ length: d }, (_, j) => rows.reduce((s, r) => s + r[j]!, 0) / n);
  const centred = rows.map((r) => r.map((v, j) => v - mean[j]!));
  const cov = Array.from({ length: d }, (_, i) =>
    Array.from({ length: d }, (_, j) => centred.reduce((s, r) => s + r[i]! * r[j]!, 0) / Math.max(1, n - 1)));
  const eigen = jacobiEigen(cov);
  const total = eigen.reduce((s, e) => s + Math.max(0, e.value), 0) || 1;
  const top = eigen.slice(0, k);
  // Fix each component's sign so repeated runs and browsers agree.
  const components = top.map(({ vector }) => {
    const lead = vector.reduce((m, x) => (Math.abs(x) > Math.abs(m) ? x : m), 0);
    return lead < 0 ? vector.map((x) => -x) : vector;
  });
  return {
    components,
    explained: top.map((e) => Math.max(0, e.value) / total),
    coords: centred.map((r) => components.map((c) => c.reduce((s, x, j) => s + x * r[j]!, 0))),
  };
}
