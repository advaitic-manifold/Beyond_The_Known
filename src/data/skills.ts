import type { SkillCluster } from './types';

// Keep only what you can discuss in an interview. There are deliberately no ratings.
export const clusters: SkillCluster[] = [
  { id: 'astronomy', name: 'Astronomical data', template: true, summary: 'Working with images and catalogues.', skills: [
    { id: 'fits', name: 'FITS and WCS', note: 'Image formats and sky coordinates' },
    { id: 'differencing', name: 'Image differencing', note: 'Comparing epochs of one field' },
    { id: 'photometry', name: 'Photometry', note: 'Measuring source brightness' },
    { id: 'astropy', name: 'Astropy', note: 'Astronomy tooling in Python' },
  ] },
  { id: 'learning', name: 'Machine learning', template: true, summary: 'Models and the tests applied to them.', skills: [
    { id: 'cnn', name: 'Convolutional networks', note: 'Local image structure' },
    { id: 'transformers', name: 'Transformers', note: 'Attention across tokens' },
    { id: 'representation', name: 'Representation learning', note: 'Compact descriptions of data' },
    { id: 'anomaly', name: 'Anomaly detection', note: 'Finding what does not fit' },
    { id: 'calibration', name: 'Calibration and ablation', note: 'Testing what a model relies on' },
  ] },
  { id: 'computing', name: 'Scientific computing', template: true, summary: 'Making analyses repeatable.', skills: [
    { id: 'python', name: 'Python', note: 'Analysis and pipelines' },
    { id: 'statistics', name: 'Statistical inference', note: 'Uncertainty and model comparison' },
    { id: 'pytorch', name: 'PyTorch', note: 'Model development' },
  ] },
  { id: 'graphics', name: 'Visualisation and web', template: true, summary: 'Showing data and intermediate steps.', skills: [
    { id: 'typescript', name: 'TypeScript', note: 'Typed application code' },
    { id: 'react', name: 'React', note: 'Interactive interfaces' },
    { id: 'threejs', name: 'Three.js', note: '3D scenes in the browser' },
    { id: 'webgpu', name: 'WebGPU and GLSL', note: 'GPU compute and shading' },
  ] },
];
