// ============================================================
//  Admin Users — fetches from real backend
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
const pendingBadge = $('pendingBadge');
const totalCount = $('totalCount');
const usersTableBody = $('usersTableBody');
const emptyState = $('emptyState');
const searchInput = $('searchInput');
const statusFilter = $('statusFilter');
const roleFilter = $('roleFilter');

const statApproved = $('statApproved');
const statPending = $('statPending');
const statSuspended = $('statSuspended');
const statRejected = $('statRejected');

const detailModal = $('detailModal');
const closeDetail = $('closeDetail');
const detailBody = $('detailBody');
const detailActions = $('detailActions');

const roleModal = $('roleModal');
const closeRole = $('closeRole');
const cancelRole = $('cancelRole');
const confirmRoleBtn = $('confirmRoleBtn');
const roleIntro = $('roleIntro');
const newRole = $('newRole');

// ---------- State ----------
let users = [];
let searchTerm = '';
let statusValue = 'all';
let roleValue = 'all';
let detailTargetId = null;
let roleTargetId = null;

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

// ============================================================
//  Load users from backend
// ============================================================
async function loadUsers() {
  try {
    const res = await fetch(`${API}/admin/users`, { headers: authHeaders() });

    if (res.status === 401 || res.status === 403) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = 'login.html';
      return;
    }

    if (!res.ok) throw new Error('Failed to load users');
    users = await res.json();
    render();
  } catch (err) {
    console.error('Load users error:', err);
    usersTableBody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:20px;color:#dc2626;">Cannot reach server: ${err.message}</td></tr>`;
  }
}

// ============================================================
//  Render
// ============================================================
function render() {
  const pending = users.filter(u => u.status === 'PENDING').length;
  const approved = users.filter(u => u.status === 'APPROVED').length;
  const suspended = users.filter(u => u.status === 'SUSPENDED').length;
  const rejected = users.filter(u => u.status === 'REJECTED').length;

  statApproved.textContent = approved;
  statPending.textContent = pending;
  statSuspended.textContent = suspended;
  statRejected.textContent = rejected;

  pendingBadge.textContent = pending;
  pendingBadge.setAttribute('data-count', pending);

  let filtered = users;

  if (statusValue !== 'all') {
    filtered = filtered.filter(u => u.status === statusValue);
  }

  if (roleValue !== 'all') {
    filtered = filtered.filter(u => u.role === roleValue);
  }

  if (searchTerm) {
    const q = searchTerm.toLowerCase();
    filtered = filtered.filter(u =>
      `${u.firstName} ${u.lastName}`.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.studentNumber || '').toLowerCase().includes(q) ||
      (u.staffNumber || '').toLowerCase().includes(q)
    );
  }

  filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  totalCount.textContent = `${filtered.length} user${filtered.length === 1 ? '' : 's'}`;

  usersTableBody.innerHTML = '';

  if (filtered.length === 0) {
    emptyState.classList.remove('hidden');
    return;
  }

  emptyState.classList.add('hidden');

  filtered.forEach(user => {
    usersTableBody.appendChild(createUserRow(user));
  });
}

function createUserRow(user) {
  const tr = document.createElement('tr');
  tr.dataset.id = user.id;

  const isStudent = user.role === 'STUDENT';
  const isAdmin = user.role === 'ADMIN';
  const avatarClass = isStudent ? 'student' : (isAdmin ? 'admin' : 'staff');
  const initials = getInitials(`${user.firstName} ${user.lastName}`);
  const number = isStudent ? (user.studentNumber || '—') : (user.staffNumber || '—');
  const joined = formatDate(user.createdAt);

  const roleLabel = user.role === 'STUDENT' ? 'Student'
    : user.role === 'STAFF' ? 'Staff'
    : user.role === 'ADMIN' ? 'Admin'
    : user.role;

  const roleClass = isStudent ? 'role-student' : (isAdmin ? 'role-admin' : 'role-staff');

  const statusLabel = user.status.charAt(0) + user.status.slice(1).toLowerCase();

  tr.innerHTML = `
    <td>
      <div class="user-cell" data-action="view">
        <div class="user-cell-avatar ${avatarClass}">${initials}</div>
        <div class="user-cell-info">
          <div class="user-cell-name">${escapeHtml(user.firstName)} ${escapeHtml(user.lastName)}</div>
          <div class="user-cell-email">${escapeHtml(user.email)}</div>
        </div>
      </div>
    </td>
    <td><span class="role-badge ${roleClass}">${roleLabel}</span></td>
    <td class="number-cell">${escapeHtml(number)}</td>
    <td><span class="status-badge status-${user.status.toLowerCase()}">${statusLabel}</span></td>
    <td>${joined}</td>
    <td class="actions-cell">
      <button class="row-actions-btn" data-action="menu" title="Actions">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="1"/>
          <circle cx="12" cy="5" r="1"/>
          <circle cx="12" cy="19" r="1"/>
        </svg>
      </button>
    </td>
  `;

  tr.querySelector('[data-action="view"]').addEventListener('click', () => openDetail(user.id));
  tr.querySelector('[data-action="menu"]').addEventListener('click', () => openDetail(user.id));

  return tr;
}

