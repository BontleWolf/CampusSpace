// ============================================================
//  Timetable — calendar grid + week navigation + add/remove
// ============================================================

// ---------- Constants ----------
const DAY_START = 6;   // grid starts at 06:00
const DAY_END   = 22;  // grid ends at 22:00
const PX_PER_HOUR = 70;
const MIN_BLOCK_HEIGHT = 34;

// ---------- State ----------
// ---------- DUMMY DATA (delete when backend is ready) ----------
const DUMMY_MODULES = [
  { id: '1', code: 'CSC301', name: 'Programming III',       day: 1, start: '08:00', end: '09:30', venue: 'Building 5, Room 203', lecturer: 'Dr. Nkosi',    color: 'red'    },
  { id: '2', code: 'MAT201', name: 'Linear Algebra',        day: 1, start: '10:00', end: '11:30', venue: 'Building 3, Room 112', lecturer: 'Prof. Dlamini', color: 'blue'   },
  { id: '3', code: 'INF202', name: 'Database Systems',      day: 1, start: '14:00', end: '16:00', venue: 'Building 5, Lab 4',    lecturer: 'Ms. Mokoena',  color: 'green'  },
  { id: '4', code: 'CSC301', name: 'Programming III — Prac',day: 2, start: '09:00', end: '11:00', venue: 'Building 5, Lab 2',    lecturer: 'Dr. Nkosi',    color: 'red'    },
  { id: '5', code: 'MAT201', name: 'Linear Algebra',        day: 2, start: '13:00', end: '14:30', venue: 'Building 3, Room 112', lecturer: 'Prof. Dlamini', color: 'blue'   },
  { id: '6', code: 'INF202', name: 'Database Systems',      day: 3, start: '08:00', end: '10:00', venue: 'Building 5, Lab 4',    lecturer: 'Ms. Mokoena',  color: 'green'  },
  { id: '7', code: 'CSC301', name: 'Programming III',       day: 3, start: '11:00', end: '12:30', venue: 'Building 5, Room 203', lecturer: 'Dr. Nkosi',    color: 'red'    },
  { id: '8', code: 'STA101', name: 'Statistics I',          day: 3, start: '14:00', end: '15:30', venue: 'Building 2, Room 305', lecturer: 'Mr. Sithole',  color: 'purple' },
  { id: '9', code: 'CSC301', name: 'Programming III — Tut', day: 4, start: '09:00', end: '10:00', venue: 'Building 5, Room 210', lecturer: 'Dr. Nkosi',    color: 'red'    },
  { id: '10',code: 'INF202', name: 'Database Systems',      day: 4, start: '13:00', end: '15:00', venue: 'Building 5, Lab 4',    lecturer: 'Ms. Mokoena',  color: 'green'  },
  { id: '11',code: 'STA101', name: 'Statistics I',          day: 5, start: '08:00', end: '10:00', venue: 'Building 2, Room 305', lecturer: 'Mr. Sithole',  color: 'purple' },
  { id: '12',code: 'MAT201', name: 'Linear Algebra',        day: 5, start: '11:00', end: '12:00', venue: 'Building 3, Room 112', lecturer: 'Prof. Dlamini', color: 'blue'   },
];

// If localStorage is empty, seed it with the dummy data once
if (!localStorage.getItem('timetableModules')) {
  localStorage.setItem('timetableModules', JSON.stringify(DUMMY_MODULES));
}
// -----------------------------------------------------------
let modules = loadModules();       // { id, code, name, day(1-5), start, end, venue, lecturer, color }
let weekOffset = 0;                // 0 = current week, -1 = last, +1 = next

// ---------- Element refs ----------
const sidebar = document.getElementById('sidebar');
const main = document.getElementById('main');
const toggleBtn = document.getElementById('sidebarToggle');
const logoutBtn = document.getElementById('logoutBtn');
const calHeader = document.getElementById('calHeader');
const calGrid = document.getElementById('calGrid');
const weekRange = document.getElementById('weekRange');
const prevWeek = document.getElementById('prevWeek');
const nextWeek = document.getElementById('nextWeek');
const todayBtn = document.getElementById('todayBtn');
const legend = document.getElementById('modulesLegend');
const modulesCount = document.getElementById('modulesCount');

