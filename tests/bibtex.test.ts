import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseBibtex, toBibtex } from '../src/lib/bibtex';

const SOURCE = `
% a comment
@article{doe2000example,
  title  = {An {Example} Title: with, commas},
  author = {Doe, Jane and John Roe},
  journal = "Journal of Examples",
  year = 2000,
  doi = {10.0000/example}
}
@comment{ignored}
@inproceedings{roe2001, title={Second}, author={Roe, John}, booktitle={Proc. of Tests}, year={2001}, eprint={0000.00000}, archivePrefix={arXiv}}
`;

test('parses entries with braces, quotes and bare numbers', () => {
  const list = parseBibtex(SOURCE);
  assert.equal(list.length, 2);
  assert.deepEqual(list[0], { id: 'doe2000example', title: 'An Example Title: with, commas', authors: ['Jane Doe', 'John Roe'], year: 2000, venue: 'Journal of Examples', type: 'journal', areaIds: [], projectIds: [], doi: '10.0000/example' });
  assert.equal(list[1]!.type, 'conference');
  assert.equal(list[1]!.arxiv, '0000.00000');
});

test('reports an unterminated entry instead of silently dropping it', () => {
  assert.throws(() => parseBibtex('@article{x, title={open'), /unterminated/i);
});

test('exports BibTeX that parses back to the same fields', () => {
  const first = parseBibtex(SOURCE)[0]!;
  assert.deepEqual(parseBibtex(toBibtex(first))[0], first);
});

test('a manuscript is never exported as a published conference paper', () => {
  const out = toBibtex({ id: 'm', title: 'T', authors: ['A. Author'], year: null, venue: 'Example Conference', type: 'manuscript', status: 'Submitted', areaIds: [], projectIds: [] });
  assert.match(out, /^@unpublished\{m,/);
  assert.doesNotMatch(out, /booktitle|journal/);
  assert.match(out, /note = \{Submitted: Example Conference\}/);
});

test('an accepted paper keeps its status in the export', () => {
  const out = toBibtex({ id: 'a', title: 'T', authors: ['A. Author'], year: 2026, venue: 'Example Conference', type: 'conference', status: 'Accepted', areaIds: [], projectIds: [] });
  assert.match(out, /booktitle = \{Example Conference\}/);
  assert.match(out, /note = \{Accepted\}/);
});
