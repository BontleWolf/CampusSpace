// ============================================================
//  Student Directory — wired to backend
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

const directoryTabs = document.querySelectorAll('.directory-tab');
const peopleSection = $('peopleSection');
const placesSection = $('placesSection');
const peopleGrid = $('peopleGrid');
const placesGrid = $('placesGrid');
const emptyState = $('emptyState');
const searchInput = $('searchInput');

const personModal = $('personModal');
const closePerson = $('closePerson');
const personTitle = $('personTitle');
const personBody = $('personBody');

const placeModal = $('placeModal');
const closePlace = $('closePlace');
const placeTitle = $('placeTitle');
const placeBody = $('placeBody');
const placeActions = $('placeActions');

const peopleFilterTabs = peopleSection.querySelectorAll('.filter-tab');
const placesFilterTabs = placesSection.querySelectorAll('.filter-tab');

// ---------- State ----------
let currentTab = 'people';
let peopleFilter = 'all';
let placesFilter = 'all';
let searchTerm = '';
let people = [];
let places = [];

// ---------- Sidebar (same as before) ----------
const savedState = localStorage.getItem('sidebarCollapsed');
if (savedState === 'true') { sidebar.classList.add('collapsed'); main.classList.add('expanded'); }
toggleBtn.addEventListener('click', () => {
  sidebar.classList.toggle('collapsed');
  main.classList.toggle('expanded');
  localStorage.setItem('sidebarCollapsed', sidebar.classList.contains('collapsed'));
});
if (window.innerWidth < 900) { sidebar.classList.add('collapsed'); main.classList.add('expanded'); }
if (logoutBtn) {
  logoutBtn.addEventListener('click', () => {
    if (!confirm('Are you sure you want to log out?')) return;
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'login.html';
  });
}

// ============================================================
//  Load from backend
// ============================================================
async function loadAll() {
  try {
    const peopleRes = await fetch(`${API}/directory/people`, { headers: authHeaders() });
    if (peopleRes.status === 401 || peopleRes.status === 403) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = 'login.html';
      return;
    }
    if (peopleRes.ok) people = await peopleRes.json();

    const placesRes = await fetch(`${API}/places`, { headers: authHeaders() });
    if (placesRes.ok) places = await placesRes.json();

    render();
  } catch (err) {
    console.error(err);
    emptyState.classList.remove('hidden');
  }
}

// ============================================================
//  Tab switcher, search, filters — same as before
// ============================================================
directoryTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    directoryTabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    currentTab = tab.dataset.tab;

    if (currentTab === 'people') {
      peopleSection.classList.remove('hidden');
      placesSection.classList.add('hidden');
      searchInput.placeholder = 'Search people by name or department…';
    } else {
      peopleSection.classList.add('hidden');
      placesSection.classList.remove('hidden');
      searchInput.placeholder = 'Search places by name or location…';
    }
    searchTerm = '';
    searchInput.value = '';
    render();
  });
});

searchInput.addEventListener('input', () => {
  searchTerm = searchInput.value.trim().toLowerCase();
  render();
});

peopleFilterTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    peopleFilterTabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    peopleFilter = tab.dataset.filter;
    renderPeople();
  });
});

placesFilterTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    placesFilterTabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    placesFilter = tab.dataset.filter;
    renderPlaces();
  });
});

function render() {
  if (currentTab === 'people') renderPeople();
  else renderPlaces();
}

// ============================================================
//  People render
// ============================================================
function renderPeople() {
  peopleGrid.innerHTML = '';
  let filtered = people;
  if (peopleFilter !== 'all') filtered = filtered.filter(p => p.role === peopleFilter);
  if (searchTerm) {
    filtered = filtered.filter(p =>
      (p.name || '').toLowerCase().includes(searchTerm) ||
      (p.department || '').toLowerCase().includes(searchTerm) ||
      (p.faculty || '').toLowerCase().includes(searchTerm) ||
      (p.roleLabel || '').toLowerCase().includes(searchTerm)
    );
  }
  if (filtered.length === 0) {
    peopleGrid.classList.add('hidden');
    emptyState.classList.remove('hidden');
    return;
  }
  peopleGrid.classList.remove('hidden');
  emptyState.classList.add('hidden');
  filtered.forEach(person => peopleGrid.appendChild(createPersonCard(person)));
}

function createPersonCard(person) {
  const card = document.createElement('div');
  card.className = 'person-card';
  const avatarClass = person.role === 'student' ? 'student' : (person.role === 'staff' ? 'staff' : '');
  const initials = getInitials(person.name);
  card.innerHTML = `
    <div class="person-avatar ${avatarClass}">${initials}</div>
    <div class="person-info">
      <div class="person-name">${escapeHtml(person.name)}</div>
      <div class="person-role">${escapeHtml(person.roleLabel)}</div>
      ${person.department ? `<div class="person-dept">${escapeHtml(person.department)}</div>` : ''}
      ${person.email ? `
        <div class="person-contact">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
            <polyline points="22,6 12,13 2,6"/>
          </svg>
          <span>${escapeHtml(person.email)}</span>
        </div>
      ` : ''}
    </div>
  `;
  card.addEventListener('click', () => openPerson(person.id));
  return card;
}

