import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jakartaDay } from '../src/lib/jakartaDate.ts';

test('uses Jakarta midnight and includes exactly seven calendar dates', () => {
  const now = new Date('2026-12-10T00:30:00+07:00');
  assert.equal(jakartaDay(now), '2026-12-10');
  assert.equal(jakartaDay(now, 6), '2026-12-04');
});
