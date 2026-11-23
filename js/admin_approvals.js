// ============================================================
//  Admin Approvals — fetches from real backend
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
const pendingBadge = document.getElementById('pendingBadge');
const pendingCount = document.getElementById('pendingCount');
const pendingTabCount = document.getElementById('pendingTabCount');
const rejectedTabCount = document.getElementById('rejectedTabCount');

const pendingList = document.getElementById('pendingList');
const rejectedList = document.getElementById('rejectedList');
const emptyPending = document.getElementById('emptyPending');
const emptyRejected = document.getElementById('emptyRejected');

const approvalTabs = document.querySelectorAll('.approval-tab');
const filterTabs = document.querySelectorAll('.filter-tab');
const searchInput = document.getElementById('searchInput');

const bulkBar = document.getElementById('bulkBar');
const selectedCount = document.getElementById('selectedCount');
const clearSelectionBtn = document.getElementById('clearSelectionBtn');
const bulkApproveBtn = document.getElementById('bulkApproveBtn');

// ---------- State ----------
let currentTab = 'pending';
let currentFilter = 'all';
let searchTerm = '';
let selectedIds = new Set();
let allUsers = [];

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

// ---------- Logout ----------
if (logoutBtn) {
  logoutBtn.addEventListener('click', () => {
    if (!confirm('Log out?')) return;
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'login.html';
  });
}

// ============================================================
//  Load data from backend
// ============================================================
async function loadUsers() {
  try {
    const res = await fetch(`${API}/admin/users`, { headers: authHeaders() });
    if (!res.ok) throw new Error('Failed to load users');
    allUsers = await res.json();
    render();
  } catch (err) {
    console.error('Load users error:', err);
    pendingList.innerHTML = `<p class="empty-hint">Cannot reach server: ${err.message}</p>`;
  }
}

// ============================================================
//  Approve / Reject
// ============================================================
async function approveUser(id) {
  const user = allUsers.find(u => u.id === id);
  const name = user ? `${user.firstName} ${user.lastName}` : 'this user';

  const confirmed = await showConfirm({
    title: 'Approve Account?',
    message: `<strong>${escapeHtml(name)}</strong> will immediately gain access and be able to log in.`,
    okText: 'Approve',
  });

  if (!confirmed) return;

  try {
    const res = await fetch(`${API}/admin/approve/${id}`, {
    method: 'POST',
    headers: authHeaders()
    });
    if (!res.ok) throw new Error('Approve failed');
    await loadUsers();
  } catch (err) {
    alert('Error: ' + err.message);
  }
}

async function rejectUser(id) {
  const user = allUsers.find(u => u.id === id);
  const name = user ? `${user.firstName} ${user.lastName}` : 'this user';

  const reason = await showPrompt({
    title: 'Reject Account',
    message: `<strong>${escapeHtml(name)}</strong> will not be able to log in. Please provide a reason.`,
    placeholder: 'e.g. Invalid student number, not enrolled...',
    okText: 'Reject',
    defaultValue: 'Did not meet requirements',
  });

  if (reason === null) return; // cancelled
  if (!reason) {
    alert('Please provide a reason for rejection.');
    return;
  }

  try {
    const res = await fetch(`${API}/admin/reject/${id}`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ reason }),
    });
    if (!res.ok) throw new Error('Reject failed');
    await loadUsers();
  } catch (err) {
    alert('Error: ' + err.message);
  }
}

// ============================================================
//  Render
// ============================================================
function render() {
  const pending = allUsers.filter(u => u.status === 'PENDING');
  const rejected = allUsers.filter(u => u.status === 'REJECTED');

  if (pendingBadge) {
    pendingBadge.textContent = pending.length;
    pendingBadge.setAttribute('data-count', pending.length);
  }
  if (pendingCount) pendingCount.textContent = `${pending.length} pending`;
  if (pendingTabCount) pendingTabCount.textContent = pending.length;
  if (rejectedTabCount) rejectedTabCount.textContent = rejected.length;

  let list = currentTab === 'pending' ? pending : rejected;

  if (currentFilter === 'student') {
    list = list.filter(u => u.role === 'STUDENT');
  } else if (currentFilter === 'staff') {
    list = list.filter(u => u.role === 'STAFF');
  }

  if (searchTerm) {
    const q = searchTerm.toLowerCase();
    list = list.filter(u =>
      `${u.firstName} ${u.lastName}`.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.studentNumber || '').toLowerCase().includes(q) ||
      (u.staffNumber || '').toLowerCase().includes(q)
    );
  }

  if (currentTab === 'pending') {
    pendingList.classList.remove('hidden');
    rejectedList.classList.add('hidden');
    pendingList.innerHTML = '';

    if (list.length === 0) {
      emptyPending.classList.remove('hidden');
    } else {
      emptyPending.classList.add('hidden');
      list.forEach(u => pendingList.appendChild(createCard(u)));
    }
  } else {
    pendingList.classList.add('hidden');
    rejectedList.classList.remove('hidden');
    rejectedList.innerHTML = '';

    if (list.length === 0) {
      emptyRejected.classList.remove('hidden');
    } else {
      emptyRejected.classList.add('hidden');
      list.forEach(u => rejectedList.appendChild(createCard(u)));
    }
  }

  updateBulkBar();
}

