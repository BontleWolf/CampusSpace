// ============================================================
//  Admin Profile — wired to backend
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
const logoutActionBtn = $('logoutActionBtn');
const pendingBadge = $('pendingBadge');

const profileAvatar = $('profileAvatar');
const profileName = $('profileName');
const profileBadge = $('profileBadge');
const profileMeta = $('profileMeta');
const topbarAvatar = $('topbarAvatar');

const editProfileBtn = $('editProfileBtn');
const editModal = $('editModal');
const closeEdit = $('closeEdit');
const cancelEdit = $('cancelEdit');
const editForm = $('editForm');
const editError = $('editError');

const statApprovals = $('statApprovals');
const statRejections = $('statRejections');
const statDeletions = $('statDeletions');
const statTotal = $('statTotal');
const recentActivity = $('recentActivity');

// ---------- State ----------
let currentAdmin = null;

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

function doLogout() {
  if (!confirm('Are you sure you want to log out?')) return;
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  localStorage.removeItem('adminUser');
  window.location.href = 'index.html';
}
if (logoutBtn) logoutBtn.addEventListener('click', doLogout);
if (logoutActionBtn) logoutActionBtn.addEventListener('click', doLogout);

// ============================================================
//  Load profile from backend
// ============================================================
async function loadProfile() {
  try {
    const res = await fetch(`${API}/auth/me`, { headers: authHeaders() });
    if (res.status === 401 || res.status === 403) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = 'login.html';
      return;
    }
    if (!res.ok) throw new Error('Failed to load profile');
    currentAdmin = await res.json();
    renderProfile();
  } catch (err) {
    console.error(err);
    // fallback so page doesn't look broken
    profileName.textContent = 'Admin';
    profileMeta.textContent = 'Could not load profile';
  }
}

// ============================================================
//  Render profile
// ============================================================
function renderProfile() {
  if (!currentAdmin) return;

  const fullName = `${currentAdmin.firstName || ''} ${currentAdmin.lastName || ''}`.trim()
    || currentAdmin.name
    || 'Admin';
  const initials = getInitials(fullName);

  profileAvatar.textContent = initials;
  profileName.textContent = fullName;
  topbarAvatar.textContent = (currentAdmin.firstName || fullName).charAt(0).toUpperCase();

  const roleLabel = {
    SUPER_ADMIN: 'Super Admin',
    ADMIN: 'Admin',
    FACULTY_ADMIN: 'Faculty Admin',
  }[currentAdmin.role] || 'Admin';
  profileBadge.textContent = roleLabel;

  profileMeta.textContent =
    `${currentAdmin.email || ''} · Member since ${formatDateLong(currentAdmin.createdAt)}`;

  setText('infoFirstName', currentAdmin.firstName);
  setText('infoLastName', currentAdmin.lastName);
  setText('infoEmail', currentAdmin.email);
  setText('infoPhone', currentAdmin.phoneNumber);
  setText('infoRole', roleLabel);
  setText('infoMemberSince', formatDateLong(currentAdmin.createdAt));
}

function setText(id, value) {
  const el = $(id);
  if (el) el.textContent = value || '—';
}

function getInitials(name) {
  if (!name) return '?';
  return name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
}

// ============================================================
//  Pending badge from backend
// ============================================================
async function loadPendingBadge() {
  try {
    const res = await fetch(`${API}/admin/pending`, { headers: authHeaders() });
    if (!res.ok) return;
    const pending = await res.json();
    const count = Array.isArray(pending) ? pending.length : 0;
    if (pendingBadge) {
      pendingBadge.textContent = count;
      pendingBadge.setAttribute('data-count', count);
    }
  } catch (err) {
    console.warn('Pending badge:', err.message);
  }
}

// ============================================================
//  Activity summary from audit API
// ============================================================
async function loadActivity() {
  try {
    const res = await fetch(`${API}/admin/audit-logs?page=0&size=4`, { headers: authHeaders() });
    if (!res.ok) throw new Error('Failed to load audit logs');
    const data = await res.json();

    const stats = data.stats || {};
    statApprovals.textContent = stats.approvals ?? 0;
    statRejections.textContent = stats.rejections ?? 0;
    statDeletions.textContent = stats.deletions ?? 0;
    statTotal.textContent = stats.total ?? 0;

    recentActivity.innerHTML = '';
    const logs = data.content || [];

    if (logs.length === 0) {
      recentActivity.innerHTML = '<p class="empty-hint">No recent activity yet.</p>';
      return;
    }

    logs.forEach(entry => {
      const item = document.createElement('div');
      item.className = 'activity-recent-item';
      item.innerHTML = `
        <span class="activity-recent-dot"></span>
        <div class="activity-recent-text">
          ${escapeHtml(entry.description || 'Performed an action')}
          <div class="activity-recent-time">${formatRelativeTime(entry.createdAt)}</div>
        </div>
      `;
      recentActivity.appendChild(item);
    });
  } catch (err) {
    console.error(err);
    recentActivity.innerHTML = `<p class="empty-hint">Could not load activity: ${escapeHtml(err.message)}</p>`;
  }
}

// ============================================================
//  Edit Profile modal
// ============================================================
if (editProfileBtn) editProfileBtn.addEventListener('click', openEdit);

function openEdit() {
  if (!currentAdmin) return;
  $('editFirstName').value = currentAdmin.firstName || '';
  $('editLastName').value = currentAdmin.lastName || '';
  $('editPhone').value = currentAdmin.phoneNumber || '';
  $('editEmail').value = currentAdmin.email || '';

  editError.classList.add('hidden');
  editModal.classList.remove('hidden');
}

function closeEditModal() { editModal.classList.add('hidden'); }

if (closeEdit) closeEdit.addEventListener('click', closeEditModal);
if (cancelEdit) cancelEdit.addEventListener('click', closeEditModal);
if (editModal) editModal.addEventListener('click', (e) => {
  if (e.target === editModal) closeEditModal();
});

if (editForm) {
  editForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    editError.classList.add('hidden');

    const firstName = $('editFirstName').value.trim();
    const lastName = $('editLastName').value.trim();
    const phoneNumber = $('editPhone').value.trim();

    if (!firstName || !lastName) {
      editError.textContent = 'First and last name are required.';
      editError.classList.remove('hidden');
      return;
    }

    try {
      const res = await fetch(`${API}/auth/me`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ firstName, lastName, phoneNumber })
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || 'Save failed');
      }
      // Re-fetch to show fresh data
      await loadProfile();
      closeEditModal();
    } catch (err) {
      editError.textContent = err.message || 'Could not save profile';
      editError.classList.remove('hidden');
    }
  });
}

// ============================================================
//  Escape key
// ============================================================
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && editModal && !editModal.classList.contains('hidden')) {
    closeEditModal();
  }
});

// ============================================================
//  Helpers
// ============================================================
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

function formatDateLong(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-ZA', {
    day: 'numeric', month: 'long', year: 'numeric'
  });
}

function formatRelativeTime(iso) {
  if (!iso) return '';
  const diffMs = Date.now() - new Date(iso).getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHr = Math.floor(diffMs / 3600000);
  const diffDay = Math.floor(diffMs / 86400000);
  if (diffMin < 1) return 'just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  if (diffDay === 1) return 'yesterday';
  if (diffDay < 7) return `${diffDay}d ago`;
  if (diffDay < 30) return `${Math.floor(diffDay / 7)}w ago`;
  return new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' });
}

// ============================================================
//  Init
// ============================================================
loadProfile();
loadPendingBadge();
loadActivity();