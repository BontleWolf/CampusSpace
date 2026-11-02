// ============================================================
//  Admin Approvals — approve/reject pending signups
// ============================================================

// ---------- Element refs ----------
const sidebar = document.getElementById('sidebar');
const main = document.getElementById('main');
const toggleBtn = document.getElementById('sidebarToggle');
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

const rejectModal = document.getElementById('rejectModal');
const closeReject = document.getElementById('closeReject');
const cancelReject = document.getElementById('cancelReject');
const confirmRejectBtn = document.getElementById('confirmRejectBtn');
const rejectIntro = document.getElementById('rejectIntro');
const rejectReason = document.getElementById('rejectReason');
const rejectNotes = document.getElementById('rejectNotes');
const rejectError = document.getElementById('rejectError');

const detailModal = document.getElementById('detailModal');
const closeDetail = document.getElementById('closeDetail');
const detailTitle = document.getElementById('detailTitle');
const detailBody = document.getElementById('detailBody');
const detailActions = document.getElementById('detailActions');

// ---------- State ----------
let currentTab = 'pending';
let currentFilter = 'all';
let searchTerm = '';
let selectedIds = new Set();
let users = loadUsers();
let rejectTargetId = null;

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
//  Load / save users
// ============================================================
function loadUsers() {
  try {
    const raw = localStorage.getItem('campusUsers');
    if (raw) return JSON.parse(raw);
  } catch {}

  const mock = getMockPendingUsers();
  localStorage.setItem('campusUsers', JSON.stringify(mock));
  return mock;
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

function getMockPendingUsers() {
  const now = Date.now();
  const hoursAgo = (h) => new Date(now - h * 60 * 60 * 1000).toISOString();
  const daysAgo = (d) => new Date(now - d * 24 * 60 * 60 * 1000).toISOString();

  return [
    { id: 'u1', firstName: 'Thabo', lastName: 'Mokoena', email: 'thabo.m@tut4life.ac.za', role: 'STUDENT', status: 'PENDING', studentNumber: '221234567', course: 'Diploma in IT', yearOfStudy: '3', faculty: 'Faculty of ICT', campus: 'Pretoria', createdAt: hoursAgo(2) },
    { id: 'u2', firstName: 'Lerato', lastName: 'Dlamini', email: 'lerato.d@tut4life.ac.za', role: 'STUDENT', status: 'PENDING', studentNumber: '221234568', course: 'Diploma in IT', yearOfStudy: '3', faculty: 'Faculty of ICT', campus: 'Pretoria', createdAt: hoursAgo(6) },
    { id: 'u3', firstName: 'Sipho', lastName: 'Nkosi', email: 'sipho.n@tut4life.ac.za', role: 'STUDENT', status: 'PENDING', studentNumber: '221234569', course: 'BSc Computer Science', yearOfStudy: '2', faculty: 'Faculty of ICT', campus: 'Pretoria', createdAt: hoursAgo(12) },
    { id: 'u4', firstName: 'Dr. Naledi', lastName: 'Dlamini', email: 'naledi.dlamini@tut.ac.za', role: 'LECTURER', status: 'PENDING', staffNumber: 'STF556677', department: 'Mathematics', faculty: 'Faculty of Science', createdAt: daysAgo(1) },
    { id: 'u5', firstName: 'Karabo', lastName: 'Ndlovu', email: 'karabo.n@tut4life.ac.za', role: 'STUDENT', status: 'PENDING', studentNumber: '221234571', course: 'Diploma in IT', yearOfStudy: '2', faculty: 'Faculty of ICT', campus: 'Soshanguve North', createdAt: daysAgo(1) },
    { id: 'u6', firstName: 'Mr. Sipho', lastName: 'Sithole', email: 'sipho.sithole@tut.ac.za', role: 'STAFF', status: 'PENDING', staffNumber: 'STF998877', department: 'ICT Faculty Office', faculty: 'Faculty of ICT', createdAt: daysAgo(2) },
    { id: 'u7', firstName: 'Naledi', lastName: 'Mthembu', email: 'naledi.m@tut4life.ac.za', role: 'STUDENT', status: 'REJECTED', studentNumber: '221234570', course: 'Diploma in IT', yearOfStudy: '1', faculty: 'Faculty of ICT', campus: 'Pretoria', createdAt: daysAgo(3), rejectedAt: daysAgo(2), rejectionReason: 'Invalid student number', rejectionNotes: 'Student number 221234570 does not appear in the enrollment records.' },
    { id: 'u8', firstName: 'Zinhle', lastName: 'Khumalo', email: 'zinhle.k@tut4life.ac.za', role: 'STUDENT', status: 'APPROVED', studentNumber: '221234572', course: 'Diploma in IT', yearOfStudy: '3', faculty: 'Faculty of ICT', campus: 'Pretoria', createdAt: daysAgo(10), approvedAt: daysAgo(9) },
  ];
}

// ============================================================
//  Custom confirm helper (replaces browser confirm())
// ============================================================
function showConfirm({ title, message, confirmText = 'Confirm', confirmClass = '' }) {
  return new Promise((resolve) => {
    const modal = document.getElementById('confirmModal');
    const titleEl = document.getElementById('confirmTitle');
    const messageEl = document.getElementById('confirmMessage');
    const confirmBtn = document.getElementById('confirmBtn');
    const cancelBtn = document.getElementById('cancelConfirm');
    const closeBtn = document.getElementById('closeConfirm');

    titleEl.textContent = title;
    messageEl.innerHTML = message;
    confirmBtn.textContent = confirmText;
    confirmBtn.className = confirmClass || 'btn-primary-red';

    modal.classList.remove('hidden');

    function cleanup() {
      modal.classList.add('hidden');
      confirmBtn.removeEventListener('click', onConfirm);
      cancelBtn.removeEventListener('click', onCancel);
      closeBtn.removeEventListener('click', onCancel);
      modal.removeEventListener('click', onBackdrop);
      document.removeEventListener('keydown', onKey);
    }

    function onConfirm() { cleanup(); resolve(true); }
    function onCancel() { cleanup(); resolve(false); }
    function onBackdrop(e) { if (e.target === modal) { cleanup(); resolve(false); } }
    function onKey(e) { if (e.key === 'Escape') { cleanup(); resolve(false); } }

    confirmBtn.addEventListener('click', onConfirm);
    cancelBtn.addEventListener('click', onCancel);
    closeBtn.addEventListener('click', onCancel);
    modal.addEventListener('click', onBackdrop);
    document.addEventListener('keydown', onKey);
  });
}

// ============================================================
//  Render
// ============================================================
function render() {
  const pendingUsers = users.filter(u => u.status === 'PENDING');
  const rejectedUsers = users.filter(u => u.status === 'REJECTED');

  pendingCount.textContent = `${pendingUsers.length} pending`;
  pendingTabCount.textContent = pendingUsers.length;
  rejectedTabCount.textContent = rejectedUsers.length;
  pendingBadge.textContent = pendingUsers.length;
  pendingBadge.setAttribute('data-count', pendingUsers.length);

  let list = currentTab === 'pending' ? pendingUsers : rejectedUsers;

  if (currentFilter !== 'all') {
    list = list.filter(u => {
      if (currentFilter === 'student') return u.role === 'STUDENT';
      if (currentFilter === 'staff') return u.role !== 'STUDENT';
      return true;
    });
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

  list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  if (currentTab === 'pending') {
    pendingList.classList.remove('hidden');
    rejectedList.classList.add('hidden');
    pendingList.innerHTML = '';

    if (list.length === 0) {
      emptyPending.classList.remove('hidden');
    } else {
      emptyPending.classList.add('hidden');
      list.forEach(u => pendingList.appendChild(createApprovalCard(u)));
    }
  } else {
    pendingList.classList.add('hidden');
    rejectedList.classList.remove('hidden');
    rejectedList.innerHTML = '';

    if (list.length === 0) {
      emptyRejected.classList.remove('hidden');
    } else {
      emptyRejected.classList.add('hidden');
      list.forEach(u => rejectedList.appendChild(createApprovalCard(u)));
    }
  }

  updateBulkBar();
}

// ============================================================
//  Create approval card
// ============================================================
function createApprovalCard(user) {
  const card = document.createElement('div');
  const isStudent = user.role === 'STUDENT';
  const isSelected = selectedIds.has(user.id);

  card.className = 'approval-card' +
    (user.status === 'REJECTED' ? ' rejected' : '') +
    (isSelected ? ' selected' : '');
  card.dataset.id = user.id;

  const initials = getInitials(`${user.firstName} ${user.lastName}`);
  const avatarClass = isStudent ? 'student' : 'staff';
  const roleLabel = isStudent ? 'Student' : (user.role === 'LECTURER' ? 'Lecturer' : 'Staff');
  const idNumber = isStudent ? user.studentNumber : user.staffNumber;
  const timeAgo = formatRelativeTime(user.createdAt);

  const meta = isStudent
    ? `${escapeHtml(user.course || '')} · ${escapeHtml(user.faculty || '')} · ${escapeHtml(user.campus || '')}`
    : `${escapeHtml(user.department || '')} · ${escapeHtml(user.faculty || '')}`;

  let actionsHtml = '';
  if (user.status === 'PENDING') {
    actionsHtml = `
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

    <div class="approval-info" data-action="view">
      <div class="approval-name">${escapeHtml(user.firstName)} ${escapeHtml(user.lastName)}</div>
      <div class="approval-role-line">
        <span class="approval-role-badge role-${isStudent ? 'student' : 'staff'}">${roleLabel}</span>
        ${idNumber ? `<span class="approval-number">${escapeHtml(idNumber)}</span>` : ''}
        ${user.status === 'REJECTED' ? '<span class="rejected-badge">Rejected</span>' : ''}
      </div>
      <div class="approval-meta">${meta}</div>
      ${user.status === 'REJECTED' && user.rejectionReason ? `
        <div class="rejection-reason">
          Reason: ${escapeHtml(user.rejectionReason)}
        </div>
      ` : ''}
    </div>

    <div class="approval-time">${timeAgo}</div>

    <div class="approval-actions">${actionsHtml}</div>
  `;

  card.querySelectorAll('[data-action]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const action = el.dataset.action;
      if (action === 'toggle') toggleSelection(user.id);
      else if (action === 'view') openDetail(user.id);
      else if (action === 'approve') approveUser(user.id);
      else if (action === 'reject') openRejectModal(user.id);
    });
  });

  return card;
}

