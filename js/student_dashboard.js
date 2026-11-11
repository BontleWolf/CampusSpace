// ============================================================
//  Student Dashboard — sidebar toggle, logout, welcome message
// ============================================================

const sidebar = document.getElementById('sidebar');
const main = document.getElementById('main');
const toggleBtn = document.getElementById('sidebarToggle');
const logoutBtn = document.getElementById('logoutBtn');

// ---------- Sidebar toggle ----------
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

// ---------- Logout ----------
logoutBtn.addEventListener('click', () => {
  if (!confirm('Log out?')) return;
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = 'login.html';
});

// ---------- Welcome message ----------
try {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const welcomeH1 = document.querySelector('.welcome h1');
  if (welcomeH1 && user.firstName) {
    welcomeH1.textContent = `Welcome back, ${user.firstName} 👋`;
  }

  const avatar = document.querySelector('.avatar');
  if (avatar && user.firstName) {
    avatar.textContent = user.firstName.charAt(0).toUpperCase();
  }
} catch (e) {}