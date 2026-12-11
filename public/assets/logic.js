// Planning rules, with no DOM access so they can be tested on their own.
//
// Table layout: column 1 is the date, columns 2-5 hold times (indexes 0-3 here),
// columns 6-8 are checkboxes. That makes 8 columns in total.

export const TIME_COLUMN_COUNT = 4;
export const CHECK_COLUMN_COUNT = 3;
export const MAX_DAYS = 366;

// Index of the time column drawn with a tint (the 4th column of the table).
export const TINTED_TIME_COLUMN = 2;

// Entering a time in column `from` fills `to` (if empty) with that time minus `offsetMinutes`.
// A rule can trigger the next one. `firstDaysOnly` limits a rule to the first N days.
export const AUTOFILL_RULES = [
  { from: 3, to: 2, offsetMinutes: 60 },
  { from: 2, to: 1, offsetMinutes: 30, firstDaysOnly: 5 },
  { from: 1, to: 0, offsetMinutes: 90 },
];

const DAY_MS = 24 * 60 * 60 * 1000;
const DAY_ABBREVIATIONS = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];

// Times

// Accepts "8:30", "08:30", "8h30" and "8h". Returns minutes since midnight, or null.
export function parseTime(text) {
  const match = /^(\d{1,2})\s*[:hH]\s*(\d{2})?$/.exec(String(text).trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = match[2] === undefined ? 0 : Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

export function formatTime(totalMinutes) {
  const wrapped = ((totalMinutes % 1440) + 1440) % 1440;
  const hours = Math.floor(wrapped / 60);
  const minutes = wrapped % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

// Returns a new array of time cells after an entry in column `changedIndex`.
// Never overwrites a filled cell.
export function applyAutofill(cells, dayIndex, changedIndex) {
  const result = [...cells];
  let current = changedIndex;

  while (true) {
    const rule = AUTOFILL_RULES.find((candidate) => candidate.from === current);
    if (!rule) break;
    if (rule.firstDaysOnly !== undefined && dayIndex >= rule.firstDaysOnly) break;

    const source = parseTime(result[current]);
    if (source === null) break;
    if (result[rule.to].trim() !== '') break;

    result[rule.to] = formatTime(source - rule.offsetMinutes);
    current = rule.to;
  }

  return result;
}

// Dates are "YYYY-MM-DD" strings, computed in UTC so time zones never shift a day.

function toUtcTimestamp(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const timestamp = Date.UTC(year, month - 1, day);
  const check = new Date(timestamp);
  const isRealDate =
    check.getUTCFullYear() === year && check.getUTCMonth() === month - 1 && check.getUTCDate() === day;
  return isRealDate ? timestamp : null;
}

// Both ends are included. Errors are codes; the interface turns them into text.
export function validateRange(startIso, endIso) {
  const start = toUtcTimestamp(startIso);
  const end = toUtcTimestamp(endIso);
  if (start === null || end === null) return { ok: false, error: 'invalid-date' };
  if (end < start) return { ok: false, error: 'end-before-start' };

  const count = Math.round((end - start) / DAY_MS) + 1;
  if (count > MAX_DAYS) return { ok: false, error: 'too-long', count };
  return { ok: true, count };
}

export function addDays(iso, days) {
  return new Date(toUtcTimestamp(iso) + days * DAY_MS).toISOString().slice(0, 10);
}

function weekday(iso) {
  return new Date(toUtcTimestamp(iso)).getUTCDay();
}

// "Lun 02/03/2026"
export function formatDate(iso) {
  const [year, month, day] = iso.split('-');
  return `${DAY_ABBREVIATIONS[weekday(iso)]} ${day}/${month}/${year}`;
}

export const isWeekend = (iso) => weekday(iso) === 0 || weekday(iso) === 6;
export const isMonday = (iso) => weekday(iso) === 1;

// Rows

export function createRow(iso) {
  return {
    date: iso,
    cells: Array(TIME_COLUMN_COUNT).fill(''),
    checks: Array(CHECK_COLUMN_COUNT).fill(false),
    marked: false,
  };
}

export const isHighlighted = (row) => isWeekend(row.date) || row.marked;
