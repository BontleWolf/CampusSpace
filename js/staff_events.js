// ============================================================
//  Staff Events — create, manage, see RSVP counts
// ============================================================

// ---------- Element refs ----------
const sidebar = document.getElementById('sidebar');
const main = document.getElementById('main');
const toggleBtn = document.getElementById('sidebarToggle');
const logoutBtn = document.getElementById('logoutBtn');
const eventsGrid = document.getElementById('eventsGrid');
const emptyState = document.getElementById('emptyState');
const emptyTitle = document.getElementById('emptyTitle');
const emptyMsg = document.getElementById('emptyMsg');
const eventsCount = document.getElementById('eventsCount');
const filterTabs = document.querySelectorAll('.filter-tab');

const createBtn = document.getElementById('createEventBtn');
const createModal = document.getElementById('createModal');
const closeModal = document.getElementById('closeModal');
const cancelModal = document.getElementById('cancelModal');
const createForm = document.getElementById('createForm');
const modalError = document.getElementById('modalError');

const detailModal = document.getElementById('detailModal');
const closeDetail = document.getElementById('closeDetail');
const detailTitle = document.getElementById('detailTitle');
const detailBody = document.getElementById('detailBody');
const detailActions = document.getElementById('detailActions');

// ---------- State ----------
let events = loadEvents();
let currentFilter = 'all';
const currentUser = getCurrentUser();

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

// ============================================================
//  Current user
// ============================================================
function getCurrentUser() {
  try {
    const raw = localStorage.getItem('user');
    if (raw) return JSON.parse(raw);
  } catch {}
  return { firstName: 'Dr.', lastName: 'Nkosi', role: 'STAFF' };
}

function userName() {
  return `${currentUser.firstName || 'You'} ${currentUser.lastName || ''}`.trim();
}

// ============================================================
//  Storage + mock data
// ============================================================
function loadEvents() {
  try {
    const raw = localStorage.getItem('campusEvents');
    if (raw) return JSON.parse(raw);
    const mock = getMockEvents();
    localStorage.setItem('campusEvents', JSON.stringify(mock));
    return mock;
  } catch {
    return [];
  }
}

function saveEvents() {
  localStorage.setItem('campusEvents', JSON.stringify(events));
}

function getMockEvents() {
  const today = new Date();
  const d = (daysAhead) => {
    const x = new Date(today);
    x.setDate(today.getDate() + daysAhead);
    return x.toISOString().split('T')[0];
  };

  return [
    {
      id: 'e1',
      title: 'Tech Career Fair 2026',
      description: 'Meet recruiters from top tech companies. Bring your CV and portfolio.',
      category: 'academic',
      date: d(2),
      time: '10:00',
      venue: 'Main Hall, Pretoria Campus',
      capacity: 200,
      going: 87,
      interested: 42,
      createdBy: 'Faculty of ICT',
      createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'e2',
      title: 'Spring Day Braai',
      description: 'Free boerewors rolls, music, and games. Bring your friends!',
      category: 'social',
      date: d(5),
      time: '12:00',
      venue: 'Soshanguve Campus Lawn',
      capacity: 100,
      going: 64,
      interested: 28,
      createdBy: 'SRC',
      createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'e3',
      title: 'Hackathon Kickoff',
      description: '48-hour coding marathon. Form teams, pick a problem, build something real.',
      category: 'academic',
      date: d(9),
      time: '08:00',
      venue: 'ICT Building, Lab 4',
      capacity: 60,
      going: 41,
      interested: 15,
      createdBy: 'CS Society',
      createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'e4',
      title: 'Inter-Faculty Soccer Finals',
      description: 'Support your faculty! Come cheer for your team in the finals.',
      category: 'sports',
      date: d(12),
      time: '15:00',
      venue: 'Sports Field A',
      capacity: 300,
      going: 156,
      interested: 89,
      createdBy: 'Sports Department',
      createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'e5',
      title: 'Cultural Dance Showcase',
      description: 'An evening of music and dance from across South Africa. Free entry.',
      category: 'cultural',
      date: d(15),
      time: '18:00',
      venue: 'Auditorium, Building 7',
      capacity: 150,
      going: 72,
      interested: 33,
      createdBy: 'Arts Council',
      createdAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString(),
    },
  ];
}

