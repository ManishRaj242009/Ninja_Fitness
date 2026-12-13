// ---------- Storage ----------
let entries = JSON.parse(localStorage.getItem('fitstreakEntries')) || [];
let weeklyGoal = parseInt(localStorage.getItem('fitstreakGoal'), 10) || 150;

function saveData() {
  localStorage.setItem('fitstreakEntries', JSON.stringify(entries));
  localStorage.setItem('fitstreakGoal', String(weeklyGoal));
}

// ---------- Element references ----------
const form = document.getElementById('entryForm');
const editIdInput = document.getElementById('editId');
const dateInput = document.getElementById('date');
const activityInput = document.getElementById('activity');
const minutesInput = document.getElementById('minutes');
const energyInput = document.getElementById('energy');
const formError = document.getElementById('formError');
const formTitle = document.getElementById('formTitle');
const submitBtn = document.getElementById('submitBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');

const historyList = document.getElementById('historyList');
const emptyMsg = document.getElementById('emptyMsg');
const searchBox = document.getElementById('searchBox');
const filterType = document.getElementById('filterType');
const fromDate = document.getElementById('fromDate');
const toDate = document.getElementById('toDate');
const clearFiltersBtn = document.getElementById('clearFiltersBtn');

const goalInput = document.getElementById('goalInput');
const saveGoalBtn = document.getElementById('saveGoalBtn');
const goalText = document.getElementById('goalText');
const progressBar = document.getElementById('progressBar');
const totalMinutesEl = document.getElementById('totalMinutes');
const totalEntriesEl = document.getElementById('totalEntries');
const avgEnergyEl = document.getElementById('avgEnergy');
const alertsBox = document.getElementById('alerts');
const canvas = document.getElementById('chart');

// ---------- Date helpers ----------
function todayString() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

function parseDate(str) {
  const parts = str.split('-');
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function startOfWeek() {
  // Week starts on Monday
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  const day = d.getDay();
  const diff = day === 0 ? 6 : day - 1;
  d.setDate(d.getDate() - diff);
  return d;
}

function daysBetween(a, b) {
  return Math.round((b - a) / 86400000);
}

function formatDate(str) {
  return parseDate(str).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric'
  });
}

// ---------- Feature 1: validation ----------
function validate(date, activity, minutes, energy) {
  if (!date) return 'Please choose a date.';
  if (date > todayString()) return 'The date cannot be in the future.';
  if (!activity) return 'Please choose an activity.';
  if (minutes === '' || isNaN(minutes)) return 'Please enter the minutes.';
  if (Number(minutes) <= 0) return 'Minutes must be more than zero.';
  if (Number(minutes) > 1440) return 'Minutes cannot be more than 1440 in a day.';
  if (energy === '' || isNaN(energy)) return 'Please enter your energy level.';
  if (Number(energy) < 1 || Number(energy) > 5) return 'Energy must be between 1 and 5.';
  return '';
}

// ---------- Features 1 and 3: add and edit ----------
form.addEventListener('submit', function (e) {
  e.preventDefault();

  const error = validate(
    dateInput.value,
    activityInput.value,
    minutesInput.value,
    energyInput.value
  );
  if (error) {
    formError.textContent = error;
    return;
  }
  formError.textContent = '';

  const record = {
    id: editIdInput.value ? Number(editIdInput.value) : Date.now(),
    date: dateInput.value,
    activity: activityInput.value,
    minutes: Number(minutesInput.value),
    energy: Number(energyInput.value)
  };

  if (editIdInput.value) {
    entries = entries.map(function (item) {
      return item.id === record.id ? record : item;
    });
  } else {
    entries.push(record);
  }

  saveData();
  resetForm();
  renderAll();
});

function resetForm() {
  form.reset();
  editIdInput.value = '';
  formTitle.textContent = 'Add activity';
  submitBtn.textContent = 'Add entry';
  cancelEditBtn.classList.add('hidden');
  formError.textContent = '';
  dateInput.max = todayString();
  dateInput.value = todayString();
}