// ============================================================
//  Selection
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

clearSelectionBtn.addEventListener('click', clearSelection);

// ============================================================
//  Approve (single + bulk) — with styled confirm
// ============================================================
async function approveUser(id) {
  const user = users.find(u => u.id === id);
  if (!user) return;

  const confirmed = await showConfirm({
    title: 'Approve Account?',
    message: `<strong>${escapeHtml(user.firstName)} ${escapeHtml(user.lastName)}</strong> will immediately gain access to Campus Space and be able to log in.`,
    confirmText: 'Approve',
    confirmClass: 'btn-approve-confirm',
  });

  if (!confirmed) return;

  user.status = 'APPROVED';
  user.approvedAt = new Date().toISOString();

  saveUsers();
  logActivity('approve', `approved the account for ${user.firstName} ${user.lastName}`);
  render();
}

bulkApproveBtn.addEventListener('click', async () => {
  if (selectedIds.size === 0) return;

  const count = selectedIds.size;

  const confirmed = await showConfirm({
    title: 'Approve Selected Accounts?',
    message: `<strong>${count} account${count === 1 ? '' : 's'}</strong> will immediately gain access to Campus Space and be able to log in.`,
    confirmText: `Approve ${count}`,
    confirmClass: 'btn-approve-confirm',
  });

  if (!confirmed) return;

  const now = new Date().toISOString();
  selectedIds.forEach(id => {
    const user = users.find(u => u.id === id);
    if (user) {
      user.status = 'APPROVED';
      user.approvedAt = now;
    }
  });

    logActivity('approve', `bulk approved ${count} accounts`);
  selectedIds.clear();
  saveUsers();
  render();
});

