import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isOpenAt, dayText } from '../src/hours.js';

const at = (y, m, d, h, min = 0) => new Date(y, m - 1, d, h, min);
// 2026-12-21 is a Monday.

test('open now: per-day hours, closed days, unknown hours', () => {
  const salon = { mon: 'closed', tue: '09:30-19:00', sat: '09:00-17:00' };
  assert.equal(isOpenAt(salon, at(2026, 12, 21, 12)), false, 'closed Monday');
  assert.equal(isOpenAt(salon, at(2026, 12, 22, 9, 29)), false);
  assert.equal(isOpenAt(salon, at(2026, 12, 22, 9, 30)), true);
  assert.equal(isOpenAt(salon, at(2026, 12, 22, 19, 0)), false, 'closing time is closed');
  assert.equal(isOpenAt(salon, at(2026, 12, 23, 12)), false, 'missing day = closed');
  assert.equal(isOpenAt(undefined, at(2026, 12, 22, 12)), null, 'unknown');
  assert.equal(isOpenAt({ daily: '07:00-21:00' }, at(2026, 12, 27, 20, 59)), true);
});

test('open past midnight', () => {
  const late = { daily: '11:00-02:00' };
  assert.equal(isOpenAt(late, at(2026, 12, 22, 23, 30)), true);
  assert.equal(isOpenAt(late, at(2026, 12, 23, 1, 30)), true, 'still open from last night');
  assert.equal(isOpenAt(late, at(2026, 12, 23, 2, 30)), false);
  const friOnly = { fri: '20:00-02:00' };
  assert.equal(isOpenAt(friOnly, at(2026, 12, 26, 1, 0)), true, 'Saturday 1 am, from Friday');
  assert.equal(isOpenAt(friOnly, at(2026, 12, 27, 1, 0)), false, 'Sunday 1 am');
});

test('day text', () => {
  assert.equal(dayText({ mon: 'closed' }, 1, 'en-US', 'Closed'), 'Closed');
  assert.match(dayText({ daily: '07:00-21:00' }, 3, 'en-US', 'Closed'), /7:00\s?AM – 9:00\s?PM/);
});
