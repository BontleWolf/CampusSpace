// ============================================================
//  Events page — browse + RSVP only (students)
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

const detailModal = document.getElementById('detailModal');
const closeDetail = document.getElementById('closeDetail');
const detailTitle = document.getElementById('detailTitle');
const detailBody = document.getElementById('detailBody');
const detailActions = document.getElementById('detailActions');

// ---------- State ----------
let events = loadEvents();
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
  if (!confirm('Are you sure you want to log out?')) return;
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = 'login.html';
});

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
      description: 'Meet recruiters from top tech companies. Bring your CV and portfolio. Dress smart-casual.',
      category: 'academic',
      date: d(2),
      time: '10:00',
      venue: 'Main Hall, Pretoria Campus',
      capacity: 200,
      going: 87,
      rsvp: null,
      createdBy: 'Faculty of ICT',
    },
    {
      id: 'e2',
      title: 'Spring Day Braai',
      description: 'Free boerewors rolls, music, and games. Bring your friends and enjoy the sunshine!',
      category: 'social',
      date: d(5),
      time: '12:00',
      venue: 'Soshanguve Campus Lawn',
      capacity: 100,
      going: 64,
      rsvp: null,
      createdBy: 'SRC',
    },
    {
      id: 'e3',
      title: 'Hackathon Kickoff',
      description: '48-hour coding marathon. Form teams, pick a problem, build something real. Food provided.',
      category: 'academic',
      date: d(9),
      time: '08:00',
      venue: 'ICT Building, Lab 4',
      capacity: 60,
      going: 41,
      rsvp: null,
      createdBy: 'CS Society',
    },
    {
      id: 'e4',
      title: 'Inter-Faculty Soccer Finals',
      description: 'Support your faculty! Come cheer for your team in the finals. Free entry.',
      category: 'sports',
      date: d(12),
      time: '15:00',
      venue: 'Sports Field A',
      capacity: 300,
      going: 156,
      rsvp: null,
      createdBy: 'Sports Department',
    },
    {
      id: 'e5',
      title: 'Cultural Dance Showcase',
      description: 'An evening of music and dance from across South Africa. Free entry, donations welcome.',
      category: 'cultural',
      date: d(15),
      time: '18:00',
      venue: 'Auditorium, Building 7',
      capacity: 150,
      going: 72,
      rsvp: null,
      createdBy: 'Arts Council',
    },
  ];
}

// ============================================================
//  Render events grid
// ============================================================
function renderEvents() {
  eventsGrid.innerHTML = '';

  let filtered = events;
  if (currentFilter === 'mine') {
    filtered = events.filter(e => e.rsvp);
  } else if (currentFilter !== 'all') {
    filtered = events.filter(e => e.category === currentFilter);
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
      emptyMsg.textContent = 'Try a different filter, or check back later.';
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
  card.className = 'event-card';

  const dateLabel = formatDate(event.date);
  const capacityPercent = event.capacity ? Math.min((event.going / event.capacity) * 100, 100) : 0;
  let fillClass = '';
  if (capacityPercent >= 100) fillClass = 'full';
  else if (capacityPercent >= 75) fillClass = 'warning';

  card.innerHTML = `
    <div class="event-header cat-${event.category}">
      <span class="event-category-pill">${event.category}</span>
    </div>
    <div class="event-body">
      <h3 class="event-title" data-id="${event.id}">${escapeHtml(event.title)}</h3>
      <p class="event-description">${escapeHtml(event.description || 'No description provided.')}</p>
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
        ${event.capacity ? `
        <div class="event-capacity">
          <div class="capacity-bar">
            <div class="capacity-fill ${fillClass}" style="width:${capacityPercent}%"></div>
          </div>
          <span class="capacity-text">${event.going}/${event.capacity} going</span>
        </div>
        ` : ''}
      </div>
    </div>
    <div class="event-footer">
      <button class="btn-rsvp ${event.rsvp === 'going' ? 'rsvped' : ''}" data-id="${event.id}">
        ${event.rsvp === 'going' ? '✓ Going' : 'RSVP'}
      </button>
      <button class="btn-interested ${event.rsvp === 'interested' ? 'interested' : ''}" data-id="${event.id}">
        ${event.rsvp === 'interested' ? '✓ Interested' : 'Interested'}
      </button>
    </div>
  `;

  card.querySelector('.event-title').addEventListener('click', () => openDetail(event.id));
  card.querySelector('.btn-rsvp').addEventListener('click', () => toggleRsvp(event.id, 'going'));
  card.querySelector('.btn-interested').addEventListener('click', () => toggleRsvp(event.id, 'interested'));

  return card;
}

// ============================================================
//  RSVP toggle
// ============================================================
function toggleRsvp(id, type) {
  const event = events.find(e => e.id === id);
  if (!event) return;

  if (event.rsvp === type) {
    // Clicking same state → remove RSVP
    if (type === 'going') event.going = Math.max(0, event.going - 1);
    event.rsvp = null;
  } else {
    // Switching states
    if (event.rsvp === 'going' && type !== 'going') {
      event.going = Math.max(0, event.going - 1);
    }
    if (type === 'going' && event.rsvp !== 'going') {
      if (event.capacity && event.going >= event.capacity) {
        return alert('This event is full. Mark yourself as Interested instead.');
      }
      event.going += 1;
    }
    event.rsvp = type;
  }

  saveEvents();
  renderEvents();

  if (!detailModal.classList.contains('hidden')) {
    openDetail(id);
  }
}

// ============================================================
//  Detail modal
// ============================================================
function openDetail(id) {
  const event = events.find(e => e.id === id);
  if (!event) return;

  detailTitle.textContent = event.title;

  const dateLabel = formatDateLong(event.date);
  const capacityPercent = event.capacity ? Math.min((event.going / event.capacity) * 100, 100) : 0;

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
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
        <circle cx="9" cy="7" r="4"/>
      </svg>
      <span><strong>${event.going}</strong>${event.capacity ? ` / ${event.capacity}` : ''} going${event.capacity && capacityPercent >= 100 ? ' · <span style="color:#dc2626;font-weight:700;">FULL</span>' : ''}</span>
    </div>

    <div class="detail-row">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
        <circle cx="12" cy="7" r="4"/>
      </svg>
      <span>Organized by <strong>${escapeHtml(event.createdBy)}</strong></span>
    </div>

    <p class="detail-desc">${escapeHtml(event.description || 'No description provided.')}</p>
  `;

  // Action buttons
  const isGoing = event.rsvp === 'going';
  const isInterested = event.rsvp === 'interested';

  detailActions.innerHTML = `
    <button class="btn-rsvp ${isGoing ? 'rsvped' : ''}" id="detailRsvpBtn">
      ${isGoing ? '✓ Going' : 'RSVP'}
    </button>
    <button class="btn-interested ${isInterested ? 'interested' : ''}" id="detailInterestedBtn">
      ${isInterested ? '✓ Interested' : 'Interested'}
    </button>
  `;

  document.getElementById('detailRsvpBtn').addEventListener('click', () => toggleRsvp(id, 'going'));
  document.getElementById('detailInterestedBtn').addEventListener('click', () => toggleRsvp(id, 'interested'));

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
//  Escape key closes modal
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
  const d = new Date(iso);
  return d.toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' });
}

function formatDateLong(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('en-ZA', {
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