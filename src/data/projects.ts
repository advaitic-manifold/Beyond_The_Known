import type { Project } from './types';

export const projects: Project[] = [
  {
    id: 'cosmic-sentinel', title: 'Cosmic Sentinel', flagship: true, status: 'design', template: true,
    areaIds: ['transients', 'representation', 'interpretability'],
    summary: 'A pipeline for finding unusual changes in astronomical images and laying out the evidence for each one.',
    description: [
      'Cosmic Sentinel takes two exposures of the same field, prepares them, describes small patches with convolutional features, relates those patches with attention, and ranks the ones that stand apart. Each ranked patch is returned with measurements a person can check.',
      'The interactive demonstration on this site runs those stages in your browser on a synthetic field with known injected sources. It uses fixed filters and untrained attention. It shows how the stages fit together and says nothing about the accuracy of a trained model.',
    ],
    components: [
      { name: 'Observation layers', role: 'Reference, science and difference images' },
      { name: 'Preprocessing', role: 'Background, noise and artefact handling' },
      { name: 'Convolutional features', role: 'Local morphology' },
      { name: 'Transformer attention', role: 'Context across the field' },
      { name: 'Feature fusion', role: 'Local evidence against context' },
      { name: 'Anomaly analysis', role: 'Ranking unusual patches' },
      { name: 'Interpretation', role: 'Measurements and caveats' },
    ],
    skillIds: ['fits', 'differencing', 'cnn', 'transformers', 'anomaly', 'python'],
    links: [],
  },
  {
    id: 'research-universe', title: 'Research universe', status: 'released',
    areaIds: ['instruments'],
    summary: 'This website: a static portfolio with a procedural sky, browser-side analysis demos and accessible fallbacks.',
    description: [
      'Every visual here is generated from code. The sky is procedural, the analysis demonstrations compute their results in the browser, and all written content is available without 3D.',
    ],
    components: [
      { name: 'Cosmos renderer', role: 'Three.js scene and lensing shader' },
      { name: 'Dust simulation', role: 'WebGPU compute with a WebGL2 fallback' },
      { name: 'Instruments', role: 'FITS viewer and pipeline demonstration' },
      { name: 'Static pages', role: 'Astro, deployable to GitHub Pages' },
    ],
    skillIds: ['typescript', 'threejs', 'webgpu', 'react', 'fits'],
    links: [],
  },
  {
    id: 'project-two', title: 'Your second project', status: 'active', template: true,
    areaIds: ['representation'],
    summary: 'Describe the problem, your contribution and what exists today. Link to code or a write-up if there is one.',
    description: ['Replace this slot in src/data/projects.ts.'],
    components: [{ name: 'Data', role: 'What it is built from' }, { name: 'Method', role: 'How it works' }, { name: 'Output', role: 'What it produces' }],
    skillIds: ['python', 'representation', 'astropy'],
    links: [],
  },
  {
    id: 'project-three', title: 'Your third project', status: 'completed', template: true,
    areaIds: ['interpretability', 'instruments'],
    summary: 'A slot for a tool, thesis chapter or collaboration. Remove it if you do not need it.',
    description: ['Replace this slot in src/data/projects.ts.'],
    components: [{ name: 'Question', role: 'What it asks' }, { name: 'Analysis', role: 'How you answered it' }],
    skillIds: ['calibration', 'python', 'react'],
    links: [],
  },
];