cancelEditBtn.addEventListener('click', resetForm);

function startEdit(id) {
  const item = entries.find(function (x) { return x.id === id; });
  if (!item) return;
  editIdInput.value = item.id;
  dateInput.value = item.date;
  activityInput.value = item.activity;
  minutesInput.value = item.minutes;
  energyInput.value = item.energy;
  formTitle.textContent = 'Edit activity';
  submitBtn.textContent = 'Save changes';
  cancelEditBtn.classList.remove('hidden');
  window.scrollTo({ top: form.offsetTop - 20, behavior: 'smooth' });
}

function deleteEntry(id) {
  if (!confirm('Delete this entry?')) return;
  entries = entries.filter(function (x) { return x.id !== id; });
  saveData();
  renderAll();
}

// ---------- Features 2 and 4: history, filter, search ----------
function getFilteredEntries() {
  const text = searchBox.value.trim().toLowerCase();
  const type = filterType.value;
  const from = fromDate.value;
  const to = toDate.value;

  return entries
    .filter(function (item) {
      if (text && item.activity.toLowerCase().indexOf(text) === -1) return false;
      if (type && item.activity !== type) return false;
      if (from && item.date < from) return false;
      if (to && item.date > to) return false;
      return true;
    })
    .sort(function (a, b) {
      if (a.date === b.date) return b.id - a.id;
      return a.date < b.date ? 1 : -1; // newest first
    });
}

function renderHistory() {
  const list = getFilteredEntries();
  historyList.innerHTML = '';
  emptyMsg.classList.toggle('hidden', list.length > 0);

  list.forEach(function (item) {
    const li = document.createElement('li');

    const info = document.createElement('div');
    info.className = 'entry-info';
    const title = document.createElement('strong');
    title.textContent = item.activity + ' - ' + item.minutes + ' min';
    const meta = document.createElement('span');
    meta.textContent = formatDate(item.date) + ' | Energy ' + item.energy + '/5';
    info.appendChild(title);
    info.appendChild(meta);

    const actions = document.createElement('div');
    actions.className = 'entry-actions';
    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', function () { startEdit(item.id); });
    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'danger';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', function () { deleteEntry(item.id); });
    actions.appendChild(editBtn);
    actions.appendChild(delBtn);

    li.appendChild(info);
    li.appendChild(actions);
    historyList.appendChild(li);
  });
}

[searchBox, filterType, fromDate, toDate].forEach(function (el) {
  el.addEventListener('input', renderHistory);
});

clearFiltersBtn.addEventListener('click', function () {
  searchBox.value = '';
  filterType.value = '';
  fromDate.value = '';
  toDate.value = '';
  renderHistory();
});

// ---------- Feature 5: goal and dashboard ----------
saveGoalBtn.addEventListener('click', function () {
  const value = parseInt(goalInput.value, 10);
  if (isNaN(value) || value <= 0) {
    alert('Please enter a goal greater than zero.');
    return;
  }
  weeklyGoal = value;
  saveData();
  renderAll();
});

function minutesThisWeek() {
  const weekStart = startOfWeek();
  return entries.reduce(function (sum, item) {
    return parseDate(item.date) >= weekStart ? sum + item.minutes : sum;
  }, 0);
}

function renderDashboard() {
  const weekMinutes = minutesThisWeek();
  const percent = Math.min(100, Math.round((weekMinutes / weeklyGoal) * 100));

  goalInput.value = weeklyGoal;
  goalText.textContent = weekMinutes + ' of ' + weeklyGoal + ' minutes this week (' + percent + '%)';
  progressBar.style.width = percent + '%';
  progressBar.classList.toggle('done', weekMinutes >= weeklyGoal);

  const total = entries.reduce(function (s, x) { return s + x.minutes; }, 0);
  const avg = entries.length
    ? (entries.reduce(function (s, x) { return s + x.energy; }, 0) / entries.length).toFixed(1)
    : 0;

  totalMinutesEl.textContent = total;
  totalEntriesEl.textContent = entries.length;
  avgEnergyEl.textContent = avg;
}