// ============================================================
//  Render events
// ============================================================
function renderEvents() {
  eventsGrid.innerHTML = '';

  let filtered = events;

  if (currentFilter === 'mine') {
    filtered = events.filter(e => e.createdBy === userName());
  } else if (currentFilter !== 'all') {
    filtered = events.filter(e => e.category === currentFilter);
  }

  filtered.sort((a, b) => new Date(a.date) - new Date(b.date));

  eventsCount.textContent = `${filtered.length} event${filtered.length === 1 ? '' : 's'}`;

  if (filtered.length === 0) {
    eventsGrid.classList.add('hidden');
    emptyState.classList.remove('hidden');

    if (currentFilter === 'mine') {
      emptyTitle.textContent = 'You haven\'t created any events yet';
      emptyMsg.textContent = 'Click "Create Event" to make your first one.';
    } else {
      emptyTitle.textContent = 'No events to show';
      emptyMsg.textContent = 'Try a different filter, or create a new event.';
    }
    return;
  }

  eventsGrid.classList.remove('hidden');
  emptyState.classList.add('hidden');

  filtered.forEach(event => {
    eventsGrid.appendChild(createEventCard(event));
  });
}

function createEventCard(event) {
  const card = document.createElement('div');
  const isOwn = event.createdBy === userName();
  card.className = 'event-card' + (isOwn ? ' own-event' : '');

  const dateLabel = formatDate(event.date);
  const capacityPercent = event.capacity ? Math.min((event.going / event.capacity) * 100, 100) : 0;

  card.innerHTML = `
    <div class="event-header cat-${event.category}">
      <span class="event-category-pill">${event.category}</span>
      ${isOwn ? '<span class="event-owner-badge">Your Event</span>' : ''}
    </div>
    <div class="event-body">
      <h3 class="event-title">${escapeHtml(event.title)}</h3>
      <p class="event-description">${escapeHtml(event.description || 'No description.')}</p>

      <div class="event-meta-row">
        <div class="event-meta">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
            <line x1="16" y1="2" x2="16" y2="6"/>
            <line x1="8" y1="2" x2="8" y2="6"/>
            <line x1="3" y1="10" x2="21" y2="10"/>
          </svg>
          <span>${dateLabel} · ${event.time}</span>
        </div>
        <div class="event-meta">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
            <circle cx="12" cy="10" r="3"/>
          </svg>
          <span>${escapeHtml(event.venue)}</span>
        </div>
      </div>

      <div class="event-rsvp-stats">
        <div class="rsvp-stat">
          <span class="rsvp-stat-num">${event.going}</span>
          <span class="rsvp-stat-lbl">Going</span>
        </div>
        <div class="rsvp-stat">
          <span class="rsvp-stat-num">${event.interested || 0}</span>
          <span class="rsvp-stat-lbl">Interested</span>
        </div>
      </div>
    </div>
  `;

  card.addEventListener('click', () => openDetail(event.id));
  return card;
}

