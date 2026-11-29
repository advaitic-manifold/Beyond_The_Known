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