const addModal = document.getElementById('addModal');
const addModuleBtn = document.getElementById('addModuleBtn');
const closeModal = document.getElementById('closeModal');
const cancelModal = document.getElementById('cancelModal');
const addForm = document.getElementById('addModuleForm');
const modalError = document.getElementById('modalError');

const actionModal = document.getElementById('actionModal');
const actionTitle = document.getElementById('actionTitle');
const actionInfo = document.getElementById('actionInfo');
const closeAction = document.getElementById('closeAction');
const cancelAction = document.getElementById('cancelAction');
const removeModuleBtn = document.getElementById('removeModuleBtn');

let selectedModuleId = null;

// ---------- Sidebar ----------
const savedState = localStorage.getItem('sidebarCollapsed');
if (savedState === 'true') {
  sidebar.classList.add('collapsed');
  main.classList.add('expanded');
}

toggleBtn.addEventListener('click', () => {
  sidebar.classList.toggle('collapsed');
  main.classList.toggle('expanded');
  localStorage.setItem('sidebarCollapsed', sidebar.classList.contains('collapsed'));
});

if (window.innerWidth < 900) {
  sidebar.classList.add('collapsed');
  main.classList.add('expanded');
}

logoutBtn.addEventListener('click', () => {
  if (!confirm('Are you sure you want to log out?')) return;
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = 'login.html';
});

// ---------- Week navigation ----------
prevWeek.addEventListener('click', () => { weekOffset--; renderCalendar(); });
nextWeek.addEventListener('click', () => { weekOffset++; renderCalendar(); });
todayBtn.addEventListener('click', () => { weekOffset = 0; renderCalendar(); });

// ---------- Date helpers ----------
function getMondayOfCurrentWeek() {
  const d = new Date();
  const day = d.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  const diff = day === 0 ? -6 : 1 - day; // move back to Monday
  const monday = new Date(d);
  monday.setDate(d.getDate() + diff);
  monday.setHours(0, 0, 0, 0);
  return monday;
}

function getWeekDays() {
  const monday = getMondayOfCurrentWeek();
  monday.setDate(monday.getDate() + weekOffset * 7);
  const days = [];
  for (let i = 0; i < 5; i++) { // Mon-Fri
    const day = new Date(monday);
    day.setDate(monday.getDate() + i);
    days.push(day);
  }
  return days;
}

function formatRange(days) {
  const first = days[0];
  const last = days[4];
  const monthFmt = { month: 'short' };
  const fmt = (d) => d.toLocaleDateString('en-ZA', { weekday: 'short', day: 'numeric', month: 'short' });
  return `${fmt(first)} – ${fmt(last)} ${last.getFullYear()}`;
}

function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() &&
         a.getMonth() === b.getMonth() &&
         a.getDate() === b.getDate();
}

// ---------- Render header (day names + dates) ----------
function renderHeader() {
  // Remove old day headers (keep the gutter head)
  calHeader.querySelectorAll('.cal-day-head').forEach(el => el.remove());

  const days = getWeekDays();
  const today = new Date();

  days.forEach((d, i) => {
    const head = document.createElement('div');
    head.className = 'cal-day-head';
    if (isSameDay(d, today)) head.classList.add('today');

    const name = d.toLocaleDateString('en-ZA', { weekday: 'short' });
    const dateNum = d.getDate();

    head.innerHTML = `
      <span class="cal-day-name">${name}</span>
      <span class="cal-day-date">${dateNum}</span>
    `;
    calHeader.appendChild(head);
  });

  weekRange.textContent = formatRange(days);
}

// ---------- Render grid (gutter + 5 day columns + now line) ----------
function renderGrid() {
  calGrid.innerHTML = '';

  const gridHeight = (DAY_END - DAY_START) * PX_PER_HOUR;
  calGrid.style.height = `${gridHeight}px`;

  // Time gutter
  const gutter = document.createElement('div');
  gutter.className = 'cal-gutter';
  for (let h = DAY_START; h < DAY_END; h++) {
    const lbl = document.createElement('div');
    lbl.className = 'cal-hour-label';
    lbl.style.top = `${(h - DAY_START) * PX_PER_HOUR}px`;
    lbl.textContent = `${String(h).padStart(2, '0')}:00`;
    gutter.appendChild(lbl);
  }
  calGrid.appendChild(gutter);

  // Day columns
  const days = getWeekDays();
  const today = new Date();

  days.forEach((d, i) => {
    const col = document.createElement('div');
    col.className = 'cal-col';
    col.dataset.day = String(i + 1);
    if (isSameDay(d, today)) col.classList.add('today');
    calGrid.appendChild(col);
  });
}