// ============================================================
//  Detail modal
// ============================================================
function openDetail(id) {
  const event = events.find(e => e.id === id);
  if (!event) return;

  detailTitle.textContent = event.title;

  const isOwn = event.createdBy === userName();
  const dateLabel = formatDateLong(event.date);

  detailBody.innerHTML = `
    <div class="detail-hero cat-${event.category}">
      <span class="hero-pill">${event.category}</span>
      <h3>${escapeHtml(event.title)}</h3>
    </div>

    <div class="detail-row">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
        <line x1="16" y1="2" x2="16" y2="6"/>
        <line x1="8" y1="2" x2="8" y2="6"/>
        <line x1="3" y1="10" x2="21" y2="10"/>
      </svg>
      <span><strong>${dateLabel}</strong> at ${event.time}</span>
    </div>

    <div class="detail-row">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
        <circle cx="12" cy="10" r="3"/>
      </svg>
      <span>${escapeHtml(event.venue)}</span>
    </div>

    <div class="detail-row">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
        <circle cx="12" cy="7" r="4"/>
      </svg>
      <span>Organized by <strong>${escapeHtml(event.createdBy)}</strong></span>
    </div>

    <p class="detail-desc">${escapeHtml(event.description || 'No description.')}</p>

    <div class="detail-rsvp-summary">
      <div class="rsvp-stat">
        <span class="rsvp-stat-num">${event.going}</span>
        <span class="rsvp-stat-lbl">Going${event.capacity ? ` / ${event.capacity}` : ''}</span>
      </div>
      <div class="rsvp-stat">
        <span class="rsvp-stat-num">${event.interested || 0}</span>
        <span class="rsvp-stat-lbl">Interested</span>
      </div>
    </div>
  `;

  // Owner actions
  if (isOwn) {
    detailActions.innerHTML = `
      <button class="btn-danger" id="deleteEventBtn">Delete Event</button>
    `;
    document.getElementById('deleteEventBtn').addEventListener('click', () => deleteEvent(event.id));
  } else {
    detailActions.innerHTML = '';
  }

  detailModal.classList.remove('hidden');
}

function closeDetailModal() {
  detailModal.classList.add('hidden');
}

closeDetail.addEventListener('click', closeDetailModal);
detailModal.addEventListener('click', (e) => {
  if (e.target === detailModal) closeDetailModal();
});

function deleteEvent(id) {
  const event = events.find(e => e.id === id);
  if (!event) return;

  if (!confirm(`Delete "${event.title}"? This cannot be undone.`)) return;

  events = events.filter(e => e.id !== id);
  saveEvents();
  renderEvents();
  closeDetailModal();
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

createForm.addEventListener('submit', (e) => {
  e.preventDefault();
  modalError.classList.add('hidden');

  const title = document.getElementById('eventTitle').value.trim();
  const description = document.getElementById('eventDescription').value.trim();
  const category = document.getElementById('eventCategory').value;
  const capacity = parseInt(document.getElementById('eventCapacity').value, 10);
  const date = document.getElementById('eventDate').value;
  const time = document.getElementById('eventTime').value;
  const venue = document.getElementById('eventVenue').value.trim();

  if (!title || !category || !date || !time || !venue) {
    return showModalError('Please fill in all required fields.');
  }
  if (isNaN(capacity) || capacity < 1) {
    return showModalError('Capacity must be at least 1.');
  }

  const newEvent = {
    id: 'e' + Date.now(),
    title,
    description,
    category,
    date,
    time,
    venue,
    capacity,
    going: 0,
    interested: 0,
    createdBy: userName(),
    createdAt: new Date().toISOString(),
  };

  events.unshift(newEvent);
  saveEvents();
  renderEvents();
  closeCreateModal();

  // Switch to "My Events"
  filterTabs.forEach(t => t.classList.remove('active'));
  document.querySelector('.filter-tab[data-filter="mine"]').classList.add('active');
  currentFilter = 'mine';
  renderEvents();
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
    renderEvents();
  });
});

// ============================================================
//  Escape key
// ============================================================
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!createModal.classList.contains('hidden')) closeCreateModal();
  if (!detailModal.classList.contains('hidden')) closeDetailModal();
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
  return new Date(iso).toLocaleDateString('en-ZA', {
    day: 'numeric',
    month: 'short',
  });
}

function formatDateLong(iso) {
  return new Date(iso).toLocaleDateString('en-ZA', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

// ============================================================
//  Initial render
// ============================================================
renderEvents();