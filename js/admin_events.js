// ============================================================
//  Admin Events — moderate all events
// ============================================================

function $(id) { return document.getElementById(id); }

// ---------- Element refs ----------
const sidebar = $('sidebar');
const main = $('main');
const toggleBtn = $('sidebarToggle');
const pendingBadge = $('pendingBadge');
const eventsCount = $('eventsCount');
const eventsList = $('eventsList');
const emptyState = $('emptyState');
const searchInput = $('searchInput');
const categoryFilter = $('categoryFilter');

const detailModal = $('detailModal');
const closeDetail = $('closeDetail');
const detailTitle = $('detailTitle');
const detailBody = $('detailBody');
const detailActions = $('detailActions');

// ---------- State ----------
let searchTerm = '';
let categoryValue = 'all';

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

// ============================================================
//  Data loaders
// ============================================================
function loadEvents() {
  try {
    return JSON.parse(localStorage.getItem('campusEvents') || '[]');
  } catch { return []; }
}

function saveEvents(events) {
  localStorage.setItem('campusEvents', JSON.stringify(events));
}

function logActivity(actionType, description) {
  try {
    const log = JSON.parse(localStorage.getItem('campusAuditLog') || '[]');
    log.push({
      id: 'a' + Date.now(),
      adminName: 'Super Admin',
      actionType,
      description,
      timestamp: new Date().toISOString(),
    });
    localStorage.setItem('campusAuditLog', JSON.stringify(log));
  } catch {}
}

function updatePendingBadge() {
  try {
    const users = JSON.parse(localStorage.getItem('campusUsers') || '[]');
    const pending = users.filter(u => u.status === 'PENDING').length;
    pendingBadge.textContent = pending;
    pendingBadge.setAttribute('data-count', pending);
  } catch {}
}

// ============================================================
//  Custom confirm
// ============================================================
function showConfirm({ title, message, confirmText = 'Delete' }) {
  return new Promise((resolve) => {
    const modal = $('confirmModal');
    $('confirmTitle').textContent = title;
    $('confirmMessage').innerHTML = message;
    $('confirmBtn').textContent = confirmText;

    modal.classList.remove('hidden');

    function cleanup() {
      modal.classList.add('hidden');
      $('confirmBtn').removeEventListener('click', onConfirm);
      $('cancelConfirm').removeEventListener('click', onCancel);
      $('closeConfirm').removeEventListener('click', onCancel);
      modal.removeEventListener('click', onBackdrop);
      document.removeEventListener('keydown', onKey);
    }

    function onConfirm() { cleanup(); resolve(true); }
    function onCancel() { cleanup(); resolve(false); }
    function onBackdrop(e) { if (e.target === modal) { cleanup(); resolve(false); } }
    function onKey(e) { if (e.key === 'Escape') { cleanup(); resolve(false); } }

    $('confirmBtn').addEventListener('click', onConfirm);
    $('cancelConfirm').addEventListener('click', onCancel);
    $('closeConfirm').addEventListener('click', onCancel);
    modal.addEventListener('click', onBackdrop);
    document.addEventListener('keydown', onKey);
  });
}

// ============================================================
//  Render
// ============================================================
function render() {
  eventsList.innerHTML = '';
  updatePendingBadge();

  let events = loadEvents();

  if (categoryValue !== 'all') {
    events = events.filter(e => e.category === categoryValue);
  }

  if (searchTerm) {
    const q = searchTerm.toLowerCase();
    events = events.filter(e =>
      (e.title || '').toLowerCase().includes(q) ||
      (e.venue || '').toLowerCase().includes(q) ||
      (e.createdBy || '').toLowerCase().includes(q)
    );
  }

  events.sort((a, b) => new Date(a.date) - new Date(b.date));

  eventsCount.textContent = `${events.length} event${events.length === 1 ? '' : 's'}`;

  if (events.length === 0) {
    eventsList.classList.add('hidden');
    emptyState.classList.remove('hidden');
    return;
  }

  eventsList.classList.remove('hidden');
  emptyState.classList.add('hidden');

  events.forEach(ev => {
    eventsList.appendChild(createEventCard(ev));
  });
}