// ---------- Render module blocks ----------
function renderBlocks() {
  // Clear existing blocks
  document.querySelectorAll('.cal-col .cal-block').forEach(b => b.remove());

  const days = getWeekDays();
  const today = new Date();

  modules.forEach(mod => {
    const col = calGrid.querySelector(`.cal-col[data-day="${mod.day}"]`);
    if (!col) return;

    const startMin = timeToMinutes(mod.start);
    const endMin   = timeToMinutes(mod.end);
    const gridStartMin = DAY_START * 60;

    // Skip if outside the visible grid hours
    if (endMin <= gridStartMin || startMin >= DAY_END * 60) return;

    const top    = ((startMin - gridStartMin) / 60) * PX_PER_HOUR;
    const height = ((endMin - startMin) / 60) * PX_PER_HOUR;

    const block = document.createElement('div');
    block.className = `cal-block cal-${mod.color}`;
    block.style.top = `${top}px`;
    block.style.height = `${Math.max(height - 2, MIN_BLOCK_HEIGHT)}px`;
    block.dataset.id = mod.id;

    block.innerHTML = `
      <span class="cb-code">${mod.code}</span>
      <span class="cb-time">${mod.start} – ${mod.end}</span>
      ${mod.name ? `<span class="cb-name">${mod.name}</span>` : ''}
      ${mod.venue ? `<span class="cb-meta">${mod.venue}</span>` : ''}
    `;

    block.addEventListener('click', () => openActionModal(mod.id));
    col.appendChild(block);
  });

  // Current time line (only if today is in the visible week)
  renderNowLine(days, today);
}

// ---------- Now indicator ----------
function renderNowLine(days, today) {
  const todayInWeek = days.some(d => isSameDay(d, today));
  document.querySelectorAll('.cal-now-line').forEach(el => el.remove());
  if (!todayInWeek) return;

  const now = new Date();
  const minutes = now.getHours() * 60 + now.getMinutes();
  const top = ((minutes - DAY_START * 60) / 60) * PX_PER_HOUR;
  if (top < 0 || top > (DAY_END - DAY_START) * PX_PER_HOUR) return;

  const line = document.createElement('div');
  line.className = 'cal-now-line';
  line.style.top = `${top}px`;
  calGrid.appendChild(line);
}

// ---------- Full render ----------
function renderCalendar() {
  renderHeader();
  renderGrid();
  renderBlocks();
}