// ============================================================
//  Reject modal
// ============================================================
function openRejectModal(id) {
  const user = users.find(u => u.id === id);
  if (!user) return;

  rejectTargetId = id;
  rejectIntro.innerHTML = `Rejecting <strong>${escapeHtml(user.firstName)} ${escapeHtml(user.lastName)}</strong>`;
  rejectReason.value = '';
  rejectNotes.value = '';
  rejectError.classList.add('hidden');
  rejectModal.classList.remove('hidden');
}

function closeRejectModal() {
  rejectModal.classList.add('hidden');
  rejectTargetId = null;
}

closeReject.addEventListener('click', closeRejectModal);
cancelReject.addEventListener('click', closeRejectModal);
rejectModal.addEventListener('click', (e) => {
  if (e.target === rejectModal) closeRejectModal();
});

confirmRejectBtn.addEventListener('click', async () => {
  if (!rejectTargetId) return;

  const reason = rejectReason.value;
  if (!reason) {
    rejectError.textContent = 'Please select a reason for rejection.';
    rejectError.classList.remove('hidden');
    return;
  }

  const reasonLabels = {
    'invalid-credentials': 'Invalid student/staff number',
    'email-mismatch': 'Email does not match records',
    'duplicate': 'Duplicate account',
    'incomplete': 'Incomplete or false information',
    'not-enrolled': 'Not currently enrolled/employed',
    'other': 'Other',
  };

  const user = users.find(u => u.id === rejectTargetId);
  if (!user) return;

  const confirmed = await showConfirm({
    title: 'Reject Account?',
    message: `<strong>${escapeHtml(user.firstName)} ${escapeHtml(user.lastName)}</strong> will not be able to log in. They'll be notified with the reason: <em>${escapeHtml(reasonLabels[reason])}</em>.`,
    confirmText: 'Reject',
    confirmClass: 'btn-reject-confirm',
  });

  if (!confirmed) return;

  user.status = 'REJECTED';
  user.rejectedAt = new Date().toISOString();
  user.rejectionReason = reasonLabels[reason] || reason;
  user.rejectionNotes = rejectNotes.value.trim();

  logActivity('reject', `rejected the account for ${user.firstName} ${user.lastName} (${user.rejectionReason})`);
  saveUsers();
  closeRejectModal();
  render();
});

