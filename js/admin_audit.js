// ============================================================
//  Admin Audit Log — real backend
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
let allLogs = [];      // full page of logs from server
let stats = { total: 0, approvals: 0, rejections: 0, deletions: 0 };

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
//  Load from backend
// ============================================================
async function loadLogs() {
  try {
    const params = new URLSearchParams();
    if (currentFilter !== 'all') params.set('category', currentFilter);
    params.set('page', '0');
    params.set('size', '200');

    const res = await fetch(`${API}/admin/audit-logs?${params}`, { headers: authHeaders() });

    if (res.status === 401 || res.status === 403) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = 'login.html';
      return;
    }
    if (!res.ok) throw new Error('Failed to load audit logs');

    const data = await res.json();

    allLogs = data.content || [];
    stats = data.stats || stats;

    // Update stat cards (always from server counts, not filtered)
    if (statTotal)      statTotal.textContent      = stats.total      ?? 0;
    if (statApprovals)  statApprovals.textContent  = stats.approvals  ?? 0;
    if (statRejections) statRejections.textContent = stats.rejections ?? 0;
    if (statDeletions)  statDeletions.textContent  = stats.deletions  ?? 0;

    render();
  } catch (err) {
    console.error(err);
    if (auditList) {
      auditList.innerHTML = `<p style="color:#dc2626;padding:20px;">Cannot reach server: ${escapeHtml(err.message)}</p>`;
    }
  }
}

// ============================================================
//  Helpers to map backend fields → what the UI expects
// ============================================================
function deriveActionType(action) {
  const a = (action || '').toUpperCase();
  if (a.includes('APPROV')) return 'approve';
  if (a.includes('REJECT')) return 'reject';
  if (a.includes('DELETE')) return 'delete';
  if (a.includes('CREATE')) return 'create';
  return 'edit';
}

// ============================================================
//  Render
// ============================================================
function render() {
  let log = allLogs;

  // Client-side search (on top of server filter)
  if (searchTerm) {
    const q = searchTerm.toLowerCase();
    log = log.filter(e =>
      (e.description || '').toLowerCase().includes(q) ||
      (e.actorName || '').toLowerCase().includes(q)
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

  log.forEach(entry => auditList.appendChild(createAuditRow(entry)));
}

function createAuditRow(entry) {
  const row = document.createElement('div');
  row.className = 'audit-row';

  const actionType = deriveActionType(entry.action);

  const icons = {
    approve: '<polyline points="20 6 9 17 4 12"/>',
    reject: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    delete: '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
    create: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  };

  const actionLabels = {
    approve: 'Approved', reject: 'Rejected', delete: 'Deleted',
    edit: 'Edited', create: 'Created',
  };

  const dateObj = new Date(entry.createdAt || Date.now());
  const dateStr = dateObj.toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' });
  const timeStr = dateObj.toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' });

  const failedBadge = entry.success === false
    ? ' <span class="audit-action-badge reject" style="margin-left:6px;">Failed</span>'
    : '';

  row.innerHTML = `
    <div class="audit-icon ${actionType}">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        ${icons[actionType] || icons.edit}
      </svg>
    </div>

    <div class="audit-body">
      <div class="audit-description">
        <strong>${escapeHtml(entry.actorName || 'Admin')}</strong>
        ${escapeHtml(entry.description || 'performed an action')}
      </div>
      <div class="audit-meta">
        <span class="audit-action-badge ${actionType}">${actionLabels[actionType] || actionType}</span>
        ${failedBadge}
        <span>${formatRelativeTime(entry.createdAt)}</span>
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
//  Filter tabs — now triggers a server call
// ============================================================
filterTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    filterTabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    currentFilter = tab.dataset.filter;
    loadLogs();          // re-fetch with category filter
  });
});

// ============================================================
//  Search — client-side over the current page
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
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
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
loadLogs();