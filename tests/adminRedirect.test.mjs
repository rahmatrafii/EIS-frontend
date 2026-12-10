import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adminReturnPath } from '../src/lib/adminRedirect.ts';

test('keeps valid admin deep links with their query', () => {
  assert.equal(adminReturnPath('/admin/exhibits/42?tab=media'), '/admin/exhibits/42?tab=media');
  assert.equal(adminReturnPath('/admin/analytics/visitors/7'), '/admin/analytics/visitors/7');
  assert.equal(adminReturnPath('/admin/login'), null);
  assert.equal(adminReturnPath('/home'), null);
  assert.equal(adminReturnPath('https://example.test/admin/dashboard'), null);
});
