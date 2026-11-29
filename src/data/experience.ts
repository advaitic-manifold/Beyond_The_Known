import type { Appointment, Education, Milestone } from './types';

export const experience: Appointment[] = [
  { id: 'current-role', template: true, role: 'Your current role', organisation: 'Group or institution', period: 'Start to present', location: 'City', summary: 'One or two sentences on the research question you own.', contributions: ['A concrete thing you built, measured or wrote.', 'Another, with the evidence that it was used.'], areaIds: ['transients'] },
  { id: 'earlier-role', template: true, role: 'An earlier role', organisation: 'Organisation', period: 'Start to end', location: 'City', summary: 'What you worked on and what you handed over.', contributions: ['A contribution you can point to.'], areaIds: ['instruments'] },
];

export const education: Education[] = [
  { id: 'degree-one', template: true, degree: 'Your degree', institution: 'University', period: 'Years', detail: 'Thesis title or focus.' },
];

export const milestones: Milestone[] = [
  { id: 'studies', template: true, date: null, track: 'education', title: 'Degree or programme', summary: 'When your training in this field began.' },
  { id: 'first-pipeline', template: true, date: null, track: 'engineering', title: 'First analysis pipeline', summary: 'The first system you built end to end.' },
  { id: 'sentinel-design', template: true, date: null, track: 'research', title: 'Cosmic Sentinel design', summary: 'Framing the question and the stages of the pipeline.' },
  { id: 'first-result', template: true, date: null, track: 'research', title: 'First validated result', summary: 'Add this once there is a result you can defend.' },
  { id: 'universe-site', date: '2026-11', track: 'engineering', title: 'Research universe published', summary: 'This site and its browser demonstrations.' },
];
