const $ = id => document.getElementById(id);
const TYPES = ['Walking', 'Running', 'Cycling', 'Sports', 'Yoga', 'Gym', 'Swimming', 'Other'];

let entries = JSON.parse(localStorage.getItem('fitstreakEntries') || '[]');
let goal = Number(localStorage.getItem('fitstreakGoal')) || 150;
let editId = null;

// Date as YYYY-MM-DD, n days before today (local time)
function day(n = 0) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function save() {
  localStorage.setItem('fitstreakEntries', JSON.stringify(entries));
  localStorage.setItem('fitstreakGoal', goal);
}

function add(parent, tag, text, cls) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (cls) el.className = cls;
  parent.appendChild(el);
  return el;
}

TYPES.forEach(t => { add($('activity'), 'option', t); add($('fType'), 'option', t); });

function resetForm() {
  $('form').reset();
  $('date').value = $('date').max = day();
  editId = null;
  $('formTitle').textContent = 'Log training';
  $('submitBtn').textContent = 'Add entry';
  $('cancel').hidden = true;
  $('error').textContent = '';
}

$('form').onsubmit = e => {
  e.preventDefault();
  const date = $('date').value;
  const activity = $('activity').value;
  const minutes = Number($('minutes').value);
  const energy = Number($('energy').value);
  let error = '';
  if (!date || date > day() || date < '2000-01-01') error = 'Choose a real date, not in the future.';
  else if (!activity) error = 'Choose an activity.';
  else if (!(minutes > 0 && minutes <= 1440)) error = 'Minutes must be between 1 and 1440.';
  else if (![1, 2, 3, 4, 5].includes(energy)) error = 'Energy must be a whole number from 1 to 5.';
  if (error) { $('error').textContent = error; return; }

  const record = { id: editId || Date.now(), date, activity, minutes, energy };
  entries = entries.filter(x => x.id !== record.id).concat(record);
  save();
  resetForm();
  render();
};

function edit(item) {
  editId = item.id;
  ['date', 'activity', 'minutes', 'energy'].forEach(k => $(k).value = item[k]);
  $('formTitle').textContent = 'Edit training';
  $('submitBtn').textContent = 'Save changes';
  $('cancel').hidden = false;
  $('form').scrollIntoView({ behavior: 'smooth' });
}

function renderHistory() {
  const type = $('fType').value, from = $('from').value, to = $('to').value;
  const rows = entries
    .filter(x => (!type || x.activity === type) && (!from || x.date >= from) && (!to || x.date <= to))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  $('list').innerHTML = '';
  if (!rows.length) add($('list'), 'li', entries.length ? 'No entries match these filters.' : 'No training logged yet.');
  rows.forEach(item => {
    const li = add($('list'), 'li');
    const info = add(li, 'div', item.activity + ', ' + item.minutes + ' min');
    add(info, 'small', item.date + ', energy ' + item.energy + '/5');
    const actions = add(li, 'div');
    add(actions, 'button', 'Edit', 'ghost').onclick = () => edit(item);
    add(actions, 'button', 'Delete').onclick = () => {
      if (!confirm('Delete this entry?')) return;
      entries = entries.filter(x => x.id !== item.id);
      if (editId === item.id) resetForm();
      save();
      render();
    };
  });
}

function render() {
  // "This week" = today and the 6 days before it
  const week = entries.filter(x => x.date >= day(6) && x.date <= day());
  const total = week.reduce((s, x) => s + x.minutes, 0);
  const percent = Math.min(100, Math.floor(total / goal * 100));
  const belt = percent >= 100 ? ['Black belt', '#ffc94d'] : percent >= 66 ? ['Green belt', '#3ddc84'] : percent >= 33 ? ['Yellow belt', '#ffe14d'] : ['White belt', '#f4f2ff'];

  const dates = new Set(entries.map(x => x.date));
  let streak = 0;
  for (let i = dates.has(day()) ? 0 : 1; dates.has(day(i)); i++) streak++;

  $('weekMin').textContent = total;
  $('activeDays').textContent = new Set(week.map(x => x.date)).size;
  $('streak').textContent = streak;
  $('percent').textContent = percent + '%';
  $('belt').textContent = belt[0];
  $('ring').style.setProperty('--p', percent + '%');
  $('ring').style.setProperty('--belt', belt[1]);
  $('goalText').textContent = total + ' of ' + goal + ' minutes';
  $('goal').value = goal;

  // Chart: minutes by activity type
  const sums = {};
  week.forEach(x => sums[x.activity] = (sums[x.activity] || 0) + x.minutes);
  const max = Math.max(...Object.values(sums), 1);
  $('chart').innerHTML = '';
  if (!week.length) add($('chart'), 'p', 'Log an activity to see your chart.');
  Object.keys(sums).forEach(name => {
    const row = add($('chart'), 'div', name + ': ' + sums[name] + ' min', 'bar');
    add(row, 'i').style.width = (sums[name] / max * 100) + '%';
  });

  // Smart alerts
  const box = $('alerts');
  box.innerHTML = '';
  if (!entries.length) add(box, 'p', 'Welcome, ninja. Log your first training to begin.');
  else {
    const last = entries.map(x => x.date).sort().pop();
    const gap = Math.round((new Date(day()) - new Date(last)) / 86400000);
    if (gap >= 3) add(box, 'p', 'No activity logged for ' + gap + ' days. Time to move!', 'warn');
    add(box, 'p', total < goal
      ? "You're " + (goal - total) + " minutes short of this week's goal."
      : "Weekly goal reached. Black belt earned!");
  }
  renderHistory();
}

$('saveGoal').onclick = () => {
  const value = Number($('goal').value);
  if (!(value > 0)) { alert('Enter a goal above zero.'); return; }
  goal = value;
  save();
  render();
};
$('cancel').onclick = resetForm;
['fType', 'from', 'to'].forEach(id => $(id).oninput = renderHistory);
$('clear').onclick = () => { $('fType').value = $('from').value = $('to').value = ''; renderHistory(); };

resetForm();
render();
