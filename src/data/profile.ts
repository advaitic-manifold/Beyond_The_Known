import type { Profile } from './types';

export const profile: Profile = {
  name: 'Manav Patel',
  role: 'Machine learning, deep learning and data engineering',
  affiliation: 'B.Tech Information Technology, Silver Oak University',
  location: 'Ahmedabad, Gujarat, India',
  headline: 'Machine learning that anyone can verify',
  introduction:
    'I am an Information Technology graduate who designs machine learning systems that behave consistently and can be verified, using cancer patient records and telescope images as real-world test data.',
  summary:
    'I am an Information Technology graduate (B.Tech, CGPA 9.22/10, no backlogs across eight semesters) who designs machine learning systems that behave consistently and can be verified by anyone. Over the past year I have authored five research papers, drawing on cancer patient records and telescope images as demanding, real-world test data. I worked as a faculty-supervised Undergraduate Researcher at Silver Oak University on a paper accepted at CICON 2026, reviewed submissions for AusDM 2026, and completed a Data Scientist internship at Zolvac Technologies. My core strength is engineering: well-structured pipelines, rigorous testing, and results that others can reproduce with confidence.',
  about: [
    'I am an Information Technology graduate (B.Tech, CGPA 9.22/10, no backlogs across eight semesters) who designs machine learning systems that behave consistently and can be verified by anyone.',
    'Over the past year I have authored five research papers, drawing on cancer patient records and telescope images as demanding, real-world test data. I worked as a faculty-supervised Undergraduate Researcher at Silver Oak University on a paper accepted at CICON 2026, reviewed submissions for AusDM 2026, and completed a Data Scientist internship at Zolvac Technologies.',
    'My core strength is engineering: well-structured pipelines, rigorous testing, and results that others can reproduce with confidence.',
  ],
  interests: [
    'Machine learning that is transparent, interpretable and trustworthy',
    'Label-free learning: discovering groups and unusual cases without human annotation',
    'Rigorous evaluation through fair tests, calibration and well-founded error bars',
    'Probabilistic and continuous models, from flows to tensor networks, that stay reproducible run after run',
    'Mathematical descriptions of images: entropy, spectra and geometry',
    'Reproducible research pipelines, from raw data to final results',
  ],
  principles: [
    { title: 'Reproducible runs', text: 'Fixed random seeds, identical data splits and saved settings in every project, plus SHA-256 checksums of every input field in the observational-imaging papers.' },
    { title: 'Clean test data', text: 'Scalers and other learned steps are fitted on training data only, and held-out sets are used for every reported likelihood.' },
    { title: 'Numerical stability', text: 'Safeguards against division by zero, variance-stabilizing transforms for noisy images, and normalization checks (probabilities summing to 1 within about 10⁻¹⁵, statevector overlaps within 10⁻⁷).' },
    { title: 'Rigorous testing', text: 'Stratified k-fold cross-validation, phase-randomized surrogate tests, perturbation-robustness rounds, ablation studies, and comparisons against baselines.' },
    { title: 'Transparent records', text: 'Reloadable saved models (joblib), documented software versions, and logs that state exactly what was run.' },
  ],
  coursework: [
    'Data Structures', 'Database Management Systems', 'Analysis & Design of Algorithms', 'Operating Systems',
    'Cloud Computing & Architecture', 'Cybersecurity', 'Artificial Intelligence with Machine Learning & Deep Learning',
    'Advanced Business Analytics & Data Mining', 'Natural Language Processing', 'Big Data Analytics', 'Web Technology with UI/UX',
    'Object-Oriented Programming with UML', 'DevOps in Cloud', 'Introduction to IoT',
  ],
  activities: [
    { title: 'Academic', text: 'CGPA 9.22/10 with no backlogs across all 8 semesters.' },
    { title: 'Research', text: 'Authored five papers: one accepted at CICON 2026, one selected for ICAIRA 2026 and submitted to BASE 2026, three as manuscripts.' },
    { title: 'Academic service', text: 'Faculty-supervised Undergraduate Researcher at Silver Oak University (CICON 2026 paper); Conference Paper Reviewer for AusDM 2026 (September 2026).' },
    { title: 'Sports', text: 'Active multi-sport player. Represented Nirma Vidyavihar at district-level basketball during secondary school, winning several matches; served as Vice-Captain of the Under-15 basketball team and Captain of the Yellow House team.' },
    { title: 'Martial arts', text: 'Karate, blue belt, with gold, silver and bronze medals won at district and state level.' },
  ],
  email: 'advaitic.manifold@gmail.com',
  links: [{ label: 'GitHub', url: 'https://github.com/advaitic-manifold' }],
  cvPdf: 'Manav_Patel_CV.pdf',
};
