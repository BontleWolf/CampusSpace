// ============================================================
//  Student Events — real backend, RSVP support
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

const detailModal = $('detailModal');
const closeDetail = $('closeDetail');
const detailTitle = $('detailTitle');
const detailBody = $('detailBody');
const detailActions = $('detailActions');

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
//  Load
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
    filtered = events.filter(e => e.myRsvp);
  } else if (currentFilter !== 'all') {
    filtered = events.filter(e => (e.category || '').toLowerCase() === currentFilter);
  }

  filtered.sort((a, b) => new Date(a.date) - new Date(b.date));

  eventsCount.textContent = `${filtered.length} event${filtered.length === 1 ? '' : 's'}`;

  if (filtered.length === 0) {
    eventsGrid.classList.add('hidden');
    emptyState.classList.remove('hidden');
    if (currentFilter === 'mine') {
      emptyTitle.textContent = "You haven't RSVP'd to anything yet";
      emptyMsg.textContent = 'Browse upcoming events and click RSVP to add them here.';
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
  card.className = 'event-card';

  const dateLabel = formatDate(ev.date);
  const cat = (ev.category || 'general').toLowerCase();
  const capacityPercent = ev.capacity ? Math.min(((ev.going || 0) / ev.capacity) * 100, 100) : 0;
  let fillClass = '';
  if (capacityPercent >= 100) fillClass = 'full';
  else if (capacityPercent >= 75) fillClass = 'warning';

  const isGoing = ev.myRsvp === 'GOING';
  const isInterested = ev.myRsvp === 'INTERESTED';

  card.innerHTML = `
    <div class="event-header cat-${cat}">
      <span class="event-category-pill">${ev.category || 'General'}</span>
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
        ${ev.capacity ? `
        <div class="event-capacity">
          <div class="capacity-bar">
            <div class="capacity-fill ${fillClass}" style="width:${capacityPercent}%"></div>
          </div>
          <span class="capacity-text">${ev.going || 0}/${ev.capacity} going</span>
        </div>
        ` : ''}
      </div>
    </div>
    <div class="event-footer">
      <button class="btn-rsvp ${isGoing ? 'rsvped' : ''}" data-action="rsvp" data-id="${ev.id}">
        ${isGoing ? '✓ Going' : 'RSVP'}
      </button>
      <button class="btn-interested ${isInterested ? 'interested' : ''}" data-action="interested" data-id="${ev.id}">
        ${isInterested ? '✓ Interested' : 'Interested'}
      </button>
    </div>
  `;

  card.querySelector('[data-action="rsvp"]').addEventListener('click', (e) => {
    e.stopPropagation();
    toggleRsvp(ev.id, 'GOING');
  });
  card.querySelector('[data-action="interested"]').addEventListener('click', (e) => {
    e.stopPropagation();
    toggleRsvp(ev.id, 'INTERESTED');
  });
  card.querySelector('.event-title').addEventListener('click', () => openDetail(ev));

  return card;
}

// ============================================================
//  RSVP
// ============================================================
async function toggleRsvp(id, type) {
  const ev = events.find(e => e.id === id);
  if (!ev) return;

  // If already this state, remove RSVP (toggle off)
  const newStatus = ev.myRsvp === type ? null : type;

  try {
    const res = await fetch(`${API}/events/${id}/rsvp`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ status: newStatus }),
    });
    const data = await res.json();
    if (!res.ok) {
      if (data.full) {
        alert('Event is full. Mark yourself as Interested instead.');
      } else {
        alert(data.message || 'RSVP failed');
      }
      return;
    }
    await loadEvents();
  } catch (err) {
    alert('Error: ' + err.message);
  }
}

// ============================================================
//  Detail modal
// ============================================================
function openDetail(ev) {
  detailTitle.textContent = ev.title;
  const dateLabel = formatDateLong(ev.date);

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

  const isGoing = ev.myRsvp === 'GOING';
  const isInterested = ev.myRsvp === 'INTERESTED';

  detailActions.innerHTML = `
    <button class="btn-rsvp ${isGoing ? 'rsvped' : ''}" id="dRsvp">${isGoing ? '✓ Going' : 'RSVP'}</button>
    <button class="btn-interested ${isInterested ? 'interested' : ''}" id="dInt">${isInterested ? '✓ Interested' : 'Interested'}</button>
  `;

  document.getElementById('dRsvp').addEventListener('click', () => toggleRsvp(ev.id, 'GOING'));
  document.getElementById('dInt').addEventListener('click', () => toggleRsvp(ev.id, 'INTERESTED'));

  detailModal.classList.remove('hidden');
}

function closeDetailModal() {
  detailModal.classList.add('hidden');
}

closeDetail.addEventListener('click', closeDetailModal);
detailModal.addEventListener('click', (e) => {
  if (e.target === detailModal) closeDetailModal();
});

// ============================================================
//  Filters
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