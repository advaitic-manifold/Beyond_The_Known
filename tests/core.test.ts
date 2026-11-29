import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRng, gaussian } from '../src/lib/rng';
import { clamp, lerp, smoothstep } from '../src/lib/math';
import { detectTier, FrameGovernor, TIER_SETTINGS, stepTier } from '../src/lib/quality';
import { STATIONS, cameraAt, journeyPosition } from '../src/lib/journey';
import { lensImages } from '../src/lib/lens';
import { fuzzyScore, rankItems } from '../src/lib/search';
import { withBase } from '../src/lib/url';

const near = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} != ${b}`);

test('rng is deterministic per seed and stays in [0,1)', () => {
  const a = createRng(7), b = createRng(7), c = createRng(8);
  const seqA = Array.from({ length: 50 }, a);
  assert.deepEqual(seqA, Array.from({ length: 50 }, b));
  assert.notDeepEqual(seqA, Array.from({ length: 50 }, c));
  assert.ok(seqA.every((v) => v >= 0 && v < 1));
});

test('gaussian samples have roughly zero mean and unit variance', () => {
  const r = createRng(1);
  const s = Array.from({ length: 20000 }, () => gaussian(r));
  const mean = s.reduce((x, y) => x + y, 0) / s.length;
  const variance = s.reduce((x, y) => x + (y - mean) ** 2, 0) / s.length;
  near(mean, 0, 0.03);
  near(variance, 1, 0.05);
});

test('math helpers', () => {
  assert.equal(clamp(5, 0, 1), 1);
  assert.equal(lerp(2, 4, 0.5), 3);
  assert.equal(smoothstep(0, 1, -1), 0);
  assert.equal(smoothstep(0, 1, 0.5), 0.5);
});

const desktop = { webgl2: true, softwareRenderer: false, cores: 12, memoryGb: 8, coarsePointer: false, width: 1920, saveData: false };

test('quality tier follows device capability', () => {
  assert.equal(detectTier(desktop), 'ultra');
  assert.equal(detectTier({ ...desktop, cores: 8, width: 1366 }), 'high');
  assert.equal(detectTier({ ...desktop, coarsePointer: true, width: 390, cores: 6, memoryGb: 4 }), 'low');
  assert.equal(detectTier({ ...desktop, coarsePointer: true, width: 1180, cores: 8 }), 'medium');
  assert.equal(detectTier({ ...desktop, softwareRenderer: true }), 'low');
  assert.equal(detectTier({ ...desktop, saveData: true }), 'low');
  assert.equal(detectTier({ ...desktop, webgl2: false }), 'off');
});

test('higher tiers never draw less than lower ones', () => {
  const order = ['low', 'medium', 'high', 'ultra'] as const;
  for (let i = 1; i < order.length; i++) {
    const lo = TIER_SETTINGS[order[i - 1]!], hi = TIER_SETTINGS[order[i]!];
    for (const k of ['stars', 'galaxyParticles', 'dust', 'pixelRatio'] as const) assert.ok(hi[k] >= lo[k], k);
  }
  assert.equal(stepTier('low', -1), 'low');
  assert.equal(stepTier('high', 1), 'ultra');
});

test('frame governor steps down on sustained slow frames, not on one spike', () => {
  const g = new FrameGovernor();
  for (let i = 0; i < 100; i++) assert.equal(g.sample(16.7), null);
  assert.equal(g.sample(400), null);
  let verdict: string | null = null;
  for (let i = 0; i < 200 && !verdict; i++) verdict = g.sample(45);
  assert.equal(verdict, 'down');
});

test('frame governor steps up only after long headroom', () => {
  const g = new FrameGovernor();
  let n = 0, verdict: string | null = null;
  while (!verdict && n < 2000) { verdict = g.sample(8); n++; }
  assert.equal(verdict, 'up');
  assert.ok(n >= 600);
});

test('camera passes exactly through each station and clamps outside the path', () => {
  STATIONS.forEach((s, i) => {
    const c = cameraAt(i);
    c.position.forEach((v, k) => near(v, s.camera[k]!));
    c.target.forEach((v, k) => near(v, s.target[k]!));
  });
  assert.deepEqual(cameraAt(-3), cameraAt(0));
  assert.deepEqual(cameraAt(999), cameraAt(STATIONS.length - 1));
});

test('camera path is continuous between stations', () => {
  let prev = cameraAt(0).position;
  for (let t = 0.01; t <= STATIONS.length - 1; t += 0.01) {
    const p = cameraAt(t).position;
    assert.ok(Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]) < 8);
    prev = p;
  }
});

test('journey position maps scroll to a fractional station index', () => {
  const marks = [{ station: 0, top: 0 }, { station: 1, top: 1000 }, { station: 3, top: 2000 }];
  assert.equal(journeyPosition(0, marks, 800), 0);
  near(journeyPosition(1000, marks, 800), 1);
  assert.ok(journeyPosition(700, marks, 800) > 0 && journeyPosition(700, marks, 800) < 1);
  assert.equal(journeyPosition(99999, marks, 800), 3);
  assert.equal(journeyPosition(50, [], 800), 0);
});

test('thin gravitational lens: images satisfy the lens equation', () => {
  const thetaE = 1.2, beta = 0.5;
  const { primary, secondary, magnification } = lensImages(beta, thetaE);
  for (const theta of [primary, secondary]) near(theta - (thetaE * thetaE) / theta, beta, 1e-9);
  assert.ok(primary > thetaE && Math.abs(secondary) < thetaE);
  assert.ok(magnification > 1);
});

test('fuzzy search ranks prefix and word-start matches first', () => {
  assert.equal(fuzzyScore('zzz', 'Cosmic Sentinel'), null);
  assert.ok(fuzzyScore('cs', 'Cosmic Sentinel')! > fuzzyScore('cs', 'Basics')!);
  const items = [{ title: 'Publications' }, { title: 'Public contact' }, { title: 'About' }];
  assert.equal(rankItems(items, 'publi', (i) => i.title)[0]!.title, 'Publications');
  assert.equal(rankItems(items, '', (i) => i.title).length, 3);
});

test('withBase joins GitHub Pages base paths without doubled slashes', () => {
  assert.equal(withBase('/', '/cv/'), '/cv/');
  assert.equal(withBase('/repo', 'cv/'), '/repo/cv/');
  assert.equal(withBase('/repo/', '/cv/'), '/repo/cv/');
  assert.equal(withBase('/repo/', '/'), '/repo/');
  assert.equal(withBase('/repo/', '#about'), '#about');
  assert.equal(withBase('/repo/', 'https://example.org'), 'https://example.org');
  assert.equal(withBase('/repo/', 'mailto:a@b.c'), 'mailto:a@b.c');
});
