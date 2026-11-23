// ============================================================
//  Staff Timetable student timetable js. exact copy of Staff timetsble.js — calendar + real backend integration
// ============================================================

const API = 'http://localhost:8080/api';

// ---------- Constants ----------
const DAY_START = 6;
const DAY_END = 22;
const PX_PER_HOUR = 70;
const MIN_BLOCK_HEIGHT = 34;

// ---------- State ----------
let slots = [];
let modules = [];
let venues = [];
let weekOffset = 0;
let selectedSlotId = null;

// ---------- Auth ----------
function authHeaders() {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` })
  };
}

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
const sessionsLegend = document.getElementById('sessionsLegend');
const sessionsCount = document.getElementById('sessionsCount');

const addBtn = document.getElementById('addSlotBtn');
const addModal = document.getElementById('addModal');
const closeModal = document.getElementById('closeModal');
const cancelModal = document.getElementById('cancelModal');
const addForm = document.getElementById('addModuleForm');
const modalError = document.getElementById('modalError');
const slotModuleCode = document.getElementById('slotModuleCode');
const slotModuleName = document.getElementById('slotModuleName');

const actionModal = document.getElementById('actionModal');
const closeAction = document.getElementById('closeAction');
const cancelAction = document.getElementById('cancelAction');
const actionTitle = document.getElementById('actionTitle');
const actionInfo = document.getElementById('actionInfo');
const deleteSlotBtn = document.getElementById('removeModuleBtn');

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
  if (!confirm('Log out?')) return;
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = 'login.html';
});

// ============================================================
//  Load data from backend
// ============================================================
async function loadData() {
  try {
    const slotsRes = await fetch(`${API}/timetable/my`, { headers: authHeaders() });

    if (slotsRes.status === 401 || slotsRes.status === 403) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = 'login.html';
      return;
    }

    slots = await slotsRes.json();

    const modulesRes = await fetch(`${API}/modules`, { headers: authHeaders() });
    if (modulesRes.ok) modules = await modulesRes.json();

    const venuesRes = await fetch(`${API}/venues`, { headers: authHeaders() });
    if (venuesRes.ok) venues = await venuesRes.json();

    renderCalendar();
  } catch (err) {
    console.error('Load error:', err);
    alert('Cannot reach server: ' + err.message);
  }
}

// ============================================================
//  Week navigation
// ============================================================
prevWeek.addEventListener('click', () => { weekOffset--; renderCalendar(); });
nextWeek.addEventListener('click', () => { weekOffset++; renderCalendar(); });
todayBtn.addEventListener('click', () => { weekOffset = 0; renderCalendar(); });

// ============================================================
//  Date helpers
// ============================================================
function getMondayOfCurrentWeek() {
  const d = new Date();
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  const monday = new Date(d);
  monday.setDate(d.getDate() + diff);
  monday.setHours(0, 0, 0, 0);
  return monday;
}

function getWeekDays() {
  const monday = getMondayOfCurrentWeek();
  monday.setDate(monday.getDate() + weekOffset * 7);
  const days = [];
  for (let i = 0; i < 5; i++) {
    const day = new Date(monday);
    day.setDate(monday.getDate() + i);
    days.push(day);
  }
  return days;
}

function formatRange(days) {
  const first = days[0];
  const last = days[4];
  const fmt = (d) => d.toLocaleDateString('en-ZA', { weekday: 'short', day: 'numeric', month: 'short' });
  return `${fmt(first)} – ${fmt(last)} ${last.getFullYear()}`;
}

function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() &&
         a.getMonth() === b.getMonth() &&
         a.getDate() === b.getDate();
}

// ============================================================
//  Render header
// ============================================================
function renderHeader() {
  calHeader.querySelectorAll('.cal-day-head').forEach(el => el.remove());

  const days = getWeekDays();
  const today = new Date();

  days.forEach((d) => {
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

// ============================================================
//  Render grid
// ============================================================
function renderGrid() {
  calGrid.innerHTML = '';

  const gridHeight = (DAY_END - DAY_START) * PX_PER_HOUR;
  calGrid.style.height = `${gridHeight}px`;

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

// ============================================================
//  Render blocks
// ============================================================
function renderBlocks() {
  document.querySelectorAll('.cal-col .cal-block').forEach(b => b.remove());

  const days = getWeekDays();
  const today = new Date();

  slots.forEach(slot => {
    const col = calGrid.querySelector(`.cal-col[data-day="${slot.dayOfWeek}"]`);
    if (!col) return;

    const startMin = timeToMinutes(slot.startTime);
    const endMin = timeToMinutes(slot.endTime);
    const gridStartMin = DAY_START * 60;

    if (endMin <= gridStartMin || startMin >= DAY_END * 60) return;

    const top = ((startMin - gridStartMin) / 60) * PX_PER_HOUR;
    const height = ((endMin - startMin) / 60) * PX_PER_HOUR;

    const block = document.createElement('div');
    block.className = `cal-block cal-${getColorForModule(slot.moduleId)}`;
    block.style.top = `${top}px`;
    block.style.height = `${Math.max(height - 2, MIN_BLOCK_HEIGHT)}px`;
    block.dataset.id = slot.id;

    const mod = modules.find(m => m.id === slot.moduleId);
    const venue = venues.find(v => v.id === slot.venueId);

    block.innerHTML = `
      <span class="cb-code">${escapeHtml(mod ? mod.code : '???')}</span>
      <span class="cb-time">${slot.startTime.substring(0,5)} – ${slot.endTime.substring(0,5)}</span>
      ${slot.groupName ? `<span class="cb-name">${escapeHtml(slot.groupName)}</span>` : ''}
      ${venue ? `<span class="cb-meta">${escapeHtml(venue.name)}</span>` : ''}
    `;

    block.addEventListener('click', () => openActionModal(slot.id));
    col.appendChild(block);
  });

  renderNowLine(days, today);
}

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

function getColorForModule(moduleId) {
  const colors = ['red', 'blue', 'green', 'purple', 'orange', 'teal'];
  return colors[moduleId % colors.length];
}

// ============================================================
//  Render legend
// ============================================================
function renderLegend() {
  sessionsLegend.innerHTML = '';
  sessionsCount.textContent = `${slots.length} slot${slots.length === 1 ? '' : 's'}`;

  if (slots.length === 0) {
    sessionsLegend.innerHTML = '<p class="empty-hint">No class slots yet. Click <strong>Add Class Slot</strong> to schedule one.</p>';
    return;
  }

  const colorMap = {
    red: '#D2232A', blue: '#2563EB', green: '#16A34A',
    purple: '#7C3AED', orange: '#EA580C', teal: '#0D9488',
  };

  const seen = new Set();
  slots.forEach(slot => {
    if (seen.has(slot.moduleId)) return;
    seen.add(slot.moduleId);

    const mod = modules.find(m => m.id === slot.moduleId);
    const chip = document.createElement('div');
    chip.className = 'module-chip';
    chip.innerHTML = `
      <span class="module-chip-dot" style="background:${colorMap[getColorForModule(slot.moduleId)]}"></span>
      <span>${escapeHtml(mod ? mod.code : '?')} — ${escapeHtml(mod ? mod.name : '')}</span>
    `;
    sessionsLegend.appendChild(chip);
  });
}

// ============================================================
//  Full render
// ============================================================
function renderCalendar() {
  renderHeader();
  renderGrid();
  renderBlocks();
  renderLegend();
}

// ============================================================
//  Add slot modal
// ============================================================


addBtn.addEventListener('click', () => {
  addForm.reset();
  modalError.classList.add('hidden');
  addModal.classList.remove('hidden');
});

function closeAddModal() {
  addModal.classList.add('hidden');
}

closeModal.addEventListener('click', closeAddModal);
cancelModal.addEventListener('click', closeAddModal);
addModal.addEventListener('click', (e) => {
  if (e.target === addModal) closeAddModal();
});

addForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  modalError.classList.add('hidden');

  const moduleCode = slotModuleCode.value.trim().toUpperCase();
  const moduleName = slotModuleName.value.trim();
  const day = parseInt(document.getElementById('slotDay').value, 10);
  const start = document.getElementById('slotStart').value;
  const end = document.getElementById('slotEnd').value;
  const venueName = document.getElementById('slotVenue').value.trim();
  const group = document.getElementById('slotGroup').value.trim();

  if (!moduleCode || !moduleName || !day || !start || !end || !venueName) {
    return showModalError('Please fill in all required fields.');
  }

  if (timeToMinutes(start) >= timeToMinutes(end)) {
    return showModalError('End time must be after start time.');
  }

  if (timeToMinutes(start) < DAY_START * 60 || timeToMinutes(end) > DAY_END * 60) {
    return showModalError(`Classes must be between ${DAY_START}:00 and ${DAY_END}:00.`);
  }

  // === Resolve or create the module ===
  let moduleId = null;
  const existingModule = modules.find(m => m.code.toUpperCase() === moduleCode);

  if (existingModule) {
    moduleId = existingModule.id;
  } else {
    try {
      const mRes = await fetch(`${API}/modules`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          code: moduleCode,
          name: moduleName,
          credits: 12,
          semester: '2026-S2'
        }),
      });
      if (mRes.ok) {
        const newModule = await mRes.json();
        moduleId = newModule.id;
        modules.push(newModule);
      } else {
        const err = await mRes.json().catch(() => ({}));
        return showModalError(err.message || 'Could not create module');
      }
    } catch (err) {
      return showModalError('Could not create module: ' + err.message);
    }
  }

  if (!moduleId) {
    return showModalError('Could not resolve module.');
  }

  // === Resolve or create the venue ===
  let venueId = null;
  const existingVenue = venues.find(v => v.name.toLowerCase() === venueName.toLowerCase());

  if (existingVenue) {
    venueId = existingVenue.id;
  } else {
    try {
      const vRes = await fetch(`${API}/venues`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ name: venueName, type: 'LECTURE', campus: 'Pretoria' }),
      });
      if (vRes.ok) {
        const newVenue = await vRes.json();
        venueId = newVenue.id;
        venues.push(newVenue);
      }
    } catch (err) {
      return showModalError('Could not create venue: ' + err.message);
    }
  }

  if (!venueId) {
    return showModalError('Could not resolve venue.');
  }

  // === Create the timetable slot ===
  const payload = {
    moduleId,
    venueId,
    dayOfWeek: day,
    startTime: start + ':00',
    endTime: end + ':00',
    groupName: group || null,
    semester: '2026-S2'
  };

  try {
    const res = await fetch(`${API}/timetable`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok) {
      return showModalError(data.message || 'Failed to create slot');
    }

    await loadData();
    closeAddModal();
  } catch (err) {
    showModalError(err.message || 'Cannot reach server');
  }
});

function showModalError(msg) {
  modalError.textContent = msg;
  modalError.classList.remove('hidden');
}

// ============================================================
//  Action modal
// ============================================================
function openActionModal(id) {
  const slot = slots.find(s => s.id === id);
  if (!slot) return;

  selectedSlotId = id;
  const mod = modules.find(m => m.id === slot.moduleId);
  actionTitle.textContent = mod ? `${mod.code} — ${mod.name}` : 'Slot';

  const dayName = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'][slot.dayOfWeek];
  const venue = venues.find(v => v.id === slot.venueId);

  actionInfo.innerHTML = `
    <div><strong>Day:</strong> ${dayName}</div>
    <div><strong>Time:</strong> ${slot.startTime.substring(0,5)} – ${slot.endTime.substring(0,5)}</div>
    ${venue ? `<div><strong>Venue:</strong> ${escapeHtml(venue.name)}</div>` : ''}
    ${slot.groupName ? `<div><strong>Group:</strong> ${escapeHtml(slot.groupName)}</div>` : ''}
  `;

  actionModal.classList.remove('hidden');
}

function closeActionModal() {
  actionModal.classList.add('hidden');
  selectedSlotId = null;
}

closeAction.addEventListener('click', closeActionModal);
cancelAction.addEventListener('click', closeActionModal);
actionModal.addEventListener('click', (e) => {
  if (e.target === actionModal) closeActionModal();
});

deleteSlotBtn.addEventListener('click', async () => {
  if (!selectedSlotId) return;

  if (!confirm('Delete this class slot?')) return;

  try {
    const res = await fetch(`${API}/timetable/${selectedSlotId}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    if (!res.ok) throw new Error('Delete failed');
    await loadData();
    closeActionModal();
  } catch (err) {
    alert('Error: ' + err.message);
  }
});

// ============================================================
//  Escape key
// ============================================================
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!addModal.classList.contains('hidden')) closeAddModal();
  if (!actionModal.classList.contains('hidden')) closeActionModal();
});

// ============================================================
//  Helpers
// ============================================================
function timeToMinutes(t) {
  if (!t) return 0;
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// ============================================================
//  Init
// ============================================================
loadData();

setInterval(() => {
  const days = getWeekDays();
  renderNowLine(days, new Date());
}, 60 * 1000);