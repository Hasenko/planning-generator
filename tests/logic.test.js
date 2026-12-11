import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseTime, formatTime, applyAutofill, validateRange, addDays,
  formatDate, isWeekend, isMonday, createRow, isHighlighted, MAX_DAYS,
} from '../assets/logic.js';

test('parseTime accepts common French and ISO-like formats', () => {
  assert.equal(parseTime('8:30'), 510);
  assert.equal(parseTime('08:30'), 510);
  assert.equal(parseTime('8h30'), 510);
  assert.equal(parseTime('8h'), 480);
  assert.equal(parseTime(' 9h05 '), 545);
});

test('parseTime rejects invalid input', () => {
  for (const bad of ['', '8', '24:00', '8:60', 'abc', '8h3', '8:30:15']) {
    assert.equal(parseTime(bad), null, `"${bad}" should be rejected`);
  }
});

test('formatTime pads and wraps around midnight', () => {
  assert.equal(formatTime(510), '08:30');
  assert.equal(formatTime(-30), '23:30');
  assert.equal(formatTime(1500), '01:00');
});

test('validateRange counts both ends', () => {
  assert.deepEqual(validateRange('2026-03-01', '2026-03-30'), { ok: true, count: 30 });
  assert.deepEqual(validateRange('2026-03-01', '2026-03-01'), { ok: true, count: 1 });
});

test('validateRange reports errors as codes', () => {
  assert.equal(validateRange('2026-03-05', '2026-03-01').error, 'end-before-start');
  assert.equal(validateRange('2026-02-30', '2026-03-01').error, 'invalid-date');
  assert.equal(validateRange('', '2026-03-01').error, 'invalid-date');
  assert.equal(validateRange('2026-01-01', addDays('2026-01-01', MAX_DAYS)).error, 'too-long');
  assert.equal(validateRange('2026-01-01', addDays('2026-01-01', MAX_DAYS - 1)).ok, true);
});

test('addDays crosses month ends and leap days', () => {
  assert.equal(addDays('2026-02-28', 1), '2026-03-01');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
});

test('date helpers use French abbreviations and detect Mondays and weekends', () => {
  assert.equal(formatDate('2026-03-02'), 'Lun 02/03/2026');
  assert.equal(isMonday('2026-03-02'), true);
  assert.equal(isWeekend('2026-03-01'), true); // Sunday
  assert.equal(isWeekend('2026-03-07'), true); // Saturday
  assert.equal(isWeekend('2026-03-02'), false);
});

test('a row is highlighted on weekends or when marked by hand', () => {
  const weekday = createRow('2026-03-02');
  assert.equal(isHighlighted(weekday), false);
  weekday.marked = true;
  assert.equal(isHighlighted(weekday), true);
  assert.equal(isHighlighted(createRow('2026-03-01')), true);
});

test('autofill chains from the last time column during the first days', () => {
  const result = applyAutofill(['', '', '', '10:00'], 0, 3);
  assert.deepEqual(result, ['07:00', '08:30', '09:00', '10:00']);
});

test('the 30-minute rule only applies during the first 5 days', () => {
  assert.deepEqual(applyAutofill(['', '', '', '10:00'], 4, 3), ['07:00', '08:30', '09:00', '10:00']);
  assert.deepEqual(applyAutofill(['', '', '', '10:00'], 5, 3), ['', '', '09:00', '10:00']);
  assert.deepEqual(applyAutofill(['', '', '09:00', ''], 5, 2), ['', '', '09:00', '']);
  assert.deepEqual(applyAutofill(['', '', '09:00', ''], 4, 2), ['07:00', '08:30', '09:00', '']);
});

test('autofill never overwrites a filled cell and stops the chain there', () => {
  assert.deepEqual(applyAutofill(['', '', '08:45', '10:00'], 0, 3), ['', '', '08:45', '10:00']);
});

test('autofill ignores unparsable input and does not mutate its argument', () => {
  const cells = ['', '', '', 'abc'];
  assert.deepEqual(applyAutofill(cells, 0, 3), ['', '', '', 'abc']);
  const original = ['', '', '', '10:00'];
  applyAutofill(original, 0, 3);
  assert.deepEqual(original, ['', '', '', '10:00']);
});