// ============================================================
//  Detail modal
// ============================================================
function openDetail(id) {
  const user = users.find(u => u.id === id);
  if (!user) return;

  detailTargetId = id;

  const isStudent = user.role === 'STUDENT';
  const isAdmin = user.role === 'ADMIN';
  const avatarClass = isStudent ? 'student' : (isAdmin ? 'admin' : 'staff');
  const initials = getInitials(`${user.firstName} ${user.lastName}`);

  const roleLabel = user.role === 'STUDENT' ? 'Student'
    : user.role === 'STAFF' ? 'Staff'
    : user.role === 'ADMIN' ? 'Admin'
    : user.role;

  const statusLabel = user.status.charAt(0) + user.status.slice(1).toLowerCase();

  let rows = `
    <div class="detail-row">
      <span class="detail-row-label">Email</span>
      <span class="detail-row-value">${escapeHtml(user.email)}</span>
    </div>
    <div class="detail-row">
      <span class="detail-row-label">Joined</span>
      <span class="detail-row-value">${formatDateLong(user.createdAt)}</span>
    </div>
  `;

  if (isStudent) {
    rows += `
      <div class="detail-row">
        <span class="detail-row-label">Student Number</span>
        <span class="detail-row-value">${escapeHtml(user.studentNumber || '—')}</span>
      </div>
    `;
  } else {
    rows += `
      <div class="detail-row">
        <span class="detail-row-label">Staff Number</span>
        <span class="detail-row-value">${escapeHtml(user.staffNumber || '—')}</span>
      </div>
    `;
  }

  detailBody.innerHTML = `
    <div class="detail-header">
      <div class="detail-avatar ${avatarClass}">${initials}</div>
      <div>
        <div class="detail-name">${escapeHtml(user.firstName)} ${escapeHtml(user.lastName)}</div>
        <div class="detail-role-line">
          <span class="role-badge ${isStudent ? 'role-student' : (isAdmin ? 'role-admin' : 'role-staff')}">${roleLabel}</span>
          <span class="status-badge status-${user.status.toLowerCase()}">${statusLabel}</span>
        </div>
      </div>
    </div>
    <div class="detail-info-grid">${rows}</div>
  `;

  // Actions
  const actions = [];

  if (user.status === 'APPROVED' && !isAdmin) {
    actions.push(`<button class="btn-warning" data-action="suspend">Suspend</button>`);
  }

  if (user.status === 'SUSPENDED') {
    actions.push(`<button class="btn-success" data-action="unsuspend">Reactivate</button>`);
  }

  if (!isAdmin) {
    actions.push(`<button class="btn-primary-red" data-action="changeRole">Change Role</button>`);
    actions.push(`<button class="btn-danger" data-action="delete">Delete</button>`);
  }

  actions.push(`<button class="btn-ghost-dark" data-action="close">Close</button>`);

  detailActions.innerHTML = actions.join('');

  detailActions.querySelectorAll('[data-action]').forEach(btn => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.action;
      if (action === 'close') closeDetailModal();
      else if (action === 'suspend') suspendUser(user.id);
      else if (action === 'unsuspend') unsuspendUser(user.id);
      else if (action === 'changeRole') openRoleModal(user.id);
      else if (action === 'delete') deleteUser(user.id);
    });
  });

  detailModal.classList.remove('hidden');
}

