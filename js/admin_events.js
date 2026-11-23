// ============================================================
//  Admin Events — matches admin_events.html exactly
// ============================================================

const API = 'http://localhost:8080/api';

function aeAuth() {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` })
  };
}

function aeEl(id) { return document.getElementById(id); }

// ---------- Element refs (unique names, no collision) ----------
const aeSidebar = aeEl('sidebar');
const aeMain = aeEl('main');
const aeToggle = aeEl('sidebarToggle');
const aeLogout = aeEl('logoutBtn');
const aeEventsList = aeEl('eventsList');
const aeEmptyState = aeEl('emptyState');
const aeEventsCount = aeEl('eventsCount');
const aeSearchInput = aeEl('searchInput');
const aeCategoryFilter = aeEl('categoryFilter');

const aeDetailModal = aeEl('detailModal');
const aeCloseDetail = aeEl('closeDetail');
const aeDetailTitle = aeEl('detailTitle');
const aeDetailBody = aeEl('detailBody');
const aeDetailActions = aeEl('detailActions');

const aeConfirmModal = aeEl('confirmModal');
const aeConfirmTitle = aeEl('confirmTitle');
const aeConfirmMessage = aeEl('confirmMessage');
const aeConfirmBtn = aeEl('confirmBtn');
const aeCancelConfirm = aeEl('cancelConfirm');
const aeCloseConfirm = aeEl('closeConfirm');

// ---------- State ----------
let aeEvents = [];
let aeFilter = 'all';
let aeSearch = '';

// ---------- Sidebar ----------
if (aeSidebar) {
  const saved = localStorage.getItem('sidebarCollapsed');
  if (saved === 'true') {
    aeSidebar.classList.add('collapsed');
    aeMain.classList.add('expanded');
  }
}

if (aeToggle) {
  aeToggle.addEventListener('click', () => {
    aeSidebar.classList.toggle('collapsed');
    aeMain.classList.toggle('expanded');
    localStorage.setItem('sidebarCollapsed', aeSidebar.classList.contains('collapsed'));
  });
}

if (window.innerWidth < 900 && aeSidebar) {
  aeSidebar.classList.add('collapsed');
  aeMain.classList.add('expanded');
}

if (aeLogout) {
  aeLogout.addEventListener('click', () => {
    if (!confirm('Log out?')) return;
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'login.html';
  });
}

// ============================================================
//  Load events
// ============================================================
async function aeLoadEvents() {
  try {
    const res = await fetch(`${API}/events`, { headers: aeAuth() });

    if (res.status === 401 || res.status === 403) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = 'login.html';
      return;
    }

    if (!res.ok) throw new Error('Failed to load events');
    aeEvents = await res.json();
    aeRender();
  } catch (err) {
    console.error('Load error:', err);
    if (aeEventsList) {
      aeEventsList.innerHTML = `<p style="color:#dc2626;padding:20px;">Cannot reach server: ${err.message}</p>`;
    }
  }
}

// ============================================================
//  Render
// ============================================================
function aeRender() {
  if (!aeEventsList) return;
  aeEventsList.innerHTML = '';

  let filtered = aeEvents;

  if (aeFilter !== 'all') {
    filtered = filtered.filter(e => (e.category || '').toLowerCase() === aeFilter);
  }

  if (aeSearch) {
    const q = aeSearch.toLowerCase();
    filtered = filtered.filter(e =>
      (e.title || '').toLowerCase().includes(q) ||
      (e.venue || '').toLowerCase().includes(q) ||
      (e.createdByName || '').toLowerCase().includes(q)
    );
  }

  filtered.sort((a, b) => new Date(a.date) - new Date(b.date));

  if (aeEventsCount) {
    aeEventsCount.textContent = `${filtered.length} event${filtered.length === 1 ? '' : 's'}`;
  }

  if (filtered.length === 0) {
    if (aeEmptyState) aeEmptyState.classList.remove('hidden');
    return;
  }

  if (aeEmptyState) aeEmptyState.classList.add('hidden');

  filtered.forEach(ev => {
    aeEventsList.appendChild(aeCreateCard(ev));
  });
}

function aeCreateCard(ev) {
  const card = document.createElement('div');
  card.className = 'event-card';

  const dateLabel = aeFormatDate(ev.date);
  const cat = (ev.category || 'general').toLowerCase();

  card.innerHTML = `
    <div class="event-cat-strip cat-${cat}"></div>
    <div class="event-body" data-action="view">
      <div class="event-header">
        <span class="event-category-pill cat-${cat}">${ev.category || 'General'}</span>
        <span class="event-creator">${aeEscape(ev.createdByName || 'Staff')}</span>
      </div>
      <div class="event-title">${aeEscape(ev.title)}</div>
      <div class="event-meta">
        <span>📅 ${dateLabel} · ${(ev.time || '').substring(0,5)}</span>
        <span>📍 ${aeEscape(ev.venue || '')}</span>
      </div>
      <div class="event-rsvp-line">
        <span><strong>${ev.going || 0}</strong> going</span>
        <span><strong>${ev.interested || 0}</strong> interested</span>
      </div>
    </div>
    <div class="event-actions">
      <button class="btn-delete-sm" data-action="delete">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="3 6 5 6 21 6"/>
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>
        </svg>
        Delete
      </button>
    </div>
  `;

  const body = card.querySelector('[data-action="view"]');
  if (body) body.addEventListener('click', () => aeOpenDetail(ev));

  const delBtn = card.querySelector('[data-action="delete"]');
  if (delBtn) {
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      aeConfirmDelete(ev);
    });
  }

  return card;
}

// ============================================================
//  Detail modal
// ============================================================
function aeOpenDetail(ev) {
  if (!aeDetailModal) return;

  aeDetailTitle.textContent = ev.title;
  const dateLabel = aeFormatDateLong(ev.date);
  const cat = (ev.category || 'general').toLowerCase();

  aeDetailBody.innerHTML = `
    <div class="detail-hero cat-${cat}">
      <span class="hero-pill">${ev.category || 'General'}</span>
      <h3>${aeEscape(ev.title)}</h3>
    </div>
    <div class="detail-row"><strong>${dateLabel}</strong> at ${(ev.time || '').substring(0,5)}</div>
    <div class="detail-row">${aeEscape(ev.venue || '')}</div>
    <div class="detail-row">Created by <strong>${aeEscape(ev.createdByName || 'Staff')}</strong></div>
    <p class="detail-desc">${aeEscape(ev.description || '')}</p>
    <div class="detail-rsvp-summary">
      <div class="rsvp-stat"><span class="rsvp-stat-num">${ev.going || 0}</span><span class="rsvp-stat-lbl">Going</span></div>
      <div class="rsvp-stat"><span class="rsvp-stat-num">${ev.interested || 0}</span><span class="rsvp-stat-lbl">Interested</span></div>
    </div>
  `;

  aeDetailActions.innerHTML = `<button class="btn-danger" id="aeDelBtn">Delete Event</button>`;
  document.getElementById('aeDelBtn').addEventListener('click', () => {
    aeDetailModal.classList.add('hidden');
    aeConfirmDelete(ev);
  });

  aeDetailModal.classList.remove('hidden');
}

if (aeCloseDetail) {
  aeCloseDetail.addEventListener('click', () => aeDetailModal.classList.add('hidden'));
}

if (aeDetailModal) {
  aeDetailModal.addEventListener('click', (e) => {
    if (e.target === aeDetailModal) aeDetailModal.classList.add('hidden');
  });
}

// ============================================================
//  Confirm delete
// ============================================================
let aePendingDelete = null;

function aeConfirmDelete(ev) {
  aePendingDelete = ev;
  if (aeConfirmTitle) aeConfirmTitle.textContent = 'Delete Event';
  if (aeConfirmMessage) {
    aeConfirmMessage.innerHTML = `Delete <strong>"${aeEscape(ev.title)}"</strong>? This cannot be undone.`;
  }
  if (aeConfirmModal) aeConfirmModal.classList.remove('hidden');
}

if (aeCancelConfirm) {
  aeCancelConfirm.addEventListener('click', () => aeConfirmModal.classList.add('hidden'));
}

if (aeCloseConfirm) {
  aeCloseConfirm.addEventListener('click', () => aeConfirmModal.classList.add('hidden'));
}

if (aeConfirmModal) {
  aeConfirmModal.addEventListener('click', (e) => {
    if (e.target === aeConfirmModal) aeConfirmModal.classList.add('hidden');
  });
}

if (aeConfirmBtn) {
  aeConfirmBtn.addEventListener('click', async () => {
    if (!aePendingDelete) return;

    try {
      const res = await fetch(`${API}/events/${aePendingDelete.id}`, {
        method: 'DELETE',
        headers: aeAuth()
      });
      if (!res.ok) throw new Error('Delete failed');
      aeConfirmModal.classList.add('hidden');
      aePendingDelete = null;
      await aeLoadEvents();
    } catch (err) {
      alert('Error: ' + err.message);
    }
  });
}

// ============================================================
//  Filters
// ============================================================
if (aeCategoryFilter) {
  aeCategoryFilter.addEventListener('change', () => {
    aeFilter = aeCategoryFilter.value;
    aeRender();
  });
}

if (aeSearchInput) {
  let t;
  aeSearchInput.addEventListener('input', () => {
    clearTimeout(t);
    t = setTimeout(() => {
      aeSearch = aeSearchInput.value.trim();
      aeRender();
    }, 200);
  });
}

// ============================================================
//  Helpers
// ============================================================
function aeEscape(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function aeFormatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' });
}

function aeFormatDateLong(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-ZA', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });
}

// ============================================================
//  Init
// ============================================================
aeLoadEvents();