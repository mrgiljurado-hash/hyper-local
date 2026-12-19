import { test } from 'node:test';
import assert from 'node:assert/strict';
import { occurrences } from '../src/recurrence.js';

const local = (iso) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

test('weekly rule: every Monday at 4 pm', () => {
  const from = new Date(2026, 11, 18, 9, 0); // Fri Dec 18, 2026
  const out = occurrences({ freq: 'weekly', weekday: 1, time: '16:00' }, from, 30).map(local);
  assert.deepEqual(out, ['2026-12-21 16:00', '2026-12-28 16:00', '2027-01-04 16:00', '2027-01-11 16:00']);
});

test('monthly rules: 2nd Friday, 1st Saturday, last Tuesday', () => {
  const from = new Date(2026, 11, 1, 9, 0);
  assert.deepEqual(occurrences({ freq: 'monthly', nth: 2, weekday: 5, time: '18:00' }, from, 45).map(local),
    ['2026-12-11 18:00', '2027-01-08 18:00']);
  assert.deepEqual(occurrences({ freq: 'monthly', nth: 1, weekday: 6, time: '14:00' }, from, 45).map(local),
    ['2026-12-05 14:00', '2027-01-02 14:00']);
  assert.deepEqual(occurrences({ freq: 'monthly', nth: -1, weekday: 2, time: '19:00' }, from, 45).map(local),
    ['2026-12-29 19:00']);
});

test('keeps an event that started within the last two hours, drops older ones', () => {
  const from = new Date(2026, 11, 21, 17, 0); // Monday 5 pm, show started at 4 pm
  const out = occurrences({ freq: 'weekly', weekday: 1, time: '16:00' }, from, 7).map(local);
  assert.equal(out[0], '2026-12-21 16:00');
  assert.deepEqual(occurrences({ freq: 'weekly', weekday: 1, time: '12:00' }, from, 6), []);
  assert.deepEqual(occurrences(null), []);
});
