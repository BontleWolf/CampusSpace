// ============================================================
//  Staff Events — real backend
// ============================================================

const API = 'http://localhost:8080/api';

function authHeaders() {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` })
  };
}

function $(id) { return document.getElementById(id); }

// ---------- Element refs ----------
const sidebar = $('sidebar');
const main = $('main');
const toggleBtn = $('sidebarToggle');
const logoutBtn = $('logoutBtn');
const eventsGrid = $('eventsGrid');
const emptyState = $('emptyState');
const emptyTitle = $('emptyTitle');
const emptyMsg = $('emptyMsg');
const eventsCount = $('eventsCount');
const filterTabs = document.querySelectorAll('.filter-tab');

const createBtn = $('createEventBtn');
const createModal = $('createModal');
const closeModal = $('closeModal');
const cancelModal = $('cancelModal');
const createForm = $('createForm');
const modalError = $('modalError');

// ---------- State ----------
let events = [];
let currentFilter = 'all';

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
//  Load events
// ============================================================
async function loadEvents() {
  try {
    const res = await fetch(`${API}/events`, { headers: authHeaders() });
    if (res.status === 401 || res.status === 403) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = 'login.html';
      return;
    }
    if (!res.ok) throw new Error('Failed to load events');
    events = await res.json();
    render();
  } catch (err) {
    console.error(err);
    eventsGrid.innerHTML = `<p style="color:#dc2626;">Cannot reach server: ${err.message}</p>`;
  }
}

// ============================================================
//  Render
// ============================================================
function render() {
  eventsGrid.innerHTML = '';

  let filtered = events;

  if (currentFilter === 'mine') {
    const uid = JSON.parse(localStorage.getItem('user') || '{}').userId;
    filtered = events.filter(e => e.createdBy === uid);
  } else if (currentFilter !== 'all') {
    filtered = events.filter(e => (e.category || '').toLowerCase() === currentFilter);
  }

  filtered.sort((a, b) => new Date(a.date) - new Date(b.date));

  eventsCount.textContent = `${filtered.length} event${filtered.length === 1 ? '' : 's'}`;

  if (filtered.length === 0) {
    eventsGrid.classList.add('hidden');
    emptyState.classList.remove('hidden');
    if (currentFilter === 'mine') {
      emptyTitle.textContent = "You haven't created any events yet";
      emptyMsg.textContent = 'Click "Create Event" to make your first one.';
    } else {
      emptyTitle.textContent = 'No events to show';
      emptyMsg.textContent = 'Try a different filter.';
    }
    return;
  }

  eventsGrid.classList.remove('hidden');
  emptyState.classList.add('hidden');

  filtered.forEach(ev => eventsGrid.appendChild(createCard(ev)));
}

function createCard(ev) {
  const card = document.createElement('div');
  const uid = JSON.parse(localStorage.getItem('user') || '{}').userId;
  const isOwn = ev.createdBy === uid;
  card.className = 'event-card' + (isOwn ? ' own-event' : '');

  const dateLabel = formatDate(ev.date);
  const cat = (ev.category || 'GENERAL').toLowerCase();

  card.innerHTML = `
    <div class="event-header cat-${cat}">
      <span class="event-category-pill">${ev.category || 'General'}</span>
      ${isOwn ? '<span class="event-owner-badge">Your Event</span>' : ''}
    </div>
    <div class="event-body">
      <h3 class="event-title">${escapeHtml(ev.title)}</h3>
      <p class="event-description">${escapeHtml(ev.description || '')}</p>
      <div class="event-meta-row">
        <div class="event-meta">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
            <line x1="16" y1="2" x2="16" y2="6"/>
            <line x1="8" y1="2" x2="8" y2="6"/>
            <line x1="3" y1="10" x2="21" y2="10"/>
          </svg>
          <span>${dateLabel} · ${(ev.time || '').substring(0,5)}</span>
        </div>
        <div class="event-meta">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
            <circle cx="12" cy="10" r="3"/>
          </svg>
          <span>${escapeHtml(ev.venue || '')}</span>
        </div>
      </div>
      <div class="event-rsvp-stats">
        <div class="rsvp-stat">
          <span class="rsvp-stat-num">${ev.going || 0}</span>
          <span class="rsvp-stat-lbl">Going</span>
        </div>
        <div class="rsvp-stat">
          <span class="rsvp-stat-num">${ev.interested || 0}</span>
          <span class="rsvp-stat-lbl">Interested</span>
        </div>
      </div>
    </div>
  `;

  card.addEventListener('click', () => openDetail(ev));
  return card;
}

// ============================================================
//  Detail modal (creator can delete)
// ============================================================
function openDetail(ev) {
  const uid = JSON.parse(localStorage.getItem('user') || '{}').userId;
  const isOwn = ev.createdBy === uid;

  const detailModal = document.getElementById('detailModal');
  if (!detailModal) {
    // No detail modal in this HTML — skip
    if (isOwn && confirm(`Delete "${ev.title}"?`)) {
      deleteEvent(ev.id);
    }
    return;
  }

  document.getElementById('detailTitle').textContent = ev.title;

  const dateLabel = formatDateLong(ev.date);
  const detailBody = document.getElementById('detailBody');
  detailBody.innerHTML = `
    <div class="detail-hero cat-${(ev.category || 'general').toLowerCase()}">
      <span class="hero-pill">${ev.category || 'General'}</span>
      <h3>${escapeHtml(ev.title)}</h3>
    </div>
    <div class="detail-row"><strong>${dateLabel}</strong> at ${(ev.time || '').substring(0,5)}</div>
    <div class="detail-row">${escapeHtml(ev.venue || '')}</div>
    <div class="detail-row">Organized by <strong>${escapeHtml(ev.createdByName || 'Staff')}</strong></div>
    <p class="detail-desc">${escapeHtml(ev.description || '')}</p>
    <div class="detail-rsvp-summary">
      <div class="rsvp-stat"><span class="rsvp-stat-num">${ev.going || 0}</span><span class="rsvp-stat-lbl">Going</span></div>
      <div class="rsvp-stat"><span class="rsvp-stat-num">${ev.interested || 0}</span><span class="rsvp-stat-lbl">Interested</span></div>
    </div>
  `;

  const detailActions = document.getElementById('detailActions');
  detailActions.innerHTML = isOwn
    ? `<button class="btn-danger" id="delEvBtn">Delete Event</button>`
    : '';
  if (isOwn) {
    document.getElementById('delEvBtn').addEventListener('click', () => {
      if (confirm(`Delete "${ev.title}"?`)) {
        deleteEvent(ev.id);
        detailModal.classList.add('hidden');
      }
    });
  }

  detailModal.classList.remove('hidden');
  document.getElementById('closeDetail')?.addEventListener('click', () => detailModal.classList.add('hidden'));
}

async function deleteEvent(id) {
  try {
    const res = await fetch(`${API}/events/${id}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    if (!res.ok) throw new Error('Delete failed');
    await loadEvents();
  } catch (err) {
    alert('Error: ' + err.message);
  }
}

