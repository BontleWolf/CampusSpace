// ============================================================
//  Staff Directory — view all, edit/add/delete places
// ============================================================

// ---------- Element refs ----------
const sidebar = document.getElementById('sidebar');
const main = document.getElementById('main');
const toggleBtn = document.getElementById('sidebarToggle');
const logoutBtn = document.getElementById('logoutBtn');

const directoryTabs = document.querySelectorAll('.directory-tab');
const peopleSection = document.getElementById('peopleSection');
const placesSection = document.getElementById('placesSection');
const peopleGrid = document.getElementById('peopleGrid');
const placesGrid = document.getElementById('placesGrid');
const emptyState = document.getElementById('emptyState');
const searchInput = document.getElementById('searchInput');

const personModal = document.getElementById('personModal');
const closePerson = document.getElementById('closePerson');
const personTitle = document.getElementById('personTitle');
const personBody = document.getElementById('personBody');

const placeModal = document.getElementById('placeModal');
const closePlace = document.getElementById('closePlace');
const placeTitle = document.getElementById('placeTitle');
const placeBody = document.getElementById('placeBody');
const placeActions = document.getElementById('placeActions');

const editPlaceModal = document.getElementById('editPlaceModal');
const editPlaceTitle = document.getElementById('editPlaceTitle');
const closeEditPlace = document.getElementById('closeEditPlace');
const cancelEditPlace = document.getElementById('cancelEditPlace');
const editPlaceForm = document.getElementById('editPlaceForm');
const savePlaceBtn = document.getElementById('savePlaceBtn');
const placeError = document.getElementById('placeError');
const addPlaceBtn = document.getElementById('addPlaceBtn');

const peopleFilterTabs = peopleSection.querySelectorAll('.filter-tab');
const placesFilterTabs = placesSection.querySelectorAll('.filter-tab');

// ---------- State ----------
let currentTab = 'people';
let peopleFilter = 'all';
let placesFilter = 'all';
let searchTerm = '';
let editingPlaceId = null;

// ============================================================
//  Data — people (read-only for staff)
// ============================================================
const people = [
  {
    id: 'p1',
    name: 'Dr. Thabo Nkosi',
    role: 'lecturer',
    roleLabel: 'Lecturer',
    department: 'Computer Science',
    faculty: 'Faculty of ICT',
    email: 'thabo.nkosi@tut.ac.za',
    phone: '012 382 5000',
    office: 'Building 5, Room 210',
    officeHours: 'Mon–Wed 10:00–12:00, Fri 09:00–11:00',
    modules: ['CSC301 — Programming III', 'CSC302 — Advanced Programming'],
  },
  {
    id: 'p2',
    name: 'Prof. Naledi Dlamini',
    role: 'lecturer',
    roleLabel: 'Lecturer',
    department: 'Mathematics',
    faculty: 'Faculty of Science',
    email: 'naledi.dlamini@tut.ac.za',
    phone: '012 382 5100',
    office: 'Building 3, Room 112',
    officeHours: 'Tue–Thu 14:00–16:00',
    modules: ['MAT201 — Linear Algebra'],
  },
  {
    id: 'p3',
    name: 'Ms. Lerato Mokoena',
    role: 'lecturer',
    roleLabel: 'Lecturer',
    department: 'Information Technology',
    faculty: 'Faculty of ICT',
    email: 'lerato.mokoena@tut.ac.za',
    phone: '012 382 5010',
    office: 'Building 5, Room 208',
    officeHours: 'Mon, Wed, Fri 11:00–13:00',
    modules: ['INF202 — Database Systems'],
  },
  {
    id: 'p4',
    name: 'Mr. Sipho Sithole',
    role: 'staff',
    roleLabel: 'Faculty Admin',
    department: 'ICT Faculty Office',
    faculty: 'Faculty of ICT',
    email: 'sipho.sithole@tut.ac.za',
    phone: '012 382 5020',
    office: 'Building 5, Room 101',
    officeHours: 'Mon–Fri 08:00–16:00',
  },
  {
    id: 'p5',
    name: 'Ms. Zinhle Khumalo',
    role: 'staff',
    roleLabel: 'Library Services',
    department: 'Library',
    faculty: 'Central Services',
    email: 'zinhle.khumalo@tut.ac.za',
    phone: '012 382 5200',
    office: 'Main Library, Ground Floor',
    officeHours: 'Mon–Thu 07:30–22:00, Fri 07:30–20:00',
  },
];

