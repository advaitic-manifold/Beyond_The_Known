import type { LatentKind } from './latent';

/** Two validated hues plus a neutral: astrophysical changes, artefacts, and noise. */
export const LATENT_COLOR: Record<LatentKind, string> = {
  transient: '#338ced',
  'variable-galaxy': '#338ced',
  'cosmic-ray': '#d4691f',
  dipole: '#d4691f',
  'satellite-trail': '#d4691f',
  'empty-sky': '#8791ad',
};

/** Marker shape separates kinds that share a hue. */
export const LATENT_SHAPE: Record<LatentKind, 'circle' | 'ring' | 'square' | 'diamond' | 'triangle' | 'dot'> = {
  transient: 'circle', 'variable-galaxy': 'ring', 'cosmic-ray': 'square', dipole: 'diamond', 'satellite-trail': 'triangle', 'empty-sky': 'dot',
};
