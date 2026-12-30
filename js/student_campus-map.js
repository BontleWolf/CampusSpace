// ============================================================
//  Campus Map — static image, switched by the user's campus
// ============================================================

const API = 'http://localhost:8080/api';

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
const campusImage = document.getElementById('campusImage');
const campusSub = document.getElementById('campusSub');
const campusNameHint = document.getElementById('campusNameHint');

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
//  Campus → image mapping
//  Keys are lowercased for case-insensitive matching.
//  Everything not listed falls back to the Pretoria image.
// ============================================================
const CAMPUS_IMAGES = {
  'soshanguve south': 'images/soshasouth_map.png',
  'soshanguve north': 'images/soshanorth_map.png',
  'emalahleni':       'images/emalahleni_map.png',
  'pretoria':         'images/pretoria_map.png',
};

const DEFAULT_CAMPUS = 'Pretoria';
const DEFAULT_IMAGE  = 'images/pretoria_map.png';

function imageForCampus(campus) {
  if (!campus) return DEFAULT_IMAGE;
  const key = String(campus).trim().toLowerCase();
  return CAMPUS_IMAGES[key] || DEFAULT_IMAGE;
}

// ============================================================
//  Load the user, pick the right campus image
// ============================================================
async function loadCampusMap() {
  try {
    const res = await fetch(`${API}/auth/me`, { headers: authHeaders() });

    if (res.status === 401 || res.status === 403) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = 'login.html';
      return;
    }

    if (!res.ok) throw new Error('Failed to load user');
    const user = await res.json();

    // Prefer the campus on the user record; fall back to the cached
    // localStorage user if /auth/me doesn't return it.
    let campus = user.campus;
    if (!campus) {
      try {
        const cached = JSON.parse(localStorage.getItem('user') || '{}');
        campus = cached.campus;
      } catch {}
    }
    campus = campus || DEFAULT_CAMPUS;

    campusImage.src = imageForCampus(campus);
    campusImage.alt = `Tshwane University of Technology — ${campus} Campus map`;

    if (campusSub) {
      campusSub.textContent = `Tshwane University of Technology — ${campus} Campus`;
    }
    if (campusNameHint) {
      campusNameHint.textContent = campus;
    }
  } catch (err) {
    console.error(err);
    // On any error, show the default map rather than a broken image
    campusImage.src = DEFAULT_IMAGE;
    campusImage.alt = 'Tshwane University of Technology — Pretoria Campus map';
  }
}

loadCampusMap();