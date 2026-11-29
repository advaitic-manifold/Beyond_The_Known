import type { Candidate, Classification } from './types';

export const CLASS_LABEL: Record<Classification, string> = {
  'point-source': 'New point-like source',
  'cosmic-ray': 'Likely cosmic ray',
  dipole: 'Subtraction dipole',
  extended: 'Extended residual',
  'below-threshold': 'Below detection threshold',
};

export const DETECTION_SNR = 5;

export function classify(m: Pick<Candidate, 'peakSnr' | 'concentration' | 'negativeRatio'>, pointConcentration: number): Classification {
  if (m.peakSnr < DETECTION_SNR) return 'below-threshold';
  if (m.negativeRatio > 0.45) return 'dipole';
  if (m.concentration > pointConcentration * 1.9) return 'cosmic-ray';
  if (m.concentration < pointConcentration * 0.45) return 'extended';
  return 'point-source';
}

export function interpret(c: Candidate, pointConcentration: number): { reading: string; caveat: string; followUp: string } {
  const snr = c.peakSnr.toFixed(1), conc = c.concentration.toFixed(2), expected = pointConcentration.toFixed(2);
  switch (c.classification) {
    case 'point-source':
      return {
        reading: `Peak significance ${snr}σ with concentration ${conc}, consistent with the ${expected} expected for light that passed through the optics.`,
        caveat: 'A single epoch pair cannot separate a supernova from a variable star, an active nucleus or a moving object.',
        followUp: 'Request a further epoch and a second filter; check catalogues for a known variable at this position.',
      };
    case 'cosmic-ray':
      return {
        reading: `Peak significance ${snr}σ, but concentration ${conc} is far sharper than the point-spread function allows (${expected}).`,
        caveat: 'Very faint real sources on undersampled detectors can also look sharp.',
        followUp: 'Compare split exposures, or enable cosmic ray rejection and confirm the detection disappears.',
      };
    case 'dipole':
      return {
        reading: `Paired positive and negative lobes (negative to positive ratio ${c.negativeRatio.toFixed(2)}) indicate misalignment, not a change in brightness.`,
        caveat: 'Fast proper motion produces the same pattern.',
        followUp: 'Refine image registration and PSF matching before subtraction.',
      };
    case 'extended':
      return {
        reading: `Significance ${snr}σ spread more widely than a point source (concentration ${conc}).`,
        caveat: 'Background mismatch and scattered light often cause broad residuals.',
        followUp: 'Inspect the background model and the raw frames.',
      };
    case 'below-threshold':
      return {
        reading: `Unusual in feature space, yet the peak significance is only ${snr}σ.`,
        caveat: 'An anomaly score ranks how unusual a patch is. It is not a detection probability.',
        followUp: `Treat as noise unless it recurs; the detection threshold here is ${DETECTION_SNR}σ.`,
      };
  }
}