// ---------- Storage ----------
function loadModules() {
  try {
    const raw = localStorage.getItem('timetableModules');
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveModules() {
  localStorage.setItem('timetableModules', JSON.stringify(modules));
}

// ---------- Helpers ----------
function timeToMinutes(t) {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

function overlaps(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && aEnd > bStart;
}

function findConflicts(newModule) {
  const ns = timeToMinutes(newModule.start);
  const ne = timeToMinutes(newModule.end);
  return modules.filter(m =>
    m.day === newModule.day &&
    overlaps(ns, ne, timeToMinutes(m.start), timeToMinutes(m.end))
  );
}

// ---------- Legend ----------
function renderLegend() {
  legend.innerHTML = '';
  modulesCount.textContent = `${modules.length} module${modules.length === 1 ? '' : 's'}`;

  if (modules.length === 0) {
    legend.innerHTML = '<p class="empty-hint">No modules yet. Click <strong>Add Module</strong> to get started.</p>';
    return;
  }

  const colorMap = {
    red: '#D2232A', blue: '#2563EB', green: '#16A34A',
    purple: '#7C3AED', orange: '#EA580C', teal: '#0D9488',
  };

  modules.forEach(mod => {
    const chip = document.createElement('div');
    chip.className = 'module-chip';
    chip.innerHTML = `
      <span class="module-chip-dot" style="background:${colorMap[mod.color] || '#999'}"></span>
      <span>${mod.code} — ${mod.name}</span>
    `;
    legend.appendChild(chip);
  });
}

// ---------- Add modal ----------
function openAddModal() {
  addForm.reset();
  modalError.classList.add('hidden');
  addModal.classList.remove('hidden');
}

function closeAddModal() {
  addModal.classList.add('hidden');
}

addModuleBtn.addEventListener('click', openAddModal);
closeModal.addEventListener('click', closeAddModal);
cancelModal.addEventListener('click', closeAddModal);
addModal.addEventListener('click', (e) => {
  if (e.target === addModal) closeAddModal();
});

// ---------- Add submit ----------
addForm.addEventListener('submit', (e) => {
  e.preventDefault();
  modalError.classList.add('hidden');

  const newModule = {
    id: Date.now().toString(),
    code: document.getElementById('moduleCode').value.trim().toUpperCase(),
    name: document.getElementById('moduleName').value.trim(),
    day: parseInt(document.getElementById('moduleDay').value, 10),
    start: document.getElementById('moduleStart').value,
    end: document.getElementById('moduleEnd').value,
    venue: document.getElementById('moduleVenue').value.trim(),
    lecturer: document.getElementById('moduleLecturer').value.trim(),
    color: document.getElementById('moduleColor').value,
  };

  if (timeToMinutes(newModule.start) >= timeToMinutes(newModule.end)) {
    return showModalError('End time must be after start time.');
  }

  if (timeToMinutes(newModule.start) < DAY_START * 60 ||
      timeToMinutes(newModule.end)   > DAY_END   * 60) {
    return showModalError(`Classes must be between ${DAY_START}:00 and ${DAY_END}:00.`);
  }

  const conflicts = findConflicts(newModule);
  if (conflicts.length > 0) {
    const list = conflicts.map(c => `${c.code} (${c.start}–${c.end})`).join(', ');
    return showModalError(`Clashes with: ${list}`);
  }

  modules.push(newModule);
  saveModules();
  renderBlocks();
  renderLegend();
  closeAddModal();
});

function showModalError(msg) {
  modalError.textContent = msg;
  modalError.classList.remove('hidden');
}

// ---------- Action modal ----------
function openActionModal(id) {
  const mod = modules.find(m => m.id === id);
  if (!mod) return;

  selectedModuleId = id;
  actionTitle.textContent = `${mod.code} — ${mod.name}`;
  actionInfo.innerHTML = `
    <div><strong>Day:</strong> ${['', 'Monday','Tuesday','Wednesday','Thursday','Friday'][mod.day]}</div>
    <div><strong>Time:</strong> ${mod.start} – ${mod.end}</div>
    ${mod.venue ? `<div><strong>Venue:</strong> ${mod.venue}</div>` : ''}
    ${mod.lecturer ? `<div><strong>Lecturer:</strong> ${mod.lecturer}</div>` : ''}
  `;
  actionModal.classList.remove('hidden');
}

function closeActionModal() {
  actionModal.classList.add('hidden');
  selectedModuleId = null;
}

closeAction.addEventListener('click', closeActionModal);
cancelAction.addEventListener('click', closeActionModal);
actionModal.addEventListener('click', (e) => {
  if (e.target === actionModal) closeActionModal();
});

// ---------- Remove ----------
removeModuleBtn.addEventListener('click', () => {
  if (!selectedModuleId) return;
  const mod = modules.find(m => m.id === selectedModuleId);
  if (!mod) return;

  if (!confirm(`Remove ${mod.code} — ${mod.name} from your timetable?`)) return;

  modules = modules.filter(m => m.id !== selectedModuleId);
  saveModules();
  renderBlocks();
  renderLegend();
  closeActionModal();
});

// ---------- Escape key ----------
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!addModal.classList.contains('hidden')) closeAddModal();
  if (!actionModal.classList.contains('hidden')) closeActionModal();
});

// ---------- Init ----------
renderCalendar();
renderLegend();

// Re-check now-line every minute
setInterval(() => {
  const days = getWeekDays();
  renderNowLine(days, new Date());
}, 60 * 1000);