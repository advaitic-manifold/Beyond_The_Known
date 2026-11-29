export type TruthKind = 'transient' | 'cosmic-ray' | 'dipole';

export interface InjectedSource {
  kind: TruthKind;
  x: number;
  y: number;
  description: string;
}

export interface Scene {
  size: number;
  /** Earlier epoch, electrons per pixel. */
  reference: Float32Array;
  /** Later epoch containing the injected changes. */
  science: Float32Array;
  readNoise: number;
  psfSigma: number;
  truth: InjectedSource[];
}

export interface Kernel {
  id: string;
  label: string;
  size: number;
  w: number[];
  zeroMean?: boolean;
}

export type Classification = 'point-source' | 'cosmic-ray' | 'dipole' | 'extended' | 'below-threshold';

export interface Candidate {
  x: number;
  y: number;
  token: number;
  score: number;
  peakSnr: number;
  /** Peak flux divided by the flux in the surrounding 5×5 box. */
  concentration: number;
  negativeRatio: number;
  referenceSnr: number;
  classification: Classification;
  matched: InjectedSource | null;
}
