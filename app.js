const STORAGE_KEY = 'creampie-calculator-settings';
const ALERT_DISMISS_KEY = 'creampie-calculator-alert-dismissed';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const form = document.getElementById('cycle-form');
const results = document.getElementById('results');
const lastPeriodInput = document.getElementById('last-period');
const cycleLengthInput = document.getElementById('cycle-length');
const periodLengthInput = document.getElementById('period-length');
const lutealPhaseInput = document.getElementById('luteal-phase');
const calendarEl = document.getElementById('calendar');
const calendarTitle = document.getElementById('calendar-title');

let calendarMonth = new Date();
let currentCycleData = null;

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  d.setHours(0, 0, 0, 0);
  return d;
}

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function daysBetween(a, b) {
  const ms = startOfDay(b) - startOfDay(a);
  return Math.round(ms / (1000 * 60 * 60 * 24));
}

function formatDate(date) {
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function formatDateShort(date) {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatRange(start, end) {
  const sameMonth = start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear();
  if (sameMonth) {
    return `${MONTH_NAMES[start.getMonth()]} ${start.getDate()} – ${end.getDate()}, ${start.getFullYear()}`;
  }
  return `${formatDateShort(start)} – ${formatDateShort(end)}, ${end.getFullYear()}`;
}

function dateKey(date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function calculateCycle(lastPeriod, cycleLength, periodLength, lutealPhase) {
  const periodStart = startOfDay(lastPeriod);
  const today = startOfDay(new Date());

  const ovulationOffset = cycleLength - lutealPhase;
  const ovulation = addDays(periodStart, ovulationOffset);

  const fertileStart = addDays(ovulation, -5);
  const fertileEnd = ovulation;

  const nextPeriod = addDays(periodStart, cycleLength);
  const periodEnd = addDays(periodStart, periodLength - 1);

  const cycleDay = daysBetween(periodStart, today) + 1;
  const normalizedCycleDay = cycleDay > 0 ? cycleDay : null;

  return {
    periodStart,
    periodEnd,
    ovulation,
    fertileStart,
    fertileEnd,
    nextPeriod,
    cycleLength,
    periodLength,
    lutealPhase,
    cycleDay: normalizedCycleDay,
    ovulationDayNumber: ovulationOffset + 1,
  };
}

function getCycleForOffset(base, cycleOffset) {
  const offset = base.cycleLength * cycleOffset;
  return calculateCycle(
    addDays(base.periodStart, offset),
    base.cycleLength,
    base.periodLength,
    base.lutealPhase,
  );
}

function buildMarkedDays(cycles, monthsAhead = 4) {
  const marks = new Map();

  for (let i = 0; i < monthsAhead; i++) {
    const cycle = getCycleForOffset(cycles[0], i);

    for (let d = 0; d < cycle.periodLength; d++) {
      const day = addDays(cycle.periodStart, d);
      marks.set(dateKey(day), 'period');
    }

    for (let d = 0; d <= daysBetween(cycle.fertileStart, cycle.fertileEnd); d++) {
      const day = addDays(cycle.fertileStart, d);
      const key = dateKey(day);
      if (marks.get(key) !== 'period') {
        marks.set(key, 'fertile');
      }
    }

    marks.set(dateKey(cycle.ovulation), 'ovulation');
  }

  return marks;
}

function getStatus(cycle) {
  const today = startOfDay(new Date());

  if (today >= cycle.periodStart && today <= cycle.periodEnd) {
    return {
      type: 'period',
      message: '🩸 You\'re on your period — rest up and track when it ends.',
    };
  }

  if (today >= cycle.fertileStart && today <= cycle.fertileEnd) {
    if (dateKey(today) === dateKey(cycle.ovulation)) {
      return {
        type: 'ovulation',
        message: '✨ Today is your estimated ovulation day — peak fertility!',
      };
    }
    return {
      type: 'fertile',
      message: '💕 You\'re in your fertile window right now — great time to try!',
    };
  }

  if (today < cycle.fertileStart) {
    const daysUntil = daysBetween(today, cycle.fertileStart);
    return {
      type: 'waiting',
      message: `⏳ Fertile window starts in ${daysUntil} day${daysUntil === 1 ? '' : 's'} (${formatDate(cycle.fertileStart)})`,
    };
  }

  const daysToNext = daysBetween(today, cycle.nextPeriod);
  return {
    type: 'waiting',
    message: `📅 Next cycle starts in about ${daysToNext} day${daysToNext === 1 ? '' : 's'} (${formatDate(cycle.nextPeriod)})`,
  };
}

function getCountdown(cycle) {
  const today = startOfDay(new Date());

  if (today >= cycle.fertileStart && today <= cycle.fertileEnd) {
    if (dateKey(today) === dateKey(cycle.ovulation)) {
      return 'Ovulation day — your highest chance of conception is today and yesterday.';
    }
    const daysToOvulation = daysBetween(today, cycle.ovulation);
    if (daysToOvulation > 0) {
      return `Ovulation in ${daysToOvulation} day${daysToOvulation === 1 ? '' : 's'} — sperm from now can still be waiting.`;
    }
    return 'Final day of fertile window — try today if you haven\'t already.';
  }

  if (today < cycle.fertileStart) {
    const days = daysBetween(today, cycle.fertileStart);
    return `${days} day${days === 1 ? '' : 's'} until your fertile window opens.`;
  }

  return 'This cycle\'s fertile window has passed — watch for your next period or recalculate.';
}

function shouldShowCreamAlert(cycle) {
  const today = startOfDay(new Date());
  const inFertileWindow = today >= cycle.fertileStart && today <= cycle.fertileEnd;
  if (!inFertileWindow) return false;

  try {
    const dismissed = localStorage.getItem(ALERT_DISMISS_KEY);
    if (dismissed === dateKey(today)) return false;
  } catch {
    /* ignore storage errors */
  }

  return true;
}

function showCreamAlert(cycle, status) {
  const alert = document.getElementById('cream-alert');
  const message = document.getElementById('cream-alert-message');

  if (status.type === 'ovulation') {
    message.textContent =
      'Your pie is at peak fluff — today is ovulation day, your highest chance to conceive. Load up!';
  } else {
    message.textContent =
      'You\'re in your fertile window. The pastry is ready — time to fill it with cream for the best shot at baby-making.';
  }

  alert.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function dismissCreamAlert() {
  const alert = document.getElementById('cream-alert');
  alert.classList.add('hidden');
  document.body.style.overflow = '';

  try {
    localStorage.setItem(ALERT_DISMISS_KEY, dateKey(startOfDay(new Date())));
  } catch {
    /* ignore storage errors */
  }
}

function renderResults(cycle) {
  currentCycleData = cycle;
  results.classList.remove('hidden');

  const status = getStatus(cycle);
  const banner = document.getElementById('status-banner');
  banner.className = `status-banner ${status.type}`;
  banner.textContent = status.message;

  if (shouldShowCreamAlert(cycle)) {
    showCreamAlert(cycle, status);
  }

  document.getElementById('fertile-range').textContent = formatRange(cycle.fertileStart, cycle.fertileEnd);
  document.getElementById('fertile-detail').textContent =
    `Cycle day ${cycle.ovulationDayNumber - 5}–${cycle.ovulationDayNumber} · Best days are 2 days before ovulation`;

  document.getElementById('ovulation-date').textContent = formatDate(cycle.ovulation);
  document.getElementById('ovulation-detail').textContent =
    `Estimated cycle day ${cycle.ovulationDayNumber} of ${cycle.cycleLength}`;

  document.getElementById('next-period').textContent = formatDate(cycle.nextPeriod);
  document.getElementById('cycle-day').textContent = cycle.cycleDay
    ? `Today is cycle day ${cycle.cycleDay}`
    : 'Enter a recent period start date';

  document.getElementById('countdown').textContent = getCountdown(cycle);

  renderUpcoming(cycle);
  calendarMonth = new Date(cycle.fertileStart);
  renderCalendar(cycle);
}

function renderUpcoming(baseCycle) {
  const container = document.getElementById('upcoming-cycles');
  container.innerHTML = '';

  for (let i = 1; i <= 3; i++) {
    const cycle = getCycleForOffset(baseCycle, i);
    const item = document.createElement('div');
    item.className = 'upcoming-item';
    item.innerHTML = `
      <span class="cycle-label">Cycle +${i}</span>
      <span class="peak">Peak: ${formatDateShort(cycle.ovulation)}</span>
      <span class="dates">
        Fertile ${formatDateShort(cycle.fertileStart)} – ${formatDateShort(cycle.fertileEnd)}
        · Period ~${formatDateShort(cycle.periodStart)}
      </span>
    `;
    container.appendChild(item);
  }
}

function renderCalendar(cycle) {
  const marks = buildMarkedDays([cycle]);
  const today = startOfDay(new Date());
  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth();

  calendarTitle.textContent = `${MONTH_NAMES[month]} ${year}`;
  calendarEl.innerHTML = '';

  DAY_NAMES.forEach((name) => {
    const el = document.createElement('div');
    el.className = 'cal-day-name';
    el.textContent = name;
    calendarEl.appendChild(el);
  });

  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  for (let i = 0; i < firstDay.getDay(); i++) {
    const empty = document.createElement('div');
    empty.className = 'cal-day empty';
    calendarEl.appendChild(empty);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month, day);
    const key = dateKey(date);
    const mark = marks.get(key);

    const el = document.createElement('div');
    el.className = 'cal-day';
    el.setAttribute('role', 'gridcell');
    el.textContent = day;

    if (mark) el.classList.add(mark);
    if (dateKey(date) === dateKey(today)) el.classList.add('today');

    calendarEl.appendChild(el);
  }
}

function bindSliders() {
  const pairs = [
    ['cycle-length', 'cycle-length-value', ' days'],
    ['period-length', 'period-length-value', ' days'],
    ['luteal-phase', 'luteal-phase-value', ' days'],
  ];

  pairs.forEach(([inputId, outputId, suffix]) => {
    const input = document.getElementById(inputId);
    const output = document.getElementById(outputId);
    const update = () => {
      output.textContent = `${input.value}${suffix}`;
    };
    input.addEventListener('input', update);
    update();
  });
}

function saveSettings(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    /* ignore storage errors */
  }
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function runCalculation() {
  const lastPeriod = lastPeriodInput.value;
  if (!lastPeriod) {
    lastPeriodInput.focus();
    return;
  }

  const cycleLength = Number(cycleLengthInput.value);
  const periodLength = Number(periodLengthInput.value);
  const lutealPhase = Number(lutealPhaseInput.value);

  if (lutealPhase >= cycleLength) {
    alert('Luteal phase must be shorter than your cycle length.');
    return;
  }

  const settings = { lastPeriod, cycleLength, periodLength, lutealPhase };
  saveSettings(settings);

  const cycle = calculateCycle(new Date(lastPeriod + 'T12:00:00'), cycleLength, periodLength, lutealPhase);
  renderResults(cycle);
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  runCalculation();
});

document.getElementById('prev-month').addEventListener('click', () => {
  if (!currentCycleData) return;
  calendarMonth.setMonth(calendarMonth.getMonth() - 1);
  renderCalendar(currentCycleData);
});

document.getElementById('next-month').addEventListener('click', () => {
  if (!currentCycleData) return;
  calendarMonth.setMonth(calendarMonth.getMonth() + 1);
  renderCalendar(currentCycleData);
});

document.getElementById('cream-alert-close').addEventListener('click', dismissCreamAlert);
document.getElementById('cream-alert-ok').addEventListener('click', dismissCreamAlert);
document.querySelector('.cream-alert-backdrop').addEventListener('click', dismissCreamAlert);

bindSliders();

const saved = loadSettings();
if (saved) {
  lastPeriodInput.value = saved.lastPeriod;
  cycleLengthInput.value = saved.cycleLength;
  periodLengthInput.value = saved.periodLength;
  lutealPhaseInput.value = saved.lutealPhase;
  document.getElementById('cycle-length-value').textContent = `${saved.cycleLength} days`;
  document.getElementById('period-length-value').textContent = `${saved.periodLength} days`;
  document.getElementById('luteal-phase-value').textContent = `${saved.lutealPhase} days`;
  runCalculation();
} else {
  const twoWeeksAgo = new Date();
  twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);
  lastPeriodInput.value = twoWeeksAgo.toISOString().slice(0, 10);
  lastPeriodInput.max = new Date().toISOString().slice(0, 10);
}