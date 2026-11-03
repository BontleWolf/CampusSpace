// ============================================================
//  Admin Audit Log — full history of admin actions
// ============================================================

function $(id) { return document.getElementById(id); }

// ---------- Element refs ----------
const sidebar = $('sidebar');
const main = $('main');
const toggleBtn = $('sidebarToggle');
const pendingBadge = $('pendingBadge');
const auditList = $('auditList');
const emptyState = $('emptyState');
const logCount = $('logCount');
const filterTabs = document.querySelectorAll('.filter-tab');
const searchInput = $('searchInput');

const statTotal = $('statTotal');
const statApprovals = $('statApprovals');
const statRejections = $('statRejections');
const statDeletions = $('statDeletions');

// ---------- State ----------
let currentFilter = 'all';
let searchTerm = '';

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
//  Data
// ============================================================
function loadLog() {
  try {
    const log = JSON.parse(localStorage.getItem('campusAuditLog') || '[]');
    // Sort newest first
    return log.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  } catch { return []; }
}

function updatePendingBadge() {
  try {
    const users = JSON.parse(localStorage.getItem('campusUsers') || '[]');
    const pending = users.filter(u => u.status === 'PENDING').length;
    pendingBadge.textContent = pending;
    pendingBadge.setAttribute('data-count', pending);
  } catch {}
}

// ============================================================
//  Render
// ============================================================
function render() {
  updatePendingBadge();

  let log = loadLog();

  // Stats (computed from full log, not filtered)
  statTotal.textContent = log.length;
  statApprovals.textContent = log.filter(e => e.actionType === 'approve').length;
  statRejections.textContent = log.filter(e => e.actionType === 'reject').length;
  statDeletions.textContent = log.filter(e => e.actionType === 'delete').length;

  // Filter by action type
  if (currentFilter !== 'all') {
    log = log.filter(e => e.actionType === currentFilter);
  }

  // Search
  if (searchTerm) {
    const q = searchTerm.toLowerCase();
    log = log.filter(e =>
      (e.description || '').toLowerCase().includes(q) ||
      (e.adminName || '').toLowerCase().includes(q)
    );
  }

  logCount.textContent = `${log.length} entr${log.length === 1 ? 'y' : 'ies'}`;

  auditList.innerHTML = '';

  if (log.length === 0) {
    auditList.classList.add('hidden');
    emptyState.classList.remove('hidden');
    return;
  }

  auditList.classList.remove('hidden');
  emptyState.classList.add('hidden');

  log.forEach(entry => {
    auditList.appendChild(createAuditRow(entry));
  });
}

function createAuditRow(entry) {
  const row = document.createElement('div');
  row.className = 'audit-row';

  const actionType = entry.actionType || 'edit';
  const icons = {
    approve: '<polyline points="20 6 9 17 4 12"/>',
    reject: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    delete: '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
    create: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  };

  const actionLabels = {
    approve: 'Approved',
    reject: 'Rejected',
    delete: 'Deleted',
    edit: 'Edited',
    create: 'Created',
  };

  const dateObj = new Date(entry.timestamp);
  const dateStr = dateObj.toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' });
  const timeStr = dateObj.toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' });

  row.innerHTML = `
    <div class="audit-icon ${actionType}">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        ${icons[actionType] || icons.edit}
      </svg>
    </div>

    <div class="audit-body">
      <div class="audit-description">
        <strong>${escapeHtml(entry.adminName || 'Admin')}</strong> ${escapeHtml(entry.description || 'performed an action')}
      </div>
      <div class="audit-meta">
        <span class="audit-action-badge ${actionType}">${actionLabels[actionType] || actionType}</span>
        <span>${formatRelativeTime(entry.timestamp)}</span>
      </div>
    </div>

    <div class="audit-time">
      <span class="audit-time-date">${dateStr}</span>
      <span>${timeStr}</span>
    </div>
  `;

  return row;
}

// ============================================================
//  Filter tabs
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
  if (diffDay < 30) return `${Math.floor(diffDay / 7)}w ago`;
  return new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' });
}

// ============================================================
//  Init
// ============================================================
render();