function closeDetailModal() {
  detailModal.classList.add('hidden');
  detailTargetId = null;
}

if (closeDetail) closeDetail.addEventListener('click', closeDetailModal);
if (detailModal) detailModal.addEventListener('click', (e) => {
  if (e.target === detailModal) closeDetailModal();
});

// ============================================================
//  Suspend / Unsuspend
// ============================================================
async function suspendUser(id) {
  const user = users.find(u => u.id === id);
  if (!user) return;

  const reason = prompt(
    `Suspend ${user.firstName} ${user.lastName}?\n\nThey'll be logged out and can't log back in until reactivated.\n\nReason (optional):`,
    'Suspended by admin'
  );
  if (reason === null) return;

  try {
    const res = await fetch(`${API}/admin/suspend/${id}`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ reason }),
    });
    if (!res.ok) throw new Error('Suspend failed');
    closeDetailModal();
    await loadUsers();
  } catch (err) {
    alert('Error: ' + err.message);
  }
}

async function unsuspendUser(id) {
  const user = users.find(u => u.id === id);
  if (!user) return;

  if (!confirm(`Reactivate ${user.firstName} ${user.lastName}?`)) return;

  try {
    const res = await fetch(`${API}/admin/unsuspend/${id}`, {
      method: 'POST',
      headers: authHeaders()
    });
    if (!res.ok) throw new Error('Unsuspend failed');
    closeDetailModal();
    await loadUsers();
  } catch (err) {
    alert('Error: ' + err.message);
  }
}

// ============================================================
//  Delete
// ============================================================
async function deleteUser(id) {
  const user = users.find(u => u.id === id);
  if (!user) return;

  if (!confirm(`DELETE ${user.firstName} ${user.lastName} permanently? This cannot be undone.`)) return;

  try {
    const res = await fetch(`${API}/admin/users/${id}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    if (!res.ok) throw new Error('Delete failed');
    closeDetailModal();
    await loadUsers();
  } catch (err) {
    alert('Error: ' + err.message);
  }
}

// ============================================================
//  Role change
// ============================================================
function openRoleModal(id) {
  const user = users.find(u => u.id === id);
  if (!user) return;

  roleTargetId = id;
  roleIntro.innerHTML = `Changing role for <strong>${escapeHtml(user.firstName)} ${escapeHtml(user.lastName)}</strong> (currently: ${user.role})`;
  newRole.value = user.role;

  closeDetailModal();
  roleModal.classList.remove('hidden');
}

function closeRoleModal() {
  roleModal.classList.add('hidden');
  roleTargetId = null;
}

if (closeRole) closeRole.addEventListener('click', closeRoleModal);
if (cancelRole) cancelRole.addEventListener('click', closeRoleModal);
if (roleModal) roleModal.addEventListener('click', (e) => {
  if (e.target === roleModal) closeRoleModal();
});

if (confirmRoleBtn) {
  confirmRoleBtn.addEventListener('click', async () => {
    if (!roleTargetId) return;

    try {
      const res = await fetch(`${API}/admin/change-role/${roleTargetId}`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ role: newRole.value }),
      });
      if (!res.ok) throw new Error('Change role failed');
      closeRoleModal();
      await loadUsers();
    } catch (err) {
      alert('Error: ' + err.message);
    }
  });
}

// ============================================================
//  Filters + search
// ============================================================
if (statusFilter) {
  statusFilter.addEventListener('change', () => {
    statusValue = statusFilter.value;
    render();
  });
}

if (roleFilter) {
  roleFilter.addEventListener('change', () => {
    roleValue = roleFilter.value;
    render();
  });
}

if (searchInput) {
  let timeout;
  searchInput.addEventListener('input', () => {
    clearTimeout(timeout);
    timeout = setTimeout(() => {
      searchTerm = searchInput.value.trim();
      render();
    }, 200);
  });
}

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
  return name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
}

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatDateLong(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-ZA', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });
}

// ============================================================
//  Init
// ============================================================
loadUsers();