// ============================================================
//  Admin Users — full user list with suspend/delete/role change
// ============================================================

// ---------- Element refs ----------
const sidebar = document.getElementById('sidebar');
const main = document.getElementById('main');
const toggleBtn = document.getElementById('sidebarToggle');
const pendingBadge = document.getElementById('pendingBadge');
const totalCount = document.getElementById('totalCount');
const usersTableBody = document.getElementById('usersTableBody');
const emptyState = document.getElementById('emptyState');
const searchInput = document.getElementById('searchInput');
const statusFilter = document.getElementById('statusFilter');
const roleFilter = document.getElementById('roleFilter');

const statApproved = document.getElementById('statApproved');
const statPending = document.getElementById('statPending');
const statSuspended = document.getElementById('statSuspended');
const statRejected = document.getElementById('statRejected');

const detailModal = document.getElementById('detailModal');
const closeDetail = document.getElementById('closeDetail');
const detailBody = document.getElementById('detailBody');
const detailActions = document.getElementById('detailActions');

const roleModal = document.getElementById('roleModal');
const closeRole = document.getElementById('closeRole');
const cancelRole = document.getElementById('cancelRole');
const confirmRoleBtn = document.getElementById('confirmRoleBtn');
const roleIntro = document.getElementById('roleIntro');
const newRole = document.getElementById('newRole');

// ---------- State ----------
let users = loadUsers();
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
//  Load / save
// ============================================================
function loadUsers() {
  try {
    const raw = localStorage.getItem('campusUsers');
    if (raw) return JSON.parse(raw);
  } catch {}
  return [];
}

function saveUsers() {
  localStorage.setItem('campusUsers', JSON.stringify(users));
}

function logActivity(actionType, description) {
  try {
    const log = JSON.parse(localStorage.getItem('campusAuditLog') || '[]');
    log.push({
      id: 'a' + Date.now(),
      adminName: 'Super Admin',
      actionType,
      description,
      timestamp: new Date().toISOString(),
    });
    localStorage.setItem('campusAuditLog', JSON.stringify(log));
  } catch {}
}