function createCard(user) {
  const card = document.createElement('div');
  const isStudent = user.role === 'STUDENT';
  const isSelected = selectedIds.has(user.id);

  card.className = 'approval-card' +
    (user.status === 'REJECTED' ? ' rejected' : '') +
    (isSelected ? ' selected' : '');
  card.dataset.id = user.id;

  const initials = getInitials(`${user.firstName} ${user.lastName}`);
  const avatarClass = isStudent ? 'student' : 'staff';
  const roleLabel = isStudent ? 'Student' : 'Staff';
  const idNumber = isStudent ? user.studentNumber : user.staffNumber;
  const timeAgo = formatRelativeTime(user.createdAt);

  const meta = isStudent
    ? `${escapeHtml(user.email)} · ${escapeHtml(user.faculty || '')}`
    : `${escapeHtml(user.email)} · ${escapeHtml(user.faculty || '')}`;

  let actions = '';
  if (user.status === 'PENDING') {
    actions = `
      <button class="btn-approve" data-action="approve" data-id="${user.id}">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20 6 9 17 4 12"/>
        </svg>
        Approve
      </button>
      <button class="btn-reject-sm" data-action="reject" data-id="${user.id}">
        Reject
      </button>
    `;
  }

  card.innerHTML = `
    ${user.status === 'PENDING' ? `
      <div class="approval-checkbox" data-action="toggle">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20 6 9 17 4 12"/>
        </svg>
      </div>
    ` : ''}

    <div class="approval-avatar ${avatarClass}">${initials}</div>

    <div class="approval-info">
      <div class="approval-name">${escapeHtml(user.firstName)} ${escapeHtml(user.lastName)}</div>
      <div class="approval-role-line">
        <span class="approval-role-badge role-${isStudent ? 'student' : 'staff'}">${roleLabel}</span>
        ${idNumber ? `<span class="approval-number">${escapeHtml(idNumber)}</span>` : ''}
        ${user.status === 'REJECTED' ? '<span class="rejected-badge">Rejected</span>' : ''}
      </div>
      <div class="approval-meta">${meta}</div>
    </div>

    <div class="approval-time">${timeAgo}</div>
    <div class="approval-actions">${actions}</div>
  `;

  card.querySelectorAll('[data-action]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const action = el.dataset.action;
      if (action === 'toggle') toggleSelection(user.id);
      else if (action === 'approve') approveUser(user.id);
      else if (action === 'reject') rejectUser(user.id);
    });
  });

  return card;
}

// ============================================================
//  Selection (bulk)
// ============================================================
function toggleSelection(id) {
  if (selectedIds.has(id)) selectedIds.delete(id);
  else selectedIds.add(id);
  render();
}

function clearSelection() {
  selectedIds.clear();
  render();
}

function updateBulkBar() {
  if (selectedIds.size > 0 && currentTab === 'pending') {
    bulkBar.classList.remove('hidden');
    selectedCount.textContent = selectedIds.size;
  } else {
    bulkBar.classList.add('hidden');
  }
}

if (clearSelectionBtn) clearSelectionBtn.addEventListener('click', clearSelection);

if (bulkApproveBtn) {
  bulkApproveBtn.addEventListener('click', async () => {
    if (selectedIds.size === 0) return;

    const confirmed = await showConfirm({
      title: 'Approve Multiple Accounts?',
      message: `<strong>${selectedIds.size} account${selectedIds.size === 1 ? '' : 's'}</strong> will immediately gain access and be able to log in.`,
      okText: `Approve ${selectedIds.size}`,
    });

    if (!confirmed) return;

    const ids = Array.from(selectedIds);
    for (const id of ids) {
      try {
        await fetch(`${API}/admin/approve/${id}`, {
        method: 'POST',
        headers: authHeaders()
        });
      } catch (e) {}
    }
    selectedIds.clear();
    await loadUsers();
  });
}

