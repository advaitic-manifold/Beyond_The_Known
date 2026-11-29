import type { Publication } from './types';

/**
 * No publications are invented for you. These are empty slots that show how the
 * explorer behaves. Replace them, or import a BibTeX file with
 * `npx tsx scripts/import-bibtex.ts refs.bib`.
 */
export const publications: Publication[] = [
  { id: 'slot-journal', template: true, title: 'Slot for a journal article', authors: ['Your Name'], year: null, venue: 'Journal name', type: 'journal', areaIds: ['transients'], projectIds: ['cosmic-sentinel'] },
  { id: 'slot-conference', template: true, title: 'Slot for a conference paper', authors: ['Your Name'], year: null, venue: 'Conference name', type: 'conference', areaIds: ['representation', 'transients'], projectIds: [] },
  { id: 'slot-preprint', template: true, title: 'Slot for a preprint', authors: ['Your Name'], year: null, venue: 'Preprint server', type: 'preprint', areaIds: ['interpretability'], projectIds: [] },
  { id: 'slot-thesis', template: true, title: 'Slot for a thesis', authors: ['Your Name'], year: null, venue: 'University', type: 'thesis', areaIds: ['representation', 'instruments'], projectIds: [] },
  { id: 'slot-preparation', template: true, title: 'Slot for work in preparation', authors: ['Your Name'], year: null, venue: 'Not yet submitted', type: 'in-preparation', areaIds: ['interpretability', 'transients'], projectIds: ['cosmic-sentinel'] },
];
