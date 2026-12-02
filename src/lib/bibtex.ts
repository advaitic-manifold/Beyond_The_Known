import type { Publication, PublicationType } from '../data/types';

const TYPES: Record<string, PublicationType> = {
  article: 'journal', inproceedings: 'conference', conference: 'conference', incollection: 'conference',
  phdthesis: 'thesis', mastersthesis: 'thesis', unpublished: 'in-preparation', misc: 'preprint', preprint: 'preprint', online: 'preprint',
};

function readEntries(source: string): { type: string; body: string }[] {
  const entries: { type: string; body: string }[] = [];
  const head = /@(\w+)\s*\{/g;
  let match: RegExpExecArray | null;
  while ((match = head.exec(source))) {
    let depth = 1, i = head.lastIndex;
    for (; i < source.length && depth > 0; i++) depth += source[i] === '{' ? 1 : source[i] === '}' ? -1 : 0;
    if (depth > 0) throw new Error(`Unterminated @${match[1]} entry.`);
    entries.push({ type: match[1]!.toLowerCase(), body: source.slice(head.lastIndex, i - 1) });
    head.lastIndex = i;
  }
  return entries.filter((e) => !['comment', 'string', 'preamble'].includes(e.type));
}

function readFields(body: string) {
  const comma = body.indexOf(',');
  const key = body.slice(0, comma).trim();
  const fields: Record<string, string> = {};
  const name = /\s*,?\s*([\w-]+)\s*=\s*/y;
  name.lastIndex = comma + 1;
  let match: RegExpExecArray | null;
  while ((match = name.exec(body))) {
    let i = name.lastIndex;
    const open = body[i];
    let value = '';
    if (open === '{' || open === '"') {
      let depth = 0;
      for (i += 1; i < body.length; i++) {
        const ch = body[i]!;
        if (depth === 0 && ((open === '{' && ch === '}') || (open === '"' && ch === '"'))) { i++; break; }
        depth += ch === '{' ? 1 : ch === '}' ? -1 : 0;
        value += ch;
      }
    } else {
      while (i < body.length && body[i] !== ',') value += body[i++];
    }
    fields[match[1]!.toLowerCase()] = value.replace(/[{}]/g, '').replace(/\s+/g, ' ').trim();
    name.lastIndex = i;
  }
  return { key, fields };
}

const authorName = (raw: string) => {
  const [last, first] = raw.split(',').map((s) => s.trim());
  return first ? `${first} ${last}` : last!;
};

export function parseBibtex(source: string): Publication[] {
  return readEntries(source).map(({ type, body }) => {
    const { key, fields } = readFields(body);
    const publication: Publication = {
      id: key.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      title: fields.title ?? 'Untitled',
      authors: fields.author ? fields.author.split(/\s+and\s+/i).map(authorName) : [],
      year: fields.year && Number.isFinite(Number(fields.year)) ? Number(fields.year) : null,
      venue: fields.journal ?? fields.booktitle ?? fields.school ?? fields.howpublished ?? '',
      type: TYPES[type] ?? 'preprint',
      areaIds: [], projectIds: [],
    };
    if (fields.doi) publication.doi = fields.doi;
    if (fields.eprint) publication.arxiv = fields.eprint;
    if (fields.url) publication.url = fields.url;
    if (fields.abstract) publication.abstract = fields.abstract;
    return publication;
  });
}

export function toBibtex(p: Publication): string {
  const kind = { journal: 'article', conference: 'inproceedings', preprint: 'misc', thesis: 'phdthesis', manuscript: 'unpublished', 'in-preparation': 'unpublished' }[p.type];
  const venueKey = { journal: 'journal', conference: 'booktitle', preprint: 'howpublished', thesis: 'school', manuscript: 'note', 'in-preparation': 'howpublished' }[p.type];
  // A manuscript has no venue of publication, so its status and intended venue go in a note.
  const manuscript = p.type === 'manuscript';
  const venue = manuscript ? [p.status, p.venue].filter(Boolean).join(': ') : p.venue;
  const fields: [string, string | number | null | undefined][] = [
    ['title', p.title], ['author', p.authors.join(' and ')], [venueKey, venue], ['year', p.year], ['note', manuscript ? undefined : p.status],
    ['doi', p.doi], ['eprint', p.arxiv], ['url', p.url], ['abstract', p.abstract],
  ];
  const body = fields.filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => `  ${k} = {${v}}`).join(',\n');
  return `@${kind}{${p.id},\n${body}\n}`;
}