let places = loadPlaces();

// ============================================================
//  Storage + mock data
// ============================================================
function loadPlaces() {
  try {
    const raw = localStorage.getItem('campusPlaces');
    if (raw) return JSON.parse(raw);
    const mock = getMockPlaces();
    localStorage.setItem('campusPlaces', JSON.stringify(mock));
    return mock;
  } catch {
    return [];
  }
}

function savePlaces() {
  localStorage.setItem('campusPlaces', JSON.stringify(places));
}

function getMockPlaces() {
  return [
    {
      id: 'pl1',
      name: 'Building 5 — ICT Block',
      category: 'building',
      categoryLabel: 'Building',
      description: 'Main ICT teaching building. Houses computer labs, lecture halls, and faculty offices.',
      location: 'Central campus, next to Building 4',
      hours: 'Mon–Fri 07:00–22:00, Sat 08:00–16:00',
      contact: 'ICT Faculty Office · 012 382 5000',
      capacity: '1,200 students',
    },
    {
      id: 'pl2',
      name: 'Building 3 — Science Block',
      category: 'building',
      categoryLabel: 'Building',
      description: 'Maths and science lecture theatres, tutorial rooms, and department offices.',
      location: 'East campus, near the library',
      hours: 'Mon–Fri 07:00–20:00',
      contact: 'Science Faculty Office · 012 382 5100',
      capacity: '800 students',
    },
    {
      id: 'pl3',
      name: 'ICT Lab 4 — Advanced Computing',
      category: 'lab',
      categoryLabel: 'Lab',
      description: 'High-spec workstations for programming, AI, and database practicals. 40 seats.',
      location: 'Building 5, First Floor',
      hours: 'Mon–Fri 08:00–18:00',
      contact: 'Lab Manager · lab4@tut.ac.za',
      capacity: '40 workstations',
    },
    {
      id: 'pl4',
      name: 'ICT Lab 2 — General Computing',
      category: 'lab',
      categoryLabel: 'Lab',
      description: 'General-purpose lab for tutorials and self-study. Booking required for groups.',
      location: 'Building 5, Ground Floor',
      hours: 'Mon–Fri 07:00–21:00',
      contact: 'Lab Manager · lab2@tut.ac.za',
      capacity: '60 workstations',
    },
    {
      id: 'pl5',
      name: 'Main Library',
      category: 'service',
      categoryLabel: 'Service',
      description: 'Central library with study spaces, computer access, book borrowing, and research support.',
      location: 'Central campus',
      hours: 'Mon–Thu 07:30–22:00, Fri 07:30–20:00, Sat 09:00–17:00',
      contact: 'Library Services · 012 382 5200',
      capacity: '500 study seats',
    },
    {
      id: 'pl6',
      name: 'Student Health Centre',
      category: 'service',
      categoryLabel: 'Service',
      description: 'On-campus clinic offering primary healthcare, counselling, and referrals.',
      location: 'Building 8, Ground Floor',
      hours: 'Mon–Fri 08:00–16:30',
      contact: '012 382 5400',
      capacity: 'Walk-in',
    },
    {
      id: 'pl7',
      name: 'Main Hall / Auditorium',
      category: 'venue',
      categoryLabel: 'Venue',
      description: 'Large auditorium for events, ceremonies, guest lectures, and conferences.',
      location: 'Central campus',
      hours: 'By booking only',
      contact: 'Events Office · events@tut.ac.za',
      capacity: '1,500 seats',
    },
    {
      id: 'pl8',
      name: 'Sports Field A',
      category: 'venue',
      categoryLabel: 'Venue',
      description: 'Main outdoor sports field. Football, rugby, athletics. Booking required.',
      location: 'Sports complex, south campus',
      hours: 'Mon–Sat 06:00–18:00',
      contact: 'Sports Department · 012 382 5300',
      capacity: 'Outdoor field',
    },
  ];
}