function createEventCard(ev) {
  const card = document.createElement('div');
  card.className = 'event-card';

  const catLabel = ev.category.charAt(0).toUpperCase() + ev.category.slice(1);
  const dateLabel = formatDate(ev.date);

  card.innerHTML = `
    <div class="event-cat-strip cat-${ev.category}"></div>
    <div class="event-body" data-action="view">
      <div class="event-header">
        <span class="event-category-pill cat-${ev.category}">${catLabel}</span>
      </div>
      <div class="event-title">${escapeHtml(ev.title)}</div>
      <div class="event-meta">
        <span>📅 ${dateLabel} · ${escapeHtml(ev.time || '')}</span>
        <span>📍 ${escapeHtml(ev.venue || '')}</span>
        <span>👤 ${escapeHtml(ev.createdBy || 'Unknown')}</span>
      </div>
      <div class="event-rsvp-line">
        <span><strong>${ev.going || 0}</strong> going</span>
        <span><strong>${ev.interested || 0}</strong> interested</span>
        ${ev.capacity ? `<span>capacity: ${ev.capacity}</span>` : ''}
      </div>
    </div>
    <div class="event-actions">
      <button class="btn-delete-sm" data-action="delete">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="3 6 5 6 21 6"/>
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
        </svg>
        Delete
      </button>
    </div>
  `;

  card.querySelector('[data-action="view"]').addEventListener('click', () => openDetail(ev.id));
  card.querySelector('[data-action="delete"]').addEventListener('click', () => deleteEvent(ev.id));

  return card;
}

// ============================================================
//  Detail modal
// ============================================================
function openDetail(id) {
  const events = loadEvents();
  const ev = events.find(e => e.id === id);
  if (!ev) return;

  detailTitle.textContent = 'Event Details';

  const catLabel = ev.category.charAt(0).toUpperCase() + ev.category.slice(1);
  const dateLabel = formatDateLong(ev.date);

  detailBody.innerHTML = `
    <div class="detail-hero cat-${ev.category}">
      <span class="hero-pill">${catLabel}</span>
      <div class="hero-title">${escapeHtml(ev.title)}</div>
    </div>

    <div class="detail-row">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
        <line x1="16" y1="2" x2="16" y2="6"/>
        <line x1="8" y1="2" x2="8" y2="6"/>
        <line x1="3" y1="10" x2="21" y2="10"/>
      </svg>
      <span><strong>${dateLabel}</strong> at ${escapeHtml(ev.time || '')}</span>
    </div>

    <div class="detail-row">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
        <circle cx="12" cy="10" r="3"/>
      </svg>
      <span>${escapeHtml(ev.venue || '—')}</span>
    </div>

    <div class="detail-row">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
        <circle cx="12" cy="7" r="4"/>
      </svg>
      <span>Created by <strong>${escapeHtml(ev.createdBy || 'Unknown')}</strong></span>
    </div>

    ${ev.description ? `<p class="detail-desc">${escapeHtml(ev.description)}</p>` : ''}

    <div class="detail-stats">
      <div class="detail-stat">
        <span class="detail-stat-num">${ev.going || 0}</span>
        <span class="detail-stat-lbl">Going</span>
      </div>
      <div class="detail-stat">
        <span class="detail-stat-num">${ev.interested || 0}</span>
        <span class="detail-stat-lbl">Interested</span>
      </div>
    </div>
  `;

  detailActions.innerHTML = `
    <button class="btn-ghost-dark" id="closeDetailBtn">Close</button>
    <button class="btn-danger" id="deleteFromDetailBtn">Delete Event</button>
  `;

  $('closeDetailBtn').addEventListener('click', closeDetailModal);
  $('deleteFromDetailBtn').addEventListener('click', () => {
    closeDetailModal();
    deleteEvent(id);
  });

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
//  Delete
// ============================================================
async function deleteEvent(id) {
  const events = loadEvents();
  const ev = events.find(e => e.id === id);
  if (!ev) return;

  const confirmed = await showConfirm({
    title: 'Delete Event?',
    message: `<strong>"${escapeHtml(ev.title)}"</strong> will be permanently removed. Students who RSVP'd will lose their RSVP. This cannot be undone.`,
    confirmText: 'Delete Event',
  });

  if (!confirmed) return;

  saveEvents(events.filter(e => e.id !== id));
  logActivity('delete', `deleted the event "${ev.title}" created by ${ev.createdBy || 'unknown'}`);
  render();
}

// ============================================================
//  Filters + search
// ============================================================
categoryFilter.addEventListener('change', () => {
  categoryValue = categoryFilter.value;
  render();
});

let searchTimeout;
searchInput.addEventListener('input', () => {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    searchTerm = searchInput.value.trim();
    render();
  }, 200);
});

// ============================================================
//  Escape key
// ============================================================
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !detailModal.classList.contains('hidden')) {
    closeDetailModal();
  }
});

// ============================================================
//  Helpers
// ============================================================
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' });
}

function formatDateLong(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-ZA', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });
}

// ============================================================
//  Init
// ============================================================
render();