// ============================================================
//  Places render
// ============================================================
function renderPlaces() {
  placesGrid.innerHTML = '';
  let filtered = places;
  if (placesFilter !== 'all') filtered = filtered.filter(p => p.category === placesFilter);
  if (searchTerm) {
    filtered = filtered.filter(p =>
      (p.name || '').toLowerCase().includes(searchTerm) ||
      (p.description || '').toLowerCase().includes(searchTerm) ||
      (p.location || '').toLowerCase().includes(searchTerm) ||
      (p.category || '').toLowerCase().includes(searchTerm)
    );
  }
  if (filtered.length === 0) {
    placesGrid.classList.add('hidden');
    emptyState.classList.remove('hidden');
    return;
  }
  placesGrid.classList.remove('hidden');
  emptyState.classList.add('hidden');
  filtered.forEach(place => placesGrid.appendChild(createPlaceCard(place)));
}

function createPlaceCard(place) {
  const card = document.createElement('div');
  card.className = 'place-card';
  const categoryLabels = { building: 'Building', lab: 'Lab', service: 'Service', venue: 'Venue' };
  const categoryLabel = categoryLabels[place.category] || place.category;
  const categoryIcons = {
    building: '<path d="M3 21h18M5 21V7l8-4v18M19 21V11l-6-4"/>',
    lab: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/>',
    service: '<path d="M20 7h-4V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z"/>',
    venue: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>',
  };
  card.innerHTML = `
    <div class="place-image cat-${place.category}">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        ${categoryIcons[place.category] || ''}
      </svg>
    </div>
    <div class="place-body">
      <span class="place-category cat-${place.category}">${categoryLabel}</span>
      <div class="place-name">${escapeHtml(place.name)}</div>
      <div class="place-desc">${escapeHtml(place.description || '')}</div>
      <div class="place-location">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
          <circle cx="12" cy="10" r="3"/>
        </svg>
        <span>${escapeHtml(place.location || '')}</span>
      </div>
    </div>
  `;
  card.addEventListener('click', () => openPlace(place.id));
  return card;
}

// ============================================================
//  Person detail modal
// ============================================================
function openPerson(id) {
  const person = people.find(p => Number(p.id) === Number(id));
  if (!person) return;
  personTitle.textContent = person.roleLabel || 'Person';
  const avatarClass = person.role === 'student' ? 'student' : (person.role === 'staff' ? 'staff' : '');
  const initials = getInitials(person.name);
  personBody.innerHTML = `
    <div class="detail-header">
      <div class="detail-avatar ${avatarClass}">${initials}</div>
      <div>
        <div class="detail-name">${escapeHtml(person.name)}</div>
        <div class="detail-role">${escapeHtml(person.roleLabel || '')}${person.department ? ' · ' + escapeHtml(person.department) : ''}</div>
      </div>
    </div>
    <div class="detail-info-list">
      ${person.email ? `
        <div class="detail-row">
          <div><strong>Email</strong>
          <a href="mailto:${escapeHtml(person.email)}" style="color:var(--tut-red);text-decoration:none;">${escapeHtml(person.email)}</a></div>
        </div>` : ''}
      ${person.phone ? `<div class="detail-row"><div><strong>Phone</strong> <span>${escapeHtml(person.phone)}</span></div></div>` : ''}
      ${person.faculty ? `<div class="detail-row"><div><strong>Faculty</strong> <span>${escapeHtml(person.faculty)}</span></div></div>` : ''}
      ${person.office ? `<div class="detail-row"><div><strong>Office</strong> <span>${escapeHtml(person.office)}</span></div></div>` : ''}
      ${person.officeHours ? `<div class="detail-row"><div><strong>Office Hours</strong> <span>${escapeHtml(person.officeHours)}</span></div></div>` : ''}
    </div>
  `;
  personModal.classList.remove('hidden');
}

function closePersonModal() { personModal.classList.add('hidden'); }
closePerson.addEventListener('click', closePersonModal);
personModal.addEventListener('click', (e) => { if (e.target === personModal) closePersonModal(); });

// ============================================================
//  Place detail modal
// ============================================================
function openPlace(id) {
  const place = places.find(p => Number(p.id) === Number(id));
  if (!place) return;
  const categoryLabels = { building: 'Building', lab: 'Lab', service: 'Service', venue: 'Venue' };
  placeTitle.textContent = categoryLabels[place.category] || 'Place';
  placeBody.innerHTML = `
    <span class="detail-category cat-${place.category}">${categoryLabels[place.category] || place.category}</span>
    <h3 class="detail-title">${escapeHtml(place.name)}</h3>
    <p class="detail-desc">${escapeHtml(place.description || '')}</p>
    <div class="detail-info-list">
      <div class="detail-row"><strong>Location:</strong> <span>${escapeHtml(place.location || '')}</span></div>
      ${place.hours ? `<div class="detail-row"><strong>Hours:</strong> <span>${escapeHtml(place.hours)}</span></div>` : ''}
      ${place.contact ? `<div class="detail-row"><strong>Contact:</strong> <span>${escapeHtml(place.contact)}</span></div>` : ''}
      ${place.capacity ? `<div class="detail-row"><strong>Capacity:</strong> <span>${escapeHtml(place.capacity)}</span></div>` : ''}
    </div>
  `;
  placeActions.innerHTML = `<a href="student_campus-map.html" class="btn-contact" style="text-align:center;text-decoration:none;display:block;">View on Campus Map →</a>`;
  placeModal.classList.remove('hidden');
}

function closePlaceModal() { placeModal.classList.add('hidden'); }
closePlace.addEventListener('click', closePlaceModal);
placeModal.addEventListener('click', (e) => { if (e.target === placeModal) closePlaceModal(); });

// ============================================================
//  Escape + helpers + init
// ============================================================
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!personModal.classList.contains('hidden')) closePersonModal();
  if (!placeModal.classList.contains('hidden')) closePlaceModal();
});

function escapeHtml(str) {
  if (!str) return '';
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}
function getInitials(name) {
  if (!name) return '?';
  return name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
}

loadAll();