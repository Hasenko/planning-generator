import {
  CHECK_COLUMN_COUNT, MAX_DAYS, TIME_COLUMN_COUNT, TINTED_TIME_COLUMN,
  addDays, applyAutofill, createRow, formatDate, formatTime, isHighlighted, isMonday,
  parseTime, validateRange,
} from './logic.js';

const DEFAULT_DAYS = 30;
const FIRST_DATA_COLUMN = 2; // column 1 is the date

// Nothing is stored or sent: the data only lives in this object.
const state = {
  labels: Array(TIME_COLUMN_COUNT + CHECK_COLUMN_COUNT).fill(''),
  rows: [],
};

const $ = (id) => document.getElementById(id);

const RANGE_ERRORS = {
  'invalid-date': 'Veuillez saisir deux dates valides.',
  'end-before-start': 'La date de fin ne peut pas être antérieure à la date de début.',
  'too-long': `La durée est limitée à ${MAX_DAYS} jours.`,
};

function plural(count, word) {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

function todayIso() {
  const now = new Date();
  const pad = (value) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function showMessage(element, text) {
  element.textContent = text ?? '';
  element.hidden = !text;
}

function showView(name) {
  for (const view of ['setup', 'edit', 'print']) {
    $(`view-${view}`).hidden = view !== name;
  }
  window.scrollTo(0, 0);
}

function textCell(text, className) {
  const td = document.createElement('td');
  td.textContent = text;
  if (className) td.className = className;
  return td;
}

function styleRow(tr, row) {
  tr.classList.toggle('highlight', isHighlighted(row));
  tr.classList.toggle('monday', isMonday(row.date));
}

// Setup

function updateDayCount() {
  const result = validateRange($('start-date').value, $('end-date').value);
  $('day-count').textContent = result.ok ? `Durée : ${plural(result.count, 'jour')}` : '';
}

function initSetup() {
  const start = todayIso();
  $('start-date').value = start;
  $('end-date').value = addDays(start, DEFAULT_DAYS - 1);
  updateDayCount();

  $('start-date').addEventListener('input', updateDayCount);
  $('end-date').addEventListener('input', updateDayCount);

  $('setup-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const start = $('start-date').value;
    const result = validateRange(start, $('end-date').value);

    if (!result.ok) {
      showMessage($('setup-error'), RANGE_ERRORS[result.error]);
      return;
    }

    showMessage($('setup-error'), '');
    state.rows = Array.from({ length: result.count }, (_, index) => createRow(addDays(start, index)));
    renderEdit();
    showView('edit');
  });
}

// Edit

function updateTotal() {
  $('edit-total').textContent = `Total : ${plural(state.rows.length, 'jour')}`;
}

function renderEditHead() {
  const head = $('edit-head');
  head.replaceChildren();

  const dateHeader = document.createElement('th');
  dateHeader.textContent = 'Date';
  head.append(dateHeader);

  state.labels.forEach((label, index) => {
    const number = index + FIRST_DATA_COLUMN;
    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = 40;
    input.value = label;
    input.placeholder = `Colonne ${number}`;
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.setAttribute('aria-label', `Nom de la colonne ${number}`);
    input.addEventListener('input', () => { state.labels[index] = input.value; });

    const th = document.createElement('th');
    th.append(input);
    head.append(th);
  });
}

function syncTimeInputs(tr, row) {
  tr.querySelectorAll('input.time').forEach((input, index) => {
    const value = row.cells[index];
    input.value = value;
    if (value !== '' && parseTime(value) === null) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  });
}

function onTimeChange(tr, row, rowIndex, column, input) {
  const raw = input.value.trim();
  const minutes = parseTime(raw);

  row.cells[column] = minutes === null ? raw : formatTime(minutes);
  if (minutes !== null) row.cells = applyAutofill(row.cells, rowIndex, column);
  syncTimeInputs(tr, row);
}

function createDateCell(tr, row) {
  const td = document.createElement('td');

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'mark';
  toggle.title = 'Colorer la ligne';
  toggle.setAttribute('aria-label', `Colorer la ligne du ${formatDate(row.date)}`);
  toggle.setAttribute('aria-pressed', String(row.marked));
  toggle.addEventListener('click', () => {
    row.marked = !row.marked;
    toggle.setAttribute('aria-pressed', String(row.marked));
    styleRow(tr, row);
  });

  td.append(toggle, formatDate(row.date));
  return td;
}

function createEditRow(rowIndex) {
  const row = state.rows[rowIndex];
  const tr = document.createElement('tr');
  tr.append(createDateCell(tr, row));

  for (let column = 0; column < TIME_COLUMN_COUNT; column++) {
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'time';
    input.maxLength = 5;
    input.value = row.cells[column];
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.setAttribute('aria-label', `${formatDate(row.date)}, colonne ${column + FIRST_DATA_COLUMN}`);
    input.addEventListener('change', () => onTimeChange(tr, row, rowIndex, column, input));

    const td = document.createElement('td');
    if (column === TINTED_TIME_COLUMN) td.classList.add('tint');
    td.append(input);
    tr.append(td);
  }

  for (let check = 0; check < CHECK_COLUMN_COUNT; check++) {
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = row.checks[check];
    input.setAttribute(
      'aria-label',
      `${formatDate(row.date)}, colonne ${check + TIME_COLUMN_COUNT + FIRST_DATA_COLUMN}`,
    );
    input.addEventListener('change', () => { row.checks[check] = input.checked; });

    const td = document.createElement('td');
    td.append(input);
    tr.append(td);
  }

  styleRow(tr, row);
  return tr;
}

function renderEdit() {
  renderEditHead();
  const body = $('edit-body');
  body.replaceChildren();
  state.rows.forEach((_, index) => body.append(createEditRow(index)));
  showMessage($('edit-error'), '');
  updateTotal();
}

function initEdit() {
  $('add-row').addEventListener('click', () => {
    if (state.rows.length >= MAX_DAYS) {
      showMessage($('edit-error'), `Le planning est limité à ${MAX_DAYS} jours.`);
      return;
    }
    const last = state.rows[state.rows.length - 1];
    state.rows.push(createRow(addDays(last.date, 1)));
    $('edit-body').append(createEditRow(state.rows.length - 1));
    updateTotal();
  });

  $('restart').addEventListener('click', () => {
    if (!window.confirm('Recommencer efface le planning en cours. Continuer ?')) return;
    state.rows = [];
    state.labels.fill('');
    showView('setup');
  });

  $('finish').addEventListener('click', () => {
    renderPrint();
    showView('print');
  });
}

// Print

function renderPrint() {
  const head = $('print-head');
  head.replaceChildren();
  for (const title of ['Date', ...state.labels]) {
    const th = document.createElement('th');
    th.textContent = title;
    head.append(th);
  }

  const body = $('print-body');
  body.replaceChildren();

  for (const row of state.rows) {
    const tr = document.createElement('tr');
    styleRow(tr, row);
    tr.append(textCell(formatDate(row.date)));
    row.cells.forEach((value, column) => {
      tr.append(textCell(value, column === TINTED_TIME_COLUMN ? 'tint' : ''));
    });
    row.checks.forEach((checked) => tr.append(textCell(checked ? 'X' : '')));
    body.append(tr);
  }

  const totalRow = document.createElement('tr');
  totalRow.className = 'total-row';
  totalRow.append(textCell(`Total : ${plural(state.rows.length, 'jour')}`));
  for (let column = 0; column < state.labels.length; column++) totalRow.append(textCell(''));
  body.append(totalRow);
}

function initPrint() {
  $('back-to-edit').addEventListener('click', () => showView('edit'));
}

// Closing the tab loses the work, so ask first.
window.addEventListener('beforeunload', (event) => {
  if (state.rows.length > 0) {
    event.preventDefault();
    event.returnValue = '';
  }
});

initSetup();
initEdit();
initPrint();