// ============================================================
//  Render
// ============================================================
function render() {
  // Stats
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

  // Filter
  let filtered = users;

  if (statusValue !== 'all') {
    filtered = filtered.filter(u => u.status === statusValue);
  }

  if (roleValue !== 'all') {
    if (roleValue === 'ADMIN') {
      filtered = filtered.filter(u => u.role === 'ADMIN' || u.role === 'SUPER_ADMIN' || u.role === 'FACULTY_ADMIN');
    } else if (roleValue === 'STAFF') {
      filtered = filtered.filter(u => u.role === 'STAFF' || u.role === 'LECTURER');
    } else {
      filtered = filtered.filter(u => u.role === roleValue);
    }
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

  // Sort newest first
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

// ============================================================
//  Create row
// ============================================================
function createUserRow(user) {
  const tr = document.createElement('tr');
  tr.dataset.id = user.id;

  const isStudent = user.role === 'STUDENT';
  const isAdmin = user.role === 'ADMIN' || user.role === 'SUPER_ADMIN' || user.role === 'FACULTY_ADMIN';
  const avatarClass = isStudent ? 'student' : (isAdmin ? 'admin' : 'staff');
  const initials = getInitials(`${user.firstName} ${user.lastName}`);
  const number = isStudent ? (user.studentNumber || '—') : (user.staffNumber || '—');
  const joined = formatDate(user.createdAt);

  const roleLabel = {
    STUDENT: 'Student',
    LECTURER: 'Lecturer',
    STAFF: 'Staff',
    ADMIN: 'Admin',
    SUPER_ADMIN: 'Admin',
    FACULTY_ADMIN: 'Admin',
  }[user.role] || user.role;

  const roleClass = isStudent ? 'role-student' : (isAdmin ? 'role-admin' : (user.role === 'LECTURER' ? 'role-lecturer' : 'role-staff'));

  const statusLabel = {
    APPROVED: 'Approved',
    PENDING: 'Pending',
    REJECTED: 'Rejected',
    SUSPENDED: 'Suspended',
  }[user.status] || user.status;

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
    <td>
      <span class="role-badge ${roleClass}">${roleLabel}</span>
    </td>
    <td class="number-cell">${escapeHtml(number)}</td>
    <td>
      <span class="status-badge status-${user.status.toLowerCase()}">${statusLabel}</span>
    </td>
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
  const isAdmin = user.role === 'ADMIN' || user.role === 'SUPER_ADMIN' || user.role === 'FACULTY_ADMIN';
  const avatarClass = isStudent ? 'student' : (isAdmin ? 'admin' : 'staff');
  const initials = getInitials(`${user.firstName} ${user.lastName}`);

  const roleLabel = {
    STUDENT: 'Student',
    LECTURER: 'Lecturer',
    STAFF: 'Staff',
    ADMIN: 'Admin',
    SUPER_ADMIN: 'Super Admin',
    FACULTY_ADMIN: 'Faculty Admin',
  }[user.role] || user.role;

  const roleClass = isStudent ? 'role-student' : (isAdmin ? 'role-admin' : (user.role === 'LECTURER' ? 'role-lecturer' : 'role-staff'));

  const statusLabel = {
    APPROVED: 'Approved',
    PENDING: 'Pending',
    REJECTED: 'Rejected',
    SUSPENDED: 'Suspended',
  }[user.status] || user.status;

  let rows = `
    <div class="detail-row">
      <span class="detail-row-label">Email</span>
      <span class="detail-row-value">${escapeHtml(user.email)}</span>
    </div>
    <div class="detail-row">
      <span class="detail-row-label">Faculty</span>
      <span class="detail-row-value">${escapeHtml(user.faculty || '—')}</span>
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
      <div class="detail-row">
        <span class="detail-row-label">Course</span>
        <span class="detail-row-value">${escapeHtml(user.course || '—')}</span>
      </div>
      <div class="detail-row">
        <span class="detail-row-label">Year</span>
        <span class="detail-row-value">${user.yearOfStudy || '—'}</span>
      </div>
      <div class="detail-row">
        <span class="detail-row-label">Campus</span>
        <span class="detail-row-value">${escapeHtml(user.campus || '—')}</span>
      </div>
    `;
  } else {
    rows += `
      <div class="detail-row">
        <span class="detail-row-label">Staff Number</span>
        <span class="detail-row-value">${escapeHtml(user.staffNumber || '—')}</span>
      </div>
      <div class="detail-row">
        <span class="detail-row-label">Department</span>
        <span class="detail-row-value">${escapeHtml(user.department || '—')}</span>
      </div>
    `;
  }

  if (user.status === 'SUSPENDED' && user.suspensionReason) {
    rows += `
      <div class="detail-row">
        <span class="detail-row-label">Suspension Reason</span>
        <span class="detail-row-value" style="color:#dc2626;">${escapeHtml(user.suspensionReason)}</span>
      </div>
    `;
  }

  detailBody.innerHTML = `
    <div class="detail-header">
      <div class="detail-avatar ${avatarClass}">${initials}</div>
      <div>
        <div class="detail-name">${escapeHtml(user.firstName)} ${escapeHtml(user.lastName)}</div>
        <div class="detail-role-line">
          <span class="role-badge ${roleClass}">${roleLabel}</span>
          <span class="status-badge status-${user.status.toLowerCase()}">${statusLabel}</span>
        </div>
      </div>
    </div>
    <div class="detail-info-grid">${rows}</div>
  `;

  // Actions based on status
  const actions = [];

  if (user.status === 'APPROVED') {
    actions.push(`<button class="btn-warning" data-action="suspend">Suspend</button>`);
  }

  if (user.status === 'SUSPENDED') {
    actions.push(`<button class="btn-success" data-action="unsuspend">Unsuspend</button>`);
  }

  if (!isAdmin) {
    actions.push(`<button class="btn-primary-red" data-action="changeRole">Change Role</button>`);
  }

  actions.push(`<button class="btn-danger" data-action="delete">Delete</button>`);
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

closeDetail.addEventListener('click', closeDetailModal);
detailModal.addEventListener('click', (e) => {
  if (e.target === detailModal) closeDetailModal();
});

// ============================================================
//  Suspend / Unsuspend
// ============================================================
function suspendUser(id) {
  const user = users.find(u => u.id === id);
  if (!user) return;

  const reason = prompt(
    `Suspend ${user.firstName} ${user.lastName}?\n\nThe user will be logged out immediately and won't be able to log back in until unsuspended.\n\nReason (optional):`
  );

  if (reason === null) return; // cancelled

  user.status = 'SUSPENDED';
  user.suspendedAt = new Date().toISOString();
  user.suspensionReason = reason || 'Suspended by admin';

  saveUsers();
  logActivity('edit', `suspended the account for ${user.firstName} ${user.lastName}`);
  closeDetailModal();
  render();
}

function unsuspendUser(id) {
  const user = users.find(u => u.id === id);
  if (!user) return;

  if (!confirm(`Reactivate ${user.firstName} ${user.lastName}?`)) return;

  user.status = 'APPROVED';
  delete user.suspendedAt;
  delete user.suspensionReason;

  saveUsers();
  logActivity('approve', `reactivated the account for ${user.firstName} ${user.lastName}`);
  closeDetailModal();
  render();
}

// ============================================================
//  Delete
// ============================================================
function deleteUser(id) {
  const user = users.find(u => u.id === id);
  if (!user) return;

  if (!confirm(`DELETE ${user.firstName} ${user.lastName} permanently?\n\nThis cannot be undone. All their data will be lost.`)) return;

  users = users.filter(u => u.id !== id);
  saveUsers();
  logActivity('delete', `deleted the account for ${user.firstName} ${user.lastName}`);
  closeDetailModal();
  render();
}

// ============================================================
//  Role change modal
// ============================================================
function openRoleModal(id) {
  const user = users.find(u => u.id === id);
  if (!user) return;

  roleTargetId = id;
  roleIntro.innerHTML = `Changing role for <strong>${escapeHtml(user.firstName)} ${escapeHtml(user.lastName)}</strong> (currently: ${escapeHtml(user.role)})`;
  newRole.value = user.role === 'SUPER_ADMIN' || user.role === 'FACULTY_ADMIN' ? 'ADMIN' : user.role;

  closeDetailModal();
  roleModal.classList.remove('hidden');
}

function closeRoleModal() {
  roleModal.classList.add('hidden');
  roleTargetId = null;
}

closeRole.addEventListener('click', closeRoleModal);
cancelRole.addEventListener('click', closeRoleModal);
roleModal.addEventListener('click', (e) => {
  if (e.target === roleModal) closeRoleModal();
});

confirmRoleBtn.addEventListener('click', () => {
  if (!roleTargetId) return;

  const user = users.find(u => u.id === roleTargetId);
  if (!user) return;

  const oldRole = user.role;
  user.role = newRole.value;

  saveUsers();
  logActivity('edit', `changed the role for ${user.firstName} ${user.lastName} from ${oldRole} to ${user.role}`);
  closeRoleModal();
  render();
});

// ============================================================
//  Search + filters
// ============================================================
let searchTimeout;
searchInput.addEventListener('input', () => {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    searchTerm = searchInput.value.trim();
    render();
  }, 200);
});

statusFilter.addEventListener('change', () => {
  statusValue = statusFilter.value;
  render();
});

roleFilter.addEventListener('change', () => {
  roleValue = roleFilter.value;
  render();
});

// ============================================================
//  Escape key
// ============================================================
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!detailModal.classList.contains('hidden')) closeDetailModal();
  if (!roleModal.classList.contains('hidden')) closeRoleModal();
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

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatDateLong(iso) {
  return new Date(iso).toLocaleDateString('en-ZA', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });
}

// ============================================================
//  Init
// ============================================================
render();