import type { SkillCluster } from './types';

// There are deliberately no ratings. `summary` is the full list printed on the CV.
export const clusters: SkillCluster[] = [
  { id: 'programming', name: 'Programming', summary: 'Python, C++, C, Java, HTML, CSS, JavaScript, React, SQL, MySQL; AWS Cloud Practitioner foundations and Cloud Architecture (coursework); repeatable pipeline design, deterministic seeding, leak-free preprocessing, model serialization, ablation and surrogate-test design', skills: [
    { id: 'python', name: 'Python', note: 'Programming language' },
    { id: 'c-java', name: 'C, C++, Java', note: 'Programming languages' },
    { id: 'web', name: 'Web and React', note: 'HTML, CSS, JavaScript and React' },
    { id: 'sql', name: 'SQL and MySQL', note: 'Relational data' },
    { id: 'aws', name: 'AWS', note: 'Cloud Practitioner foundations and Cloud Architecture (coursework)' },
    { id: 'reproducibility', name: 'Reproducibility', note: 'Repeatable pipelines, deterministic seeding, leak-free preprocessing, model serialization, ablation and surrogate-test design' },
  ] },
  { id: 'scientific', name: 'Scientific data', summary: 'NumPy, SciPy, Matplotlib, Pillow, Astropy, Photutils, reproject, scikit-image; FITS/WCS ingestion, command-line pipelines, Anscombe variance stabilization, flux-conserving reprojection, automatic quality checks, SHA-256 hashing, joblib model saving; Matplotlib multi-panel figures, ReportLab automated PDF reports', skills: [
    { id: 'numpy-scipy', name: 'NumPy and SciPy', note: 'Core numerical computing' },
    { id: 'astropy', name: 'Astropy', note: 'With Photutils and reproject' },
    { id: 'image-tools', name: 'Image tools', note: 'Pillow and scikit-image' },
    { id: 'fits', name: 'FITS and WCS', note: 'Ingestion, Anscombe stabilization, flux-conserving reprojection' },
    { id: 'data-checks', name: 'Pipeline checks', note: 'Command-line pipelines, quality checks, SHA-256 hashing, joblib model saving' },
    { id: 'reporting', name: 'Reporting', note: 'Matplotlib figures and ReportLab PDF reports' },
  ] },
  { id: 'learning', name: 'Machine learning', summary: 'scikit-learn (Random Forest, SVM–RBF, Logistic Regression), cross-validation, SHAP, permutation importance, probability calibration, Gaussian Mixture Models, diffusion maps; Deep Q-Network (custom NumPy), Linear Programming; maximum-likelihood estimation, surrogate-data hypothesis testing (IAAFT), Spearman correlation, robust biweight statistics, uncertainty calibration', skills: [
    { id: 'scikit-learn', name: 'scikit-learn', note: 'Random Forest, SVM–RBF, Logistic Regression, cross-validation' },
    { id: 'explainability', name: 'Explainability', note: 'SHAP, permutation importance, probability calibration' },
    { id: 'mixture-models', name: 'Mixture models', note: 'Gaussian Mixture Models and diffusion maps' },
    { id: 'rl-optimisation', name: 'DQN and LP', note: 'Custom NumPy Deep Q-Network and Linear Programming' },
    { id: 'statistics', name: 'Statistics', note: 'Maximum likelihood, IAAFT surrogate tests, Spearman, biweight statistics, uncertainty calibration' },
  ] },
  { id: 'deep', name: 'Deep learning', summary: 'PyTorch, continuous normalizing flows (conditional flow matching), SIREN neural fields, Noise2Void denoising, masked vision transformers', skills: [
    { id: 'pytorch', name: 'PyTorch', note: 'Deep learning library' },
    { id: 'flow-matching', name: 'Flow matching', note: 'Continuous normalizing flows' },
    { id: 'neural-fields', name: 'SIREN fields', note: 'Sinusoidal neural fields' },
    { id: 'denoising', name: 'Noise2Void', note: 'Blind-spot denoising' },
    { id: 'vision-transformers', name: 'Masked ViT', note: 'Masked vision transformers' },
  ] },
  { id: 'quantum', name: 'Tensor networks', summary: 'Matrix product states, Born machines, exact diagonalization (quimb), PennyLane, IQP fidelity kernels, continuous-time quantum walks', skills: [
    { id: 'tensor-networks', name: 'Born machines', note: 'Matrix product states' },
    { id: 'exact-diagonalisation', name: 'Diagonalization', note: 'Exact diagonalization (quimb)' },
    { id: 'pennylane', name: 'PennyLane', note: 'IQP fidelity kernels' },
    { id: 'quantum-walks', name: 'Quantum walks', note: 'Continuous-time quantum walks' },
  ] },
  { id: 'mathematics', name: 'Mathematics', summary: 'Eigen decomposition, SVD, Schmidt decomposition, graph Laplacians, optimal transport (POT), wavelets, free probability, entropy; Minkowski functionals, Fisher–Rao information geometry, diffusion-map intrinsic dimension, Hessian-based surface curvature', skills: [
    { id: 'linear-algebra', name: 'Eigen and SVD', note: 'Eigen, SVD and Schmidt decompositions, graph Laplacians' },
    { id: 'optimal-transport', name: 'Transport', note: 'Optimal transport with POT' },
    { id: 'free-probability', name: 'Free probability', note: 'Free probability and entropy' },
    { id: 'wavelets', name: 'Wavelets', note: 'Multi-scale analysis' },
    { id: 'topology', name: 'Geometry', note: 'Minkowski functionals, Fisher–Rao geometry, intrinsic dimension, Hessian curvature' },
  ] },
];
