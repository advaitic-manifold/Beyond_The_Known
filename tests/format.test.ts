import { test } from 'node:test';
import assert from 'node:assert/strict';
import { venueLine } from '../src/lib/format';

test('the year is not repeated when the venue already names it', () => {
  assert.equal(venueLine({ venue: 'CICON 2026', year: 2026 }), 'CICON 2026');
  assert.equal(venueLine({ venue: 'Journal of Examples', year: 2026 }), 'Journal of Examples, 2026');
  assert.equal(venueLine({ venue: 'Example Conference (EC 2027)', year: null }), 'Example Conference (EC 2027)');
  assert.equal(venueLine({ venue: '', year: 2026 }), '2026');
});