// Bar chart: minutes for each of the last 7 days, drawn on the canvas
function renderChart() {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const key = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
      .toISOString().slice(0, 10);
    const mins = entries
      .filter(function (x) { return x.date === key; })
      .reduce(function (s, x) { return s + x.minutes; }, 0);
    days.push({
      label: d.toLocaleDateString('en-IN', { weekday: 'short' }),
      mins: mins
    });
  }

  const maxMins = Math.max(30, Math.max.apply(null, days.map(function (d) { return d.mins; })));
  const padLeft = 40, padBottom = 30, padTop = 24, padRight = 10;
  const chartW = W - padLeft - padRight;
  const chartH = H - padTop - padBottom;
  const slot = chartW / days.length;
  const barW = slot * 0.6;

  ctx.font = '13px Arial';
  ctx.fillStyle = '#52606d';
  ctx.textAlign = 'left';
  ctx.fillText('Minutes per day (last 7 days)', padLeft, 14);

  // Axis line
  ctx.strokeStyle = '#c4ccd4';
  ctx.beginPath();
  ctx.moveTo(padLeft, padTop + chartH);
  ctx.lineTo(W - padRight, padTop + chartH);
  ctx.stroke();

  // Max label
  ctx.textAlign = 'right';
  ctx.fillText(String(maxMins), padLeft - 6, padTop + 10);
  ctx.fillText('0', padLeft - 6, padTop + chartH);

  days.forEach(function (day, i) {
    const barH = (day.mins / maxMins) * chartH;
    const x = padLeft + i * slot + (slot - barW) / 2;
    const y = padTop + chartH - barH;

    ctx.fillStyle = '#43a047';
    ctx.fillRect(x, y, barW, barH);

    ctx.fillStyle = '#1f2933';
    ctx.textAlign = 'center';
    ctx.fillText(day.label, x + barW / 2, H - 10);
    if (day.mins > 0) {
      ctx.fillText(String(day.mins), x + barW / 2, y - 4);
    }
  });
}

// ---------- Feature 6: smart alerts ----------
function addAlert(type, message) {
  const div = document.createElement('div');
  div.className = 'alert ' + type;
  div.textContent = message;
  alertsBox.appendChild(div);
}

function renderAlerts() {
  alertsBox.innerHTML = '';

  if (entries.length === 0) {
    addAlert('info', 'Welcome to FitStreak! Add your first activity to get started.');
    return;
  }

  // Date-based alert: days since last activity
  const lastDate = entries.reduce(function (latest, x) {
    return x.date > latest ? x.date : latest;
  }, entries[0].date);
  const today = parseDate(todayString());
  const gap = daysBetween(parseDate(lastDate), today);
  if (gap >= 3) {
    addAlert('warning', 'No activity logged for ' + gap + ' days. Time to move!');
  }

  // Data-based alert: goal progress
  const weekMinutes = minutesThisWeek();
  const remaining = weeklyGoal - weekMinutes;
  if (remaining <= 0) {
    addAlert('success', 'Goal reached! You did ' + weekMinutes + ' minutes this week. Great job!');
  } else {
    addAlert('info', 'You are ' + remaining + ' minutes short of this week\'s goal.');
  }

  // Streak alert: consecutive days with activity
  const dateSet = {};
  entries.forEach(function (x) { dateSet[x.date] = true; });
  let streak = 0;
  const cursor = new Date(today);
  if (!dateSet[todayString()]) cursor.setDate(cursor.getDate() - 1);
  while (true) {
    const key = new Date(cursor.getTime() - cursor.getTimezoneOffset() * 60000)
      .toISOString().slice(0, 10);
    if (!dateSet[key]) break;
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  if (streak >= 2) {
    addAlert('success', streak + '-day streak! Keep it going.');
  }
}

// ---------- Start ----------
function renderAll() {
  renderHistory();
  renderDashboard();
  renderChart();
  renderAlerts();
}

resetForm();
renderAll();
