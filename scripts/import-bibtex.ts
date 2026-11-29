/** Usage: npx tsx scripts/import-bibtex.ts refs.bib  (writes src/data/publications.ts) */
import { readFileSync, writeFileSync } from 'node:fs';
import { parseBibtex } from '../src/lib/bibtex';

const input = process.argv[2];
if (!input) { console.error('Usage: npx tsx scripts/import-bibtex.ts <file.bib>'); process.exit(1); }
const entries = parseBibtex(readFileSync(input, 'utf8'));
if (entries.length === 0) { console.error('No entries found; publications.ts was left unchanged.'); process.exit(1); }
const output = new URL('../src/data/publications.ts', import.meta.url);
writeFileSync(output, `import type { Publication } from './types';\n\n// Imported from BibTeX. Add areaIds and projectIds to connect each entry.\nexport const publications: Publication[] = ${JSON.stringify(entries, null, 2)};\n`);
console.log(`Wrote ${entries.length} publications. Now fill in areaIds (see src/data/research.ts).`);
