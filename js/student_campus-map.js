// ============================================================
//  Campus Map — tab switcher, quick places, sidebar
// ============================================================

// ---------- Element refs ----------
const sidebar = document.getElementById('sidebar');
const main = document.getElementById('main');
const toggleBtn = document.getElementById('sidebarToggle');
const logoutBtn = document.getElementById('logoutBtn');

const mapTabs = document.querySelectorAll('.map-tab');
const viewOverhead = document.getElementById('viewOverhead');
const viewStreet = document.getElementById('viewStreet');
const overheadIframe = document.getElementById('overheadIframe');
const streetIframe = document.getElementById('streetIframe');
const overheadPlaceholder = document.getElementById('overheadPlaceholder');
const quickPlaceBtns = document.querySelectorAll('.quick-place-btn');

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
//  Tab switcher
// ============================================================
mapTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    mapTabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');

    const view = tab.dataset.view;

    if (view === 'overhead') {
      viewOverhead.classList.add('active');
      viewStreet.classList.remove('active');
    } else {
      viewOverhead.classList.remove('active');
      viewStreet.classList.add('active');
    }
  });
});

// ============================================================
//  API key detection
// ============================================================
// If the iframe src still contains YOUR_API_KEY_HERE, hide the iframe
// and show the placeholder instead. Once you replace it with a real key,
// the iframe shows automatically.
function checkApiKey() {
  const hasKey = !overheadIframe.src.includes('YOUR_API_KEY_HERE');

  if (hasKey) {
    // Show iframe, hide placeholder
    overheadIframe.style.display = 'block';
    streetIframe.style.display = 'block';
    if (overheadPlaceholder) overheadPlaceholder.style.display = 'none';
  } else {
    // Keep placeholder visible
    overheadIframe.style.display = 'none';
    streetIframe.style.display = 'none';
  }
}

checkApiKey();

// ============================================================
//  Quick place buttons
// ============================================================
quickPlaceBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const place = btn.dataset.place;
    const apiKey = getApiKey();

    if (!apiKey) {
      alert(`"${place}" — map requires a Google Maps API key.\n\nSee the code comments for setup instructions.`);
      return;
    }

    // Switch to overhead tab
    mapTabs.forEach(t => t.classList.remove('active'));
    document.querySelector('.map-tab[data-view="overhead"]').classList.add('active');
    viewOverhead.classList.add('active');
    viewStreet.classList.remove('active');

    // Update iframe to search for this place
    const query = encodeURIComponent(`${place}, Tshwane University of Technology Pretoria`);
    overheadIframe.src =
      `https://www.google.com/maps/embed/v1/place?key=${apiKey}&q=${query}&maptype=satellite&zoom=18`;
  });
});

function getApiKey() {
  const match = overheadIframe.src.match(/key=([^&]+)/);
  if (!match || match[1] === 'YOUR_API_KEY_HERE') return null;
  return match[1];
}

// ============================================================
//  If user's campus is NOT Pretoria, show a note
// ============================================================
const user = JSON.parse(localStorage.getItem('user') || '{}');
const campus = user.campus || 'Pretoria';

if (campus !== 'Pretoria') {
  const welcomeSub = document.querySelector('.welcome-sub');
  if (welcomeSub) {
    welcomeSub.innerHTML = `
      Tshwane University of Technology —
      <strong style="color:var(--tut-red);">${campus} Campus</strong>
      <br><small style="color:var(--ink-dim);font-size:12.5px;">Map currently showing Pretoria campus</small>
    `;
  }
}