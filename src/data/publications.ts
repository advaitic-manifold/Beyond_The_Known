import type { Publication } from './types';

// Update `status`, `type`, `venue` and `year` as decisions arrive.
export const publications: Publication[] = [
  {
    id: 'seer-zero-error', type: 'conference', status: 'Accepted (Paper #226)', year: 2026, venue: 'CICON 2026',
    title: 'Bridging Clinical Integrity and Machine Learning: A High-Fidelity Pipeline for Zero-Error Survival Classification on the SEER Dataset',
    authors: ['M. Patel', 'R. Jadhav', 'D. Patel'], areaIds: ['trustworthy'], projectIds: ['seer-survival'],
    abstract: 'Predicts breast-cancer survival from 4,024 real patient records. Three models are compared under identical, reproducible conditions, and the strongest reaches 89.94% accuracy. SHAP makes each prediction explainable, and a compact reinforcement-learning step selects an effective decision threshold.',
  },
  {
    id: 'astrophotonic-operator', type: 'conference', status: 'Selected. Also submitted to BASE 2026', year: 2026, venue: 'ICAIRA 2026, Istanbul, Türkiye',
    title: 'Astrophotonic Operator Cartography via Patch-Resolved Scrambling Dynamics and Free-Spectral Entropy',
    authors: ['M. N. Patel', 'M. K. Halani', 'V. Salecha'], areaIds: ['image-mathematics'], projectIds: ['astrophotonic-cartography'],
    abstract: 'Divides an image into small patches and converts each one into a matrix. Every matrix is examined from two angles: how rapidly a disturbance spreads through it, and how evenly its values are distributed. The two views are then combined into a single map of the image.',
  },
  {
    id: 'neural-fields-observational', type: 'manuscript', status: 'Submitted', year: null,
    venue: '2027 2nd International Conference on Advances in Artificial Intelligence and Machine Learning (AAIML 2027), March 29–31, 2027, Surugadai Campus, Nihon University, Tokyo, Japan',
    title: 'Continuous Neural Fields, Flow Matching, and Self-Supervised Representation Learning for High-Dimensional Observational Vision',
    authors: ['M. N. Patel', 'A. Borana', 'R. Jadhav', 'D. Patel'], areaIds: ['label-free', 'probabilistic'], projectIds: ['neural-fields-flow'],
    abstract: 'Teaches a model to read telescope images without any human labels. A flow-matching network scores how likely each image patch is, a sinusoidal neural field reconstructs the scene at up to 40.6 dB, and blind-spot denoising and a masked transformer clean the noise and flag unusual regions. Stability is checked against four rounds of image perturbations on three observation fields.',
  },
  {
    id: 'cosmic-sentinel-framework', type: 'manuscript', status: 'To be submitted', year: null,
    venue: '11th International Conference on Scale Space and Variational Methods in Computer Vision (SSVM 2027), June 6–10, 2027, Veldhoven, the Netherlands',
    title: 'Cosmic Sentinel: A Universal AI-First Multi-Paradigm Framework Fusing Riemannian Geometry, Optimal Transport, and Quantum Tensor Networks for Observational Vision',
    authors: ['M. N. Patel', 'A. Borana', 'R. Jadhav', 'D. Patel'], areaIds: ['image-mathematics', 'label-free'], projectIds: ['cosmic-sentinel'],
    abstract: 'Brings four ways of looking at an image into one engine: information geometry, optimal transport, a continuous flow and a quantum-inspired tensor network. A consensus step keeps only the structure that several methods agree on, calibrated against phase-scrambled copies of the image. A 16-site tensor-network model lowers the negative log-likelihood by 65% against an independent-pixel baseline.',
  },
  {
    id: 'mps-born-machines', type: 'manuscript', status: 'Submitted', year: null,
    venue: '2027 2nd International Conference on Advances in Artificial Intelligence and Machine Learning (AAIML 2027), March 29–31, 2027, Surugadai Campus, Nihon University, Tokyo, Japan',
    title: 'Matrix Product State Born Machines for Non-Local Feature Extraction in Complex Observational Fields',
    authors: ['M. N. Patel', 'A. Borana', 'R. Jadhav', 'D. Patel'], areaIds: ['probabilistic'], projectIds: ['born-machines'],
    abstract: 'Turns 4×4 image patches into 16-bit strings and models them with a compact matrix product state whose normalization is computed exactly. It reaches a held-out negative log-likelihood of 3.8429 nats per patch, against 10.9787 for an independent-pixel baseline, and adds a 16-qubit Ising analysis. Everything is simulated, and the paper makes no claim of quantum advantage.',
  },
];