// ============================================================
//  Tabs + filters + search
// ============================================================
approvalTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    approvalTabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    currentTab = tab.dataset.tab;
    selectedIds.clear();
    render();
  });
});

filterTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    filterTabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    currentFilter = tab.dataset.filter;
    render();
  });
});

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

function formatRelativeTime(iso) {
  if (!iso) return '';
  const diffMs = Date.now() - new Date(iso).getTime();
  const diffMin = Math.floor(diffMs / (1000 * 60));
  const diffHr = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDay = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMin < 1) return 'just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  if (diffDay === 1) return 'yesterday';
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' });
}

// ============================================================
//  Init
// ============================================================

// ============================================================
//  Styled confirm + prompt helpers
// ============================================================

function showConfirm({ title = 'Confirm', message = 'Are you sure?', okText = 'Confirm' }) {
  return new Promise((resolve) => {
    const modal = document.getElementById('confirmModal');
    const titleEl = document.getElementById('cmTitle');
    const messageEl = document.getElementById('cmMessage');
    const inputWrap = document.getElementById('cmInputWrap');
    const okBtn = document.getElementById('cmOkBtn');
    const cancelBtn = document.getElementById('cmCancelBtn');
    const closeBtn = document.getElementById('cmCloseX');

    titleEl.textContent = title;
    messageEl.innerHTML = message;
    okBtn.textContent = okText;
    inputWrap.classList.add('hidden'); // no input for confirm

    modal.classList.remove('hidden');

    function cleanup() {
      modal.classList.add('hidden');
      okBtn.removeEventListener('click', onOk);
      cancelBtn.removeEventListener('click', onCancel);
      closeBtn.removeEventListener('click', onCancel);
      modal.removeEventListener('click', onBackdrop);
      document.removeEventListener('keydown', onEsc);
    }

    function onOk() { cleanup(); resolve(true); }
    function onCancel() { cleanup(); resolve(false); }
    function onBackdrop(e) { if (e.target === modal) onCancel(); }
    function onEsc(e) { if (e.key === 'Escape') onCancel(); }

    okBtn.addEventListener('click', onOk);
    cancelBtn.addEventListener('click', onCancel);
    closeBtn.addEventListener('click', onCancel);
    modal.addEventListener('click', onBackdrop);
    document.addEventListener('keydown', onEsc);
  });
}

function showPrompt({ title = 'Enter value', message = '', placeholder = '', okText = 'Submit', defaultValue = '' }) {
  return new Promise((resolve) => {
    const modal = document.getElementById('confirmModal');
    const titleEl = document.getElementById('cmTitle');
    const messageEl = document.getElementById('cmMessage');
    const inputWrap = document.getElementById('cmInputWrap');
    const input = document.getElementById('cmInput');
    const okBtn = document.getElementById('cmOkBtn');
    const cancelBtn = document.getElementById('cmCancelBtn');
    const closeBtn = document.getElementById('cmCloseX');

    titleEl.textContent = title;
    messageEl.innerHTML = message;
    okBtn.textContent = okText;
    input.placeholder = placeholder;
    input.value = defaultValue || '';
    inputWrap.classList.remove('hidden'); // show input for prompt

    modal.classList.remove('hidden');

    // Focus the input so user can type immediately
    setTimeout(() => input.focus(), 100);

    function cleanup() {
      modal.classList.add('hidden');
      okBtn.removeEventListener('click', onOk);
      cancelBtn.removeEventListener('click', onCancel);
      closeBtn.removeEventListener('click', onCancel);
      modal.removeEventListener('click', onBackdrop);
      document.removeEventListener('keydown', onEsc);
    }

    function onOk() {
      const val = input.value.trim();
      cleanup();
      resolve(val);
    }
    function onCancel() { cleanup(); resolve(null); }
    function onBackdrop(e) { if (e.target === modal) onCancel(); }
    function onEsc(e) { if (e.key === 'Escape') onCancel(); }

    okBtn.addEventListener('click', onOk);
    cancelBtn.addEventListener('click', onCancel);
    closeBtn.addEventListener('click', onCancel);
    modal.addEventListener('click', onBackdrop);
    document.addEventListener('keydown', onEsc);
  });
}
loadUsers();