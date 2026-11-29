import type { Profile } from './types';

// EDIT FIRST. Replace every value here with your own, then delete `template: true`.
export const profile: Profile = {
  template: true,
  name: 'Your Name',
  role: 'Researcher in astronomy and machine learning',
  affiliation: 'Your institution',
  location: 'Your city',
  headline: 'A research universe, mapped',
  introduction:
    'Research on finding unusual things in astronomical data, and on building models that can show the evidence behind what they flag.',
  about: [
    'Use this paragraph to say what you study and why it matters to you. Two or three concrete sentences work better than a list of keywords.',
    'Use this one for how you work: the data you use, the methods you trust, and how you check that a result is real.',
  ],
  questions: [
    'Which changes in the sky are astrophysical, and which come from the instrument or the processing?',
    'What should a model show an astronomer before its flag is worth a follow-up observation?',
    'How much of a learned representation reflects physics, and how much reflects the survey that produced the data?',
  ],
  principles: [
    { title: 'Evidence before scores', text: 'A ranking is a prompt to look. Every flag should open onto the pixels and measurements behind it.' },
    { title: 'Known truth first', text: 'Methods are tested on injected sources, where the right answer is known, before they meet real data.' },
    { title: 'State the limits', text: 'Each result comes with the conditions under which it stops being reliable.' },
  ],
  email: '',
  links: [
    // { label: 'ORCID', url: 'https://orcid.org/0000-0000-0000-0000' },
    // { label: 'GitHub', url: 'https://github.com/your-handle' },
    // { label: 'Google Scholar', url: 'https://scholar.google.com/citations?user=...' },
  ],
  cvPdf: '',
};
