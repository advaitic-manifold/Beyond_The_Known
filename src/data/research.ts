import type { ResearchArea } from './types';

export const areas: ResearchArea[] = [
  {
    id: 'label-free', name: 'Label-free learning', spectral: 'B',
    summary: 'Discovering groups and unusual cases without human annotation, with telescope images as demanding test data.',
    questions: [],
    methods: ['Self-supervised learning', 'Anomaly detection', 'Blind-spot denoising', 'Masked vision transformers'],
  },
  {
    id: 'trustworthy', name: 'Trustworthy machine learning', spectral: 'G',
    summary: 'Machine learning that is transparent, interpretable and trustworthy, evaluated through fair tests, calibration and well-founded error bars.',
    questions: [],
    methods: ['SHAP', 'Permutation importance', 'Probability calibration', 'Cross-validation'],
  },
  {
    id: 'probabilistic', name: 'Probabilistic and continuous models', spectral: 'F',
    summary: 'Probabilistic and continuous models, from flows to tensor networks, that stay reproducible run after run.',
    questions: [],
    methods: ['Flow matching', 'Neural fields', 'Matrix product states', 'Born machines'],
  },
  {
    id: 'image-mathematics', name: 'Mathematics of images', spectral: 'M',
    summary: 'Mathematical descriptions of images: entropy, spectra and geometry.',
    questions: [],
    methods: ['Free probability', 'Optimal transport', 'Fisher–Rao information geometry', 'Minkowski functionals'],
  },
];
