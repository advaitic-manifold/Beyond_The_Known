import type { Kernel } from './types';

function gaussianKernel(size: number, sigma: number): number[] {
  const c = (size - 1) / 2;
  const w = Array.from({ length: size * size }, (_, i) => Math.exp(-(((i % size) - c) ** 2 + (Math.floor(i / size) - c) ** 2) / (2 * sigma * sigma)));
  const sum = w.reduce((a, b) => a + b, 0);
  return w.map((v) => v / sum);
}

function zeroMean(w: number[]): number[] {
  const mean = w.reduce((a, b) => a + b, 0) / w.length;
  const centred = w.map((v) => v - mean);
  const norm = Math.sqrt(centred.reduce((a, b) => a + b * b, 0)) || 1;
  return centred.map((v) => v / norm);
}

const dog = () => {
  const a = gaussianKernel(7, 1.1), b = gaussianKernel(7, 2.4);
  return zeroMean(a.map((v, i) => v - b[i]!));
};

/**
 * Fixed, hand-designed filters. A trained network learns its kernels from data; these
 * stand in so the demonstration can run honestly without any trained weights.
 */
export const KERNELS: readonly Kernel[] = [
  { id: 'psf', label: 'PSF matched', size: 7, w: gaussianKernel(7, 1.6) },
  { id: 'dog', label: 'Compact blob (difference of Gaussians)', size: 7, w: dog(), zeroMean: true },
  { id: 'laplace', label: 'Sharp edge (Laplacian)', size: 3, w: zeroMean([0, -1, 0, -1, 4, -1, 0, -1, 0]), zeroMean: true },
  { id: 'sobel-x', label: 'Horizontal gradient', size: 3, w: zeroMean([-1, 0, 1, -2, 0, 2, -1, 0, 1]), zeroMean: true },
  { id: 'sobel-y', label: 'Vertical gradient', size: 3, w: zeroMean([-1, -2, -1, 0, 0, 0, 1, 2, 1]), zeroMean: true },
];

/** Same-size convolution (cross-correlation, as in CNNs) with reflected borders. */
export function convolve(img: Float32Array, n: number, kernel: Pick<Kernel, 'size' | 'w'>): Float32Array {
  const out = new Float32Array(n * n);
  const r = (kernel.size - 1) / 2;
  const reflect = (i: number) => (i < 0 ? -i - 1 : i >= n ? 2 * n - i - 1 : i);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let sum = 0;
    for (let j = -r; j <= r; j++) {
      const row = reflect(y + j) * n;
      for (let i = -r; i <= r; i++) sum += img[row + reflect(x + i)]! * kernel.w[(j + r) * kernel.size + (i + r)]!;
    }
    out[y * n + x] = sum;
  }
  return out;
}

export const relu = (img: Float32Array): Float32Array => img.map((v) => (v > 0 ? v : 0));

export interface FeatureMap { id: string; label: string; map: Float32Array }

/** Positive and negative responses are kept as separate channels, as ReLU pairs would. */
export function featureMaps(img: Float32Array, n: number): FeatureMap[] {
  const maps: FeatureMap[] = [];
  for (const k of KERNELS) {
    const response = convolve(img, n, k);
    maps.push({ id: k.id, label: k.label, map: relu(response) });
    if (k.id === 'psf' || k.id === 'dog') {
      maps.push({ id: `${k.id}-neg`, label: `${k.label}, negative`, map: relu(response.map((v) => -v)) });
    }
  }
  return maps;
}