// ============================================================
//  Create event
// ============================================================
createBtn.addEventListener('click', () => {
  createForm.reset();
  modalError.classList.add('hidden');
  createModal.classList.remove('hidden');
});

function closeCreateModal() {
  createModal.classList.add('hidden');
}

closeModal.addEventListener('click', closeCreateModal);
cancelModal.addEventListener('click', closeCreateModal);
createModal.addEventListener('click', (e) => {
  if (e.target === createModal) closeCreateModal();
});

createForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  modalError.classList.add('hidden');

  const title = $('eventTitle').value.trim();
  const description = $('eventDescription').value.trim();
  const category = $('eventCategory').value.toUpperCase();
  const capacity = $('eventCapacity').value ? parseInt($('eventCapacity').value, 10) : null;
  const date = $('eventDate').value;
  const time = $('eventTime').value;
  const venue = $('eventVenue').value.trim();

  if (!title || !category || !date || !time || !venue) {
    return showModalError('Please fill in all required fields.');
  }

  const payload = {
    title,
    description,
    category,
    capacity,
    date,
    time: time + ':00',
    venue
  };

  try {
    const res = await fetch(`${API}/events`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      return showModalError(data.message || 'Failed to create event');
    }
    await loadEvents();
    closeCreateModal();
    filterTabs.forEach(t => t.classList.remove('active'));
    document.querySelector('.filter-tab[data-filter="mine"]')?.classList.add('active');
    currentFilter = 'mine';
    render();
  } catch (err) {
    showModalError(err.message || 'Cannot reach server');
  }
});

function showModalError(msg) {
  modalError.textContent = msg;
  modalError.classList.remove('hidden');
}

// ============================================================
//  Filter tabs
// ============================================================
filterTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    filterTabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    currentFilter = tab.dataset.filter;
    render();
  });
});

// ============================================================
//  Helpers
// ============================================================
function escapeHtml(str) {
  if (!str) return '';
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' });
}

function formatDateLong(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

// ============================================================
//  Init
// ============================================================
loadEvents();