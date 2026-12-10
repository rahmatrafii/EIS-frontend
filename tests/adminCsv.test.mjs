import { test } from 'node:test';
import assert from 'node:assert/strict';
import { serializeCsv } from '../src/lib/adminCsv.ts';

test('exports rank and visitor names with hash, commas, quotes and line breaks intact', () => {
  assert.equal(
    serializeCsv([['Rank', 'Name', 'Visits'], ['#1', 'Audit #7, "A"\nSecond line', 4]]),
    '"Rank","Name","Visits"\r\n"#1","Audit #7, ""A""\nSecond line",4\r\n',
  );
});