// ============================================================
//  Sidebar
// ============================================================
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
//  Tab switcher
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

// ============================================================
//  Search
// ============================================================
searchInput.addEventListener('input', () => {
  searchTerm = searchInput.value.trim().toLowerCase();
  render();
});

// ============================================================
//  Filter tabs
// ============================================================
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

// ============================================================
//  Render dispatcher
// ============================================================
function render() {
  if (currentTab === 'people') {
    renderPeople();
  } else {
    renderPlaces();
  }
}

// ============================================================
//  People
// ============================================================
function renderPeople() {
  peopleGrid.innerHTML = '';

  let filtered = people;

  if (peopleFilter !== 'all') {
    filtered = filtered.filter(p => p.role === peopleFilter);
  }

  if (searchTerm) {
    filtered = filtered.filter(p =>
      p.name.toLowerCase().includes(searchTerm) ||
      p.department.toLowerCase().includes(searchTerm) ||
      p.faculty.toLowerCase().includes(searchTerm) ||
      p.roleLabel.toLowerCase().includes(searchTerm)
    );
  }

  if (filtered.length === 0) {
    peopleGrid.classList.add('hidden');
    emptyState.classList.remove('hidden');
    return;
  }

  peopleGrid.classList.remove('hidden');
  emptyState.classList.add('hidden');

  filtered.forEach(person => {
    peopleGrid.appendChild(createPersonCard(person));
  });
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
      <div class="person-dept">${escapeHtml(person.department)}</div>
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
//  Places
// ============================================================
function renderPlaces() {
  placesGrid.innerHTML = '';

  let filtered = places;

  if (placesFilter !== 'all') {
    filtered = filtered.filter(p => p.category === placesFilter);
  }

  if (searchTerm) {
    filtered = filtered.filter(p =>
      p.name.toLowerCase().includes(searchTerm) ||
      p.description.toLowerCase().includes(searchTerm) ||
      p.location.toLowerCase().includes(searchTerm) ||
      p.categoryLabel.toLowerCase().includes(searchTerm)
    );
  }

  if (filtered.length === 0) {
    placesGrid.classList.add('hidden');
    emptyState.classList.remove('hidden');
    return;
  }

  placesGrid.classList.remove('hidden');
  emptyState.classList.add('hidden');

  filtered.forEach(place => {
    placesGrid.appendChild(createPlaceCard(place));
  });
}

function createPlaceCard(place) {
  const card = document.createElement('div');
  card.className = 'place-card';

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
      <span class="place-category cat-${place.category}">${place.categoryLabel}</span>
      <div class="place-name">${escapeHtml(place.name)}</div>
      <div class="place-desc">${escapeHtml(place.description)}</div>
      <div class="place-location">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
          <circle cx="12" cy="10" r="3"/>
        </svg>
        <span>${escapeHtml(place.location)}</span>
      </div>
    </div>
  `;

  card.addEventListener('click', () => openPlace(place.id));
  return card;
}

// ============================================================
//  Person detail
// ============================================================
function openPerson(id) {
  const person = people.find(p => p.id === id);
  if (!person) return;

  personTitle.textContent = person.roleLabel;

  const avatarClass = person.role === 'student' ? 'student' : (person.role === 'staff' ? 'staff' : '');
  const initials = getInitials(person.name);

  personBody.innerHTML = `
    <div class="detail-header">
      <div class="detail-avatar ${avatarClass}">${initials}</div>
      <div>
        <div class="detail-name">${escapeHtml(person.name)}</div>
        <div class="detail-role">${escapeHtml(person.roleLabel)} · ${escapeHtml(person.department)}</div>
      </div>
    </div>

    <div class="detail-info-list">
      ${person.email ? `
        <div class="detail-row">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
            <polyline points="22,6 12,13 2,6"/>
          </svg>
          <div>
            <strong>Email</strong>
            <a href="mailto:${escapeHtml(person.email)}" style="color:var(--tut-red);text-decoration:none;">${escapeHtml(person.email)}</a>
          </div>
        </div>
      ` : ''}

      ${person.phone ? `
        <div class="detail-row">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
          </svg>
          <div>
            <strong>Phone</strong>
            <span>${escapeHtml(person.phone)}</span>
          </div>
        </div>
      ` : ''}

      ${person.faculty ? `
        <div class="detail-row">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/>
            <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
          </svg>
          <div>
            <strong>Faculty</strong>
            <span>${escapeHtml(person.faculty)}</span>
          </div>
        </div>
      ` : ''}

      ${person.office ? `
        <div class="detail-row">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
            <circle cx="12" cy="10" r="3"/>
          </svg>
          <div>
            <strong>Office</strong>
            <span>${escapeHtml(person.office)}</span>
          </div>
        </div>
      ` : ''}

      ${person.officeHours ? `
        <div class="detail-row">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"/>
            <polyline points="12 6 12 12 16 14"/>
          </svg>
          <div>
            <strong>Office Hours</strong>
            <span>${escapeHtml(person.officeHours)}</span>
          </div>
        </div>
      ` : ''}

      ${person.modules && person.modules.length > 0 ? `
        <div class="detail-row">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
          </svg>
          <div>
            <strong>Teaches</strong>
            <span>${person.modules.map(m => escapeHtml(m)).join('<br>')}</span>
          </div>
        </div>
      ` : ''}
    </div>
  `;

  personModal.classList.remove('hidden');
}

function closePersonModal() {
  personModal.classList.add('hidden');
}

closePerson.addEventListener('click', closePersonModal);
personModal.addEventListener('click', (e) => {
  if (e.target === personModal) closePersonModal();
});

// ============================================================
//  Place detail
// ============================================================
function openPlace(id) {
  const place = places.find(p => p.id === id);
  if (!place) return;

  placeTitle.textContent = place.categoryLabel;

  const categoryIcons = {
    building: '<path d="M3 21h18M5 21V7l8-4v18M19 21V11l-6-4"/>',
    lab: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/>',
    service: '<path d="M20 7h-4V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z"/>',
    venue: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>',
  };

  placeBody.innerHTML = `
    <div class="detail-hero cat-${place.category}">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        ${categoryIcons[place.category] || ''}
      </svg>
    </div>

    <span class="detail-category cat-${place.category}">${place.categoryLabel}</span>
    <h3 class="detail-title">${escapeHtml(place.name)}</h3>
    <p class="detail-desc">${escapeHtml(place.description)}</p>

    <div class="detail-info-list">
      <div class="detail-row">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
          <circle cx="12" cy="10" r="3"/>
        </svg>
        <strong>Location:</strong>
        <span>${escapeHtml(place.location)}</span>
      </div>
      ${place.hours ? `
        <div class="detail-row">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"/>
            <polyline points="12 6 12 12 16 14"/>
          </svg>
          <strong>Hours:</strong>
          <span>${escapeHtml(place.hours)}</span>
        </div>
      ` : ''}
      ${place.contact ? `
        <div class="detail-row">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
          </svg>
          <strong>Contact:</strong>
          <span>${escapeHtml(place.contact)}</span>
        </div>
      ` : ''}
      ${place.capacity ? `
        <div class="detail-row">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
            <circle cx="9" cy="7" r="4"/>
          </svg>
          <strong>Capacity:</strong>
          <span>${escapeHtml(place.capacity)}</span>
        </div>
      ` : ''}
    </div>
  `;

  placeActions.innerHTML = `
    <button class="btn-edit" id="editPlaceBtn">Edit</button>
    <button class="btn-delete" id="deletePlaceBtn">Delete</button>
  `;

  document.getElementById('editPlaceBtn').addEventListener('click', () => openEditPlace(place.id));
  document.getElementById('deletePlaceBtn').addEventListener('click', () => deletePlace(place.id));

  placeModal.classList.remove('hidden');
}

function closePlaceModal() {
  placeModal.classList.add('hidden');
}

closePlace.addEventListener('click', closePlaceModal);
placeModal.addEventListener('click', (e) => {
  if (e.target === placeModal) closePlaceModal();
});

// ============================================================
//  Delete place
// ============================================================
function deletePlace(id) {
  const place = places.find(p => p.id === id);
  if (!place) return;

  if (!confirm(`Delete "${place.name}"? This cannot be undone.`)) return;

  places = places.filter(p => p.id !== id);
  savePlaces();
  renderPlaces();
  closePlaceModal();
}

// ============================================================
//  Add / Edit place modal
// ============================================================
addPlaceBtn.addEventListener('click', openAddPlace);

function openAddPlace() {
  editingPlaceId = null;
  editPlaceTitle.textContent = 'Add Place';
  savePlaceBtn.textContent = 'Save Place';
  editPlaceForm.reset();
  placeError.classList.add('hidden');
  editPlaceModal.classList.remove('hidden');
}

function openEditPlace(id) {
  const place = places.find(p => p.id === id);
  if (!place) return;

  editingPlaceId = id;
  editPlaceTitle.textContent = 'Edit Place';
  savePlaceBtn.textContent = 'Save Changes';

  document.getElementById('placeName').value = place.name;
  document.getElementById('placeCategory').value = place.category;
  document.getElementById('placeCapacity').value = place.capacity || '';
  document.getElementById('placeDescription').value = place.description || '';
  document.getElementById('placeLocation').value = place.location || '';
  document.getElementById('placeHours').value = place.hours || '';
  document.getElementById('placeContact').value = place.contact || '';

  placeError.classList.add('hidden');
  closePlaceModal();
  editPlaceModal.classList.remove('hidden');
}

function closeEditPlaceModal() {
  editPlaceModal.classList.add('hidden');
  editingPlaceId = null;
}

closeEditPlace.addEventListener('click', closeEditPlaceModal);
cancelEditPlace.addEventListener('click', closeEditPlaceModal);
editPlaceModal.addEventListener('click', (e) => {
  if (e.target === editPlaceModal) closeEditPlaceModal();
});

editPlaceForm.addEventListener('submit', (e) => {
  e.preventDefault();
  placeError.classList.add('hidden');

  const name = document.getElementById('placeName').value.trim();
  const category = document.getElementById('placeCategory').value;
  const capacity = document.getElementById('placeCapacity').value.trim();
  const description = document.getElementById('placeDescription').value.trim();
  const location = document.getElementById('placeLocation').value.trim();
  const hours = document.getElementById('placeHours').value.trim();
  const contact = document.getElementById('placeContact').value.trim();

  if (!name || !category || !location) {
    placeError.textContent = 'Name, category, and location are required.';
    placeError.classList.remove('hidden');
    return;
  }

  const categoryLabels = {
    building: 'Building',
    lab: 'Lab',
    service: 'Service',
    venue: 'Venue',
  };

  if (editingPlaceId) {
    const place = places.find(p => p.id === editingPlaceId);
    if (place) {
      place.name = name;
      place.category = category;
      place.categoryLabel = categoryLabels[category];
      place.capacity = capacity;
      place.description = description;
      place.location = location;
      place.hours = hours;
      place.contact = contact;
    }
  } else {
    const newPlace = {
      id: 'pl' + Date.now(),
      name,
      category,
      categoryLabel: categoryLabels[category],
      capacity,
      description,
      location,
      hours,
      contact,
    };
    places.push(newPlace);
  }

  savePlaces();
  renderPlaces();
  closeEditPlaceModal();

  // Switch to places tab if not already there
  if (currentTab !== 'places') {
    directoryTabs.forEach(t => t.classList.remove('active'));
    document.querySelector('.directory-tab[data-tab="places"]').classList.add('active');
    peopleSection.classList.add('hidden');
    placesSection.classList.remove('hidden');
    searchInput.placeholder = 'Search places by name or location…';
    currentTab = 'places';
  }
});

// ============================================================
//  Escape key
// ============================================================
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!personModal.classList.contains('hidden')) closePersonModal();
  if (!placeModal.classList.contains('hidden')) closePlaceModal();
  if (!editPlaceModal.classList.contains('hidden')) closeEditPlaceModal();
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

function getInitials(name) {
  if (!name) return '?';
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0])
    .join('')
    .toUpperCase();
}

// ============================================================
//  Initial render
// ============================================================
render();