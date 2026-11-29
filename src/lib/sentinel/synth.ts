import { createRng, gaussian, type Rng } from '../rng';
import type { Scene } from './types';

export const SCENE_SIZE = 128;
const PSF_SIGMA = 1.6;
const READ_NOISE = 4;
const SKY = 120;

/** Integrated flux `flux` spread over a circular Gaussian point-spread function. */
export function addPointSource(img: Float32Array, n: number, cx: number, cy: number, flux: number, sigma = PSF_SIGMA) {
  const amp = flux / (2 * Math.PI * sigma * sigma);
  const r = Math.ceil(sigma * 5);
  for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(n - 1, cy + r); y++)
    for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(n - 1, cx + r); x++)
      img[y * n + x]! += amp * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * sigma * sigma));
}

/** Inclined exponential disc, a simple stand-in for a galaxy. */
export function addGalaxy(img: Float32Array, n: number, cx: number, cy: number, peak: number, scale: number, q: number, angle: number) {
  const c = Math.cos(angle), s = Math.sin(angle);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = (x - cx) * c + (y - cy) * s, v = (-(x - cx) * s + (y - cy) * c) / q;
    const r = Math.hypot(u, v);
    if (r < scale * 9) img[y * n + x]! += peak * Math.exp(-r / scale);
  }
}

/** Gaussian approximation to photon noise plus detector read noise. */
export function addNoise(img: Float32Array, rng: Rng, readNoise = READ_NOISE) {
  for (let i = 0; i < img.length; i++) img[i]! += gaussian(rng) * Math.sqrt(Math.max(img[i]!, 0) + readNoise * readNoise);
}

export function makeScene(seed: number): Scene {
  const n = SCENE_SIZE;
  const rng = createRng(seed);
  const between = (a: number, b: number) => a + rng() * (b - a);

  // Injected changes are placed in separate quadrants so they cannot overlap.
  const order = [0, 1, 2, 3].map((q) => ({ q, k: rng() })).sort((a, b) => a.k - b.k).map((o) => o.q);
  const spot = (q: number) => ({
    x: Math.round(between(18, 46) + (q % 2) * 64),
    y: Math.round(between(18, 46) + Math.floor(q / 2) * 64),
  });
  const transient = spot(order[0]!), cosmic = spot(order[1]!), dipole = spot(order[2]!);
  const reserved = [transient, cosmic, dipole];

  const sky = new Float32Array(n * n);
  const tilt = between(-0.12, 0.12), tilt2 = between(-0.12, 0.12);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) sky[y * n + x] = SKY + tilt * x + tilt2 * y;

  // A host galaxy next to the transient, as for a supernova.
  addGalaxy(sky, n, transient.x - 6, transient.y - 3, 90, 4, between(0.45, 0.8), between(0, Math.PI));
  addGalaxy(sky, n, between(20, 108), between(20, 108), 45, 5, between(0.35, 0.7), between(0, Math.PI));
  let placed = 0;
  for (let tries = 0; placed < 26 && tries < 400; tries++) {
    const x = between(4, n - 4), y = between(4, n - 4);
    if (reserved.some((p) => Math.hypot(p.x - x, p.y - y) < 18)) continue;
    addPointSource(sky, n, x, y, 600 * Math.pow(10, rng() * 1.3));
    placed++;
  }

  const reference = Float32Array.from(sky);
  const science = Float32Array.from(sky);
  // The mis-registered star: identical flux, shifted by about a pixel between epochs.
  addPointSource(reference, n, dipole.x, dipole.y, 22000);
  addPointSource(science, n, dipole.x + 1.1, dipole.y + 0.5, 22000);
  addPointSource(science, n, transient.x, transient.y, between(5200, 7000));
  addNoise(reference, rng);
  addNoise(science, rng);
  // A cosmic ray deposits charge in a few pixels without passing through the optics.
  const hit = between(900, 1300);
  science[cosmic.y * n + cosmic.x]! += hit;
  science[cosmic.y * n + cosmic.x + 1]! += hit * 0.55;

  return {
    size: n, reference, science, readNoise: READ_NOISE, psfSigma: PSF_SIGMA,
    truth: [
      { kind: 'transient', x: transient.x, y: transient.y, description: 'New point source beside a galaxy' },
      { kind: 'cosmic-ray', x: cosmic.x, y: cosmic.y, description: 'Detector hit in the later exposure' },
      { kind: 'dipole', x: dipole.x, y: dipole.y, description: 'Star shifted by about one pixel between epochs' },
    ],
  };
}
