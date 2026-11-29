import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

// `client:visible` would prepare a panel only as it scrolls into view. It then grows while
// a visitor is being carried past it, and the jump to a later section lands short.
test('interactive panels are not hydrated mid-scroll', () => {
  const pages = (readdirSync('src/pages', { recursive: true }) as string[]).filter((f) => f.endsWith('.astro'));
  assert.ok(pages.length >= 5);
  for (const page of pages) assert.doesNotMatch(readFileSync(`src/pages/${page}`, 'utf8'), /client:visible/, page);
});
