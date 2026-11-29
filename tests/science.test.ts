import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseFits, encodeFits, pixelToWorld } from '../src/lib/fits';
import { percentileLimits, stretchValue, histogram, colormap } from '../src/lib/stretch';
import { makeScene } from '../src/lib/sentinel/synth';
import { sigmaClippedStats, tiledBackground, rejectCosmicRays } from '../src/lib/sentinel/preprocess';
import { convolve, KERNELS } from '../src/lib/sentinel/features';
import { attention } from '../src/lib/sentinel/attention';
import { mahalanobis } from '../src/lib/sentinel/anomaly';
import { runPipeline, DEFAULT_PARAMS } from '../src/lib/sentinel/pipeline';
import { pca } from '../src/lib/pca';
import { buildLatentDataset } from '../src/lib/latent';

const near = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} != ${b}`);

test('FITS round trip preserves values for each BITPIX', () => {
  const data = Float32Array.from({ length: 12 }, (_, i) => i - 3);
  for (const bitpix of [16, 32, -32, -64] as const) {
    const buf = encodeFits({ width: 4, height: 3, data, bitpix });
    assert.equal(buf.byteLength % 2880, 0);
    const f = parseFits(buf);
    assert.equal(f.width, 4); assert.equal(f.height, 3); assert.equal(f.bitpix, bitpix);
    assert.deepEqual(Array.from(f.data), Array.from(data));
  }
});

test('FITS applies BSCALE, BZERO and BLANK, and reads quoted strings', () => {
  const buf = encodeFits({ width: 2, height: 1, data: Float32Array.from([1, 2]), bitpix: 16,
    cards: [['BSCALE', 2], ['BZERO', 10], ['BLANK', 2], ['OBJECT', "Barnard's field"]] });
  const f = parseFits(buf);
  assert.equal(f.data[0], 12);
  assert.ok(Number.isNaN(f.data[1]!));
  assert.equal(f.header.get('OBJECT'), "Barnard's field");
});

test('FITS rejects files it cannot display with a readable reason', () => {
  assert.throws(() => parseFits(new ArrayBuffer(10)), /too small/i);
  assert.throws(() => parseFits(new TextEncoder().encode('x'.repeat(2880)).buffer as ArrayBuffer), /SIMPLE/);
  const truncated = encodeFits({ width: 100, height: 100, data: new Float32Array(10000), bitpix: -32 }).slice(0, 5760);
  assert.throws(() => parseFits(truncated), /truncated/i);
});

test('FITS reads the first image extension when the primary array is empty', () => {
  const primary = encodeFits({ width: 0, height: 0, data: new Float32Array(0), bitpix: 8 });
  const ext = encodeFits({ width: 2, height: 2, data: Float32Array.from([1, 2, 3, 4]), bitpix: -32, extension: true });
  const joined = new Uint8Array(primary.byteLength + ext.byteLength);
  joined.set(new Uint8Array(primary), 0); joined.set(new Uint8Array(ext), primary.byteLength);
  assert.deepEqual(Array.from(parseFits(joined.buffer).data), [1, 2, 3, 4]);
});

test('TAN world coordinates equal CRVAL at the reference pixel', () => {
  const buf = encodeFits({ width: 8, height: 8, data: new Float32Array(64), bitpix: -32,
    cards: [['CTYPE1', 'RA---TAN'], ['CTYPE2', 'DEC--TAN'], ['CRPIX1', 4.5], ['CRPIX2', 4.5], ['CRVAL1', 150], ['CRVAL2', 2], ['CDELT1', -0.001], ['CDELT2', 0.001]] });
  const f = parseFits(buf);
  const w = pixelToWorld(f.header, 3.5, 3.5)!; // zero-based pixel
  near(w.ra, 150, 1e-9); near(w.dec, 2, 1e-9);
  assert.ok(pixelToWorld(f.header, 5.5, 3.5)!.ra < 150);
  assert.equal(pixelToWorld(new Map(), 0, 0), null);
});

test('stretch functions are monotonic over [0,1] and ignore NaN in limits', () => {
  const [lo, hi] = percentileLimits(Float32Array.from([NaN, 0, 1, 2, 3, 4]), 0, 100);
  assert.deepEqual([lo, hi], [0, 4]);
  for (const k of ['linear', 'sqrt', 'log', 'asinh'] as const) {
    near(stretchValue(0, 0, 10, k), 0); near(stretchValue(10, 0, 10, k), 1);
    assert.ok(stretchValue(3, 0, 10, k) < stretchValue(7, 0, 10, k));
  }
  assert.equal(stretchValue(5, 3, 3, 'linear'), 0);
  assert.equal(histogram(Float32Array.from([0, 0, 1]), 2, 0, 1).reduce((a, b) => a + b, 0), 3);
  assert.equal(colormap('grey', 1).join(), '255,255,255');
});

test('sigma clipping ignores outliers', () => {
  const v = Float32Array.from({ length: 1000 }, (_, i) => 10 + ((i % 5) - 2));
  v[3] = 1e6;
  const s = sigmaClippedStats(v);
  near(s.mean, 10, 0.05);
  assert.ok(s.std < 2);
});

test('tiled background follows a gradient', () => {
  const n = 64;
  const img = Float32Array.from({ length: n * n }, (_, i) => 100 + (i % n) * 0.5);
  const bg = tiledBackground(img, n, 16);
  near(bg[32 * n + 32]!, 116, 1);
});

test('cosmic ray rejection removes a sharp hit but keeps a PSF-shaped source', () => {
  const n = 21, img = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) img[y * n + x] = 100 * Math.exp(-((x - 5) ** 2 + (y - 5) ** 2) / (2 * 1.6 ** 2));
  img[15 * n + 15] = 500;
  const out = rejectCosmicRays(img, n, 2);
  assert.ok(out.image[15 * n + 15]! < 20);
  near(out.image[5 * n + 5]!, 100, 1e-3);
  assert.equal(out.rejected, 1);
});

test('identity kernel convolution is a no-op and derivative kernels vanish on flat images', () => {
  const img = Float32Array.from({ length: 25 }, (_, i) => i);
  assert.deepEqual(Array.from(convolve(img, 5, { size: 3, w: [0, 0, 0, 0, 1, 0, 0, 0, 0] })), Array.from(img));
  const flat = new Float32Array(81).fill(7);
  for (const k of KERNELS.filter((k) => k.zeroMean)) assert.ok(convolve(flat, 9, k).every((v) => Math.abs(v) < 1e-4), k.id);
});

test('attention rows are probability distributions and favour similar tokens', () => {
  const tokens = [[1, 0], [1, 0.1], [-1, 0]];
  const a = attention(tokens, 1);
  for (const row of a) near(row.reduce((x, y) => x + y, 0), 1, 1e-6);
  assert.ok(a[0]![1]! > a[0]![2]!);
});

test('mahalanobis scores the outlier highest', () => {
  const rows = Array.from({ length: 40 }, (_, i) => [Math.sin(i), Math.cos(i * 1.7)]);
  rows.push([12, -9]);
  const s = mahalanobis(rows, 0.1);
  assert.equal(s.indexOf(Math.max(...s)), 40);
  assert.ok(s.every((v) => Number.isFinite(v) && v >= 0));
});

test('synthetic scene is deterministic and declares its injected truth', () => {
  const a = makeScene(DEFAULT_PARAMS.seed), b = makeScene(DEFAULT_PARAMS.seed);
  assert.deepEqual(a.science, b.science);
  assert.deepEqual(a.truth.map((t) => t.kind).sort(), ['cosmic-ray', 'dipole', 'transient']);
});

test('default pipeline recovers the injected transient and labels it point-like', () => {
  const r = runPipeline(DEFAULT_PARAMS);
  const transient = r.candidates.find((c) => c.matched?.kind === 'transient');
  assert.ok(transient, 'transient missing from candidates');
  assert.equal(transient.classification, 'point-source');
  const cr = r.candidates.find((c) => c.matched?.kind === 'cosmic-ray');
  assert.equal(cr?.classification, 'cosmic-ray');
  const dip = r.candidates.find((c) => c.matched?.kind === 'dipole');
  assert.equal(dip?.classification, 'dipole');
});

test('default pipeline behaves consistently across other seeds', () => {
  let recovered = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const r = runPipeline({ ...DEFAULT_PARAMS, seed });
    if (r.candidates.some((c) => c.matched?.kind === 'transient' && c.classification === 'point-source')) recovered++;
  }
  assert.ok(recovered >= 18, `recovered ${recovered}/20`);
});

test('cosmic ray rejection removes the cosmic ray candidate and keeps the transient', () => {
  const r = runPipeline({ ...DEFAULT_PARAMS, rejectCosmicRays: true });
  assert.ok(!r.candidates.some((c) => c.matched?.kind === 'cosmic-ray'));
  assert.ok(r.candidates.some((c) => c.matched?.kind === 'transient'));
});

test('PCA finds the dominant axis and reports explained variance', () => {
  const rows = Array.from({ length: 50 }, (_, i) => [i, 2 * i + (i % 3) * 0.01, 0]);
  const r = pca(rows, 2);
  assert.ok(r.explained[0]! > 0.999);
  assert.ok(r.explained.reduce((a, b) => a + b, 0) <= 1 + 1e-9);
  assert.equal(r.coords[0]!.length, 2);
});

test('latent dataset is deterministic, labelled and three dimensional', () => {
  const a = buildLatentDataset(3, 120), b = buildLatentDataset(3, 120);
  assert.deepEqual(a.points, b.points);
  assert.equal(a.points.length, 120);
  assert.ok(a.points.every((p) => p.position.length === 3 && p.position.every(Number.isFinite)));
  assert.ok(new Set(a.points.map((p) => p.kind)).size >= 5);
});
