import type { Appointment, Education, Milestone } from './types';

export const experience: Appointment[] = [
  { id: 'undergraduate-researcher', role: 'Undergraduate Researcher (faculty-supervised)', organisation: 'Silver Oak University', period: '3 months', location: '',
    summary: 'Faculty supervisors: Professor Rashmi Jadhav and Professor Divyang Patel.',
    contributions: [
      'Conducted independent academic research in Artificial Intelligence and Machine Learning.',
      'Contributed to research methodology, experimentation, technical implementation and manuscript preparation.',
      'Authored a research paper selected for presentation at CICON 2026.',
    ], areaIds: ['trustworthy'] },
  { id: 'ausdm-reviewer', role: 'Conference Paper Reviewer, AusDM 2026', organisation: 'The 24th Australasian Data Science and Machine Learning Conference', period: 'September 2026', location: '',
    summary: 'Review via Microsoft CMT.',
    contributions: [
      'Evaluated two conference submissions for methodological soundness, experimental rigour and clarity of presentation.',
      'Delivered both reviews on schedule, by the 8 September 2026 deadline.',
    ], areaIds: [] },
  { id: 'zolvac-intern', role: 'Data Scientist Intern', organisation: 'Zolvac Technologies', period: 'Semester 8, 2026', location: '', summary: '', contributions: [], areaIds: [] },
];

export const education: Education[] = [
  { id: 'btech', degree: 'B.Tech, Information Technology', institution: 'Aditya Silver Oak Institute of Technology, Silver Oak University', period: '2022–2026', detail: 'CGPA 9.22/10, no backlogs. Ahmedabad, Gujarat.' },
  { id: 'class-12', degree: 'Higher Secondary (Class 12)', institution: 'S. S. Divine School, Gujarat Board (English Medium)', period: '2022', detail: '64%.' },
  { id: 'class-10', degree: 'Secondary (Class 10)', institution: 'Nirma Vidyavihar, Chharodi, CBSE', period: '2020', detail: '75%.' },
];

export const milestones: Milestone[] = [
  { id: 'class-10-done', date: '2020', track: 'education', title: 'Secondary education', summary: 'Class 10, CBSE, at Nirma Vidyavihar.' },
  { id: 'class-12-done', date: '2022', track: 'education', title: 'Higher secondary education', summary: 'Class 12, Gujarat Board, at S. S. Divine School.' },
  { id: 'btech-start', date: '2022', track: 'education', title: 'B.Tech begins', summary: 'Information Technology at Silver Oak University.' },
  { id: 'btech-done', date: '2026', track: 'education', title: 'B.Tech completed', summary: 'CGPA 9.22/10 with no backlogs.' },
  { id: 'internship', date: '2026', track: 'engineering', title: 'Data Scientist internship', summary: 'Zolvac Technologies.' },
  { id: 'cicon-accepted', date: '2026', track: 'research', title: 'Paper accepted at CICON 2026', summary: 'Survival classification on the SEER dataset.' },
  { id: 'icaira-selected', date: '2026', track: 'research', title: 'Paper selected for ICAIRA 2026', summary: 'Astrophotonic operator cartography.' },
  { id: 'ausdm-review', date: '2026-09', track: 'research', title: 'Reviewer for AusDM 2026', summary: 'Two conference submissions reviewed.' },
];