// ============================================================
//  Detail modal
// ============================================================
function openDetail(id) {
  const user = users.find(u => u.id === id);
  if (!user) return;

  detailTitle.textContent = 'User Details';

  const isStudent = user.role === 'STUDENT';
  const initials = getInitials(`${user.firstName} ${user.lastName}`);
  const avatarClass = isStudent ? 'student' : 'staff';

  let infoRows = `
    <div class="detail-row">
      <span class="detail-row-label">Email</span>
      <span class="detail-row-value">${escapeHtml(user.email)}</span>
    </div>
    <div class="detail-row">
      <span class="detail-row-label">Role</span>
      <span class="detail-row-value">${isStudent ? 'Student' : (user.role === 'LECTURER' ? 'Lecturer' : 'Staff')}</span>
    </div>
    <div class="detail-row">
      <span class="detail-row-label">Faculty</span>
      <span class="detail-row-value">${escapeHtml(user.faculty || '—')}</span>
    </div>
    <div class="detail-row">
      <span class="detail-row-label">Status</span>
      <span class="detail-row-value">${user.status}</span>
    </div>
  `;

  if (isStudent) {
    infoRows += `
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
    infoRows += `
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

  detailBody.innerHTML = `
    <div class="detail-header">
      <div class="detail-avatar ${avatarClass}">${initials}</div>
      <div>
        <div class="detail-name">${escapeHtml(user.firstName)} ${escapeHtml(user.lastName)}</div>
        <div class="detail-subtitle">Submitted ${formatRelativeTime(user.createdAt)}</div>
      </div>
    </div>
    <div class="detail-info-grid">${infoRows}</div>
  `;

  if (user.status === 'PENDING') {
    detailActions.innerHTML = `
      <button class="btn-ghost-dark" id="closeDetailBtn">Close</button>
      <button class="btn-reject" id="rejectFromDetailBtn">Reject</button>
      <button class="btn-approve-bulk" id="approveFromDetailBtn">Approve</button>
    `;
    document.getElementById('closeDetailBtn').addEventListener('click', closeDetailModal);
    document.getElementById('rejectFromDetailBtn').addEventListener('click', () => {
      closeDetailModal();
      openRejectModal(id);
    });
    document.getElementById('approveFromDetailBtn').addEventListener('click', () => {
      closeDetailModal();
      approveUser(id);
    });
  } else {
    detailActions.innerHTML = `
      <button class="btn-ghost-dark" id="closeDetailBtn">Close</button>
    `;
    document.getElementById('closeDetailBtn').addEventListener('click', closeDetailModal);
  }

  detailModal.classList.remove('hidden');
}

function closeDetailModal() {
  detailModal.classList.add('hidden');
}

closeDetail.addEventListener('click', closeDetailModal);
detailModal.addEventListener('click', (e) => {
  if (e.target === detailModal) closeDetailModal();
});

// ============================================================
//  Tabs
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

// ============================================================
//  Filters
// ============================================================
filterTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    filterTabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    currentFilter = tab.dataset.filter;
    render();
  });
});

// ============================================================
//  Search
// ============================================================
let searchTimeout;
searchInput.addEventListener('input', () => {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    searchTerm = searchInput.value.trim();
    render();
  }, 200);
});

// ============================================================
//  Escape key
// ============================================================
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!rejectModal.classList.contains('hidden')) closeRejectModal();
  if (!detailModal.classList.contains('hidden')) closeDetailModal();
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

function formatRelativeTime(iso) {
  const now = Date.now();
  const then = new Date(iso).getTime();
  const diffMs = now - then;
  const diffMin = Math.floor(diffMs / (1000 * 60));
  const diffHr = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDay = Math.floor(diffMs / (1000 * 60 * 60 * 24));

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
render();