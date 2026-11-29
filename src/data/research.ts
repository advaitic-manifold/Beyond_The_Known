import type { ResearchArea } from './types';

// Suggested areas based on the Cosmic Sentinel theme. Keep, edit or replace them.
export const areas: ResearchArea[] = [
  {
    id: 'transients', name: 'Transient and anomaly detection', spectral: 'B', template: true,
    summary: 'Finding sources that appear, vanish or behave unexpectedly between observations, and separating them from artefacts.',
    questions: ['Which residuals in a difference image are astrophysical?', 'How can rare classes be found without examples to train on?'],
    methods: ['Image differencing', 'Outlier scoring', 'Injection and recovery tests'],
  },
  {
    id: 'representation', name: 'Representation learning for sky surveys', spectral: 'F', template: true,
    summary: 'Learning compact descriptions of images and light curves that stay useful across instruments and surveys.',
    questions: ['What should a representation ignore: seeing, depth, detector?', 'When does a latent space preserve physical ordering?'],
    methods: ['Self-supervised learning', 'Dimensionality reduction', 'Domain shift analysis'],
  },
  {
    id: 'interpretability', name: 'Interpretable models for science', spectral: 'G', template: true,
    summary: 'Making model behaviour inspectable enough for a scientist to agree or disagree with it.',
    questions: ['Does an attention map explain a decision, or only accompany it?', 'Which diagnostics catch a model relying on the wrong cue?'],
    methods: ['Attribution tests', 'Ablation studies', 'Calibration analysis'],
  },
  {
    id: 'instruments', name: 'Scientific software and visualisation', spectral: 'M', template: true,
    summary: 'Tools that make data, intermediate steps and uncertainty visible to the people who use them.',
    questions: ['Can a reader retrace a result from raw pixels?', 'Which view makes a failure obvious?'],
    methods: ['Reproducible pipelines', 'Interactive graphics', 'GPU computing'],
  },
];
