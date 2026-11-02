// ============================================================
//  Staff Campus Map — Leaflet map with venue pins
// ============================================================

// ---------- Element refs ----------
const sidebar = document.getElementById('sidebar');
const main = document.getElementById('main');
const toggleBtn = document.getElementById('sidebarToggle');
const logoutBtn = document.getElementById('logoutBtn');
const placeCount = document.getElementById('placeCount');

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
//  TUT Pretoria campus coordinates
// ============================================================
const CAMPUS_CENTER = [-25.7479, 28.2293];
const CAMPUS_ZOOM = 17;

// ============================================================
//  Load places from localStorage (same store as staff directory)
//  If none exist, use mock places with coordinates
// ============================================================
let places = loadPlacesWithCoords();

function loadPlacesWithCoords() {
  try {
    const raw = localStorage.getItem('campusPlaces');
    if (raw) {
      const stored = JSON.parse(raw);
      // Attach coordinates if missing (mock coords for demo)
      return stored.map((place, i) => ({
        ...place,
        coords: place.coords || getMockCoords(i),
      }));
    }
  } catch {}

  // Fallback: full mock places with coordinates
  return getMockPlacesWithCoords();
}

function getMockCoords(index) {
  // Spread pins around the campus center — rough offsets in degrees
  const offsets = [
    [-0.0010, -0.0008],
    [0.0008, -0.0010],
    [0.0006, 0.0011],
    [-0.0012, 0.0005],
    [0.0015, -0.0003],
    [-0.0004, 0.0013],
    [0.0009, 0.0008],
    [-0.0018, 0.0010],
    [0.0020, 0.0015],
    [-0.0008, -0.0015],
  ];
  const off = offsets[index % offsets.length];
  return [CAMPUS_CENTER[0] + off[0], CAMPUS_CENTER[1] + off[1]];
}

function getMockPlacesWithCoords() {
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
      coords: [-25.7470, 28.2285],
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
      coords: [-25.7487, 28.2278],
    },
    {
      id: 'pl3',
      name: 'ICT Lab 4 — Advanced Computing',
      category: 'lab',
      categoryLabel: 'Lab',
      description: 'High-spec workstations for programming, AI, and database practicals.',
      location: 'Building 5, First Floor',
      hours: 'Mon–Fri 08:00–18:00',
      contact: 'Lab Manager · lab4@tut.ac.za',
      capacity: '40 workstations',
      coords: [-25.7472, 28.2290],
    },
    {
      id: 'pl4',
      name: 'ICT Lab 2 — General Computing',
      category: 'lab',
      categoryLabel: 'Lab',
      description: 'General-purpose lab for tutorials and self-study.',
      location: 'Building 5, Ground Floor',
      hours: 'Mon–Fri 07:00–21:00',
      contact: 'Lab Manager · lab2@tut.ac.za',
      capacity: '60 workstations',
      coords: [-25.7475, 28.2288],
    },
    {
      id: 'pl5',
      name: 'Main Library',
      category: 'service',
      categoryLabel: 'Service',
      description: 'Central library with study spaces, computer access, and research support.',
      location: 'Central campus',
      hours: 'Mon–Thu 07:30–22:00',
      contact: 'Library Services · 012 382 5200',
      capacity: '500 study seats',
      coords: [-25.7490, 28.2295],
    },
    {
      id: 'pl6',
      name: 'Student Health Centre',
      category: 'service',
      categoryLabel: 'Service',
      description: 'On-campus clinic offering primary healthcare and counselling.',
      location: 'Building 8, Ground Floor',
      hours: 'Mon–Fri 08:00–16:30',
      contact: '012 382 5400',
      capacity: 'Walk-in',
      coords: [-25.7465, 28.2300],
    },
    {
      id: 'pl7',
      name: 'Main Hall / Auditorium',
      category: 'venue',
      categoryLabel: 'Venue',
      description: 'Large auditorium for events, ceremonies, and conferences.',
      location: 'Central campus',
      hours: 'By booking only',
      contact: 'Events Office · events@tut.ac.za',
      capacity: '1,500 seats',
      coords: [-25.7480, 28.2305],
    },
    {
      id: 'pl8',
      name: 'Sports Field A',
      category: 'venue',
      categoryLabel: 'Venue',
      description: 'Main outdoor sports field. Football, rugby, athletics.',
      location: 'Sports complex, south campus',
      hours: 'Mon–Sat 06:00–18:00',
      contact: 'Sports Department · 012 382 5300',
      capacity: 'Outdoor field',
      coords: [-25.7500, 28.2280],
    },
  ];
}

// ============================================================
//  Initialize Leaflet map
// ============================================================
const map = L.map('campusMap', {
  center: CAMPUS_CENTER,
  zoom: CAMPUS_ZOOM,
  zoomControl: true,
  scrollWheelZoom: true,
});

// Tile layer — OpenStreetMap (free, no API key)
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '© OpenStreetMap contributors',
  maxZoom: 19,
}).addTo(map);

// ============================================================
//  Add markers for each place
// ============================================================
const categoryColors = {
  building: '#2563EB',
  lab: '#7C3AED',
  service: '#16A34A',
  venue: '#EA580C',
};

const categoryIcons = {
  building: '🏢',
  lab: '🔬',
  service: '🏥',
  venue: '🎭',
};

places.forEach(place => {
  if (!place.coords) return;

  const color = categoryColors[place.category] || '#D2232A';

  const iconHtml = `
    <div class="map-pin-marker cat-${place.category}">
      <span class="pin-inner">${categoryIcons[place.category] || '📍'}</span>
    </div>
  `;

  const customIcon = L.divIcon({
    className: 'custom-pin',
    html: iconHtml,
    iconSize: [30, 30],
    iconAnchor: [15, 30],
    popupAnchor: [0, -30],
  });

  const marker = L.marker(place.coords, { icon: customIcon }).addTo(map);

  const popupHtml = `
    <div class="map-popup">
      <div class="map-popup-title">${escapeHtml(place.name)}</div>
      <span class="map-popup-category cat-${place.category}">${place.categoryLabel}</span>
      <p class="map-popup-desc">${escapeHtml(place.description || '')}</p>
      <div class="map-popup-meta">
        ${place.location ? `<div><strong>Location:</strong> ${escapeHtml(place.location)}</div>` : ''}
        ${place.hours ? `<div><strong>Hours:</strong> ${escapeHtml(place.hours)}</div>` : ''}
        ${place.capacity ? `<div><strong>Capacity:</strong> ${escapeHtml(place.capacity)}</div>` : ''}
      </div>
    </div>
  `;

  marker.bindPopup(popupHtml, {
    maxWidth: 280,
    minWidth: 220,
    closeButton: true,
    autoPan: true,
  });
});

// Update count
placeCount.textContent = places.filter(p => p.coords).length;

// ============================================================
//  Ensure map renders correctly after sidebar transitions
// ============================================================
// Leaflet needs a nudge when the container size changes
setTimeout(() => {
  map.invalidateSize();
}, 300);

toggleBtn.addEventListener('click', () => {
  setTimeout(() => map.invalidateSize(), 350);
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