export type Tier = 'off' | 'low' | 'medium' | 'high' | 'ultra';
export type QualityPreference = Tier | 'auto';

export interface DeviceCaps {
  webgl2: boolean;
  softwareRenderer: boolean;
  cores: number;
  /** navigator.deviceMemory is capped at 8 and missing in some browsers. */
  memoryGb: number;
  coarsePointer: boolean;
  width: number;
  saveData: boolean;
}

export interface TierSettings {
  stars: number;
  galaxyParticles: number;
  dust: number;
  nebulae: number;
  nebulaOctaves: number;
  pixelRatio: number;
  lensing: boolean;
  antialias: boolean;
}

export const TIER_SETTINGS: Record<Exclude<Tier, 'off'>, TierSettings> = {
  low: { stars: 3500, galaxyParticles: 5000, dust: 1500, nebulae: 3, nebulaOctaves: 3, pixelRatio: 1, lensing: false, antialias: false },
  medium: { stars: 7000, galaxyParticles: 12000, dust: 5000, nebulae: 5, nebulaOctaves: 4, pixelRatio: 1.25, lensing: true, antialias: false },
  high: { stars: 14000, galaxyParticles: 28000, dust: 14000, nebulae: 7, nebulaOctaves: 5, pixelRatio: 1.5, lensing: true, antialias: true },
  ultra: { stars: 24000, galaxyParticles: 48000, dust: 40000, nebulae: 8, nebulaOctaves: 5, pixelRatio: 2, lensing: true, antialias: true },
};

const ORDER = ['low', 'medium', 'high', 'ultra'] as const;
export type ActiveTier = (typeof ORDER)[number];

export function stepTier(tier: ActiveTier, direction: -1 | 1): ActiveTier {
  const next = Math.min(ORDER.length - 1, Math.max(0, ORDER.indexOf(tier) + direction));
  return ORDER[next]!;
}

export function detectTier(c: DeviceCaps): Tier {
  if (!c.webgl2) return 'off';
  if (c.softwareRenderer || c.saveData) return 'low';
  if (c.coarsePointer) {
    if (c.width < 700 || c.memoryGb <= 3 || c.cores <= 4) return 'low';
    return 'medium';
  }
  if (c.memoryGb <= 3 || c.cores <= 2) return 'low';
  if (c.cores <= 4 || c.memoryGb <= 4) return 'medium';
  if (c.cores >= 10 && c.width >= 1600) return 'ultra';
  return 'high';
}

/**
 * Watches frame times and recommends a tier change. Uses a smoothed average with
 * hysteresis: it drops quickly when frames are slow and recovers slowly, so the
 * picture does not oscillate between tiers.
 */
export class FrameGovernor {
  private average = 16.7;
  private slow = 0;
  private fast = 0;

  sample(frameMs: number): 'down' | 'up' | null {
    // Tab switches and GC pauses are not a measure of rendering cost.
    if (frameMs > 250) return null;
    this.average += (frameMs - this.average) * 0.05;
    this.slow = this.average > 30 ? this.slow + 1 : 0;
    this.fast = this.average < 12 ? this.fast + 1 : 0;
    if (this.slow >= 90) { this.reset(); return 'down'; }
    if (this.fast >= 600) { this.reset(); return 'up'; }
    return null;
  }

  get fps(): number { return 1000 / this.average; }

  reset(): void { this.average = 16.7; this.slow = 0; this.fast = 0; }
}
