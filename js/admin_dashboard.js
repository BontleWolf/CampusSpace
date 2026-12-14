// ============================================================
//  Admin Dashboard — real backend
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
const pendingUsersCount = $('pendingUsersCount');
const totalUsersCount = $('totalUsersCount');
const totalPostsCount = $('totalPostsCount');
const totalEventsCount = $('totalEventsCount');
const pendingAlertCard = $('pendingAlertCard');
const alertTitle = $('alertTitle');
const alertMessage = $('alertMessage');
const activityList = $('activityList');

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
//  Auth guard — if no token, bounce to login
// ============================================================
function redirectIfUnauthorized(res) {
  if (res.status === 401 || res.status === 403) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'login.html';
    return true;
  }
  return false;
}

// ============================================================
//  Load stats from real endpoints
// ============================================================
async function loadStats() {
  // Pending users
  try {
    const res = await fetch(`${API}/admin/pending`, { headers: authHeaders() });
    if (redirectIfUnauthorized(res)) return;
    if (res.ok) {
      const pending = await res.json();
      const count = Array.isArray(pending) ? pending.length : 0;

      if (pendingUsersCount) pendingUsersCount.textContent = count;
      if (pendingBadge) {
        pendingBadge.textContent = count;
        pendingBadge.setAttribute('data-count', count);
      }

      if (count > 0) {
        pendingAlertCard.classList.remove('hidden');
        alertTitle.textContent = `${count} account${count === 1 ? '' : 's'} awaiting approval`;
        alertMessage.textContent = 'New signups are waiting for review. Approve or reject them to grant or deny access.';
      } else {
        pendingAlertCard.classList.add('hidden');
      }
    }
  } catch (err) {
    console.error('Pending users:', err);
  }

  // Total users
  try {
    const res = await fetch(`${API}/admin/users`, { headers: authHeaders() });
    if (res.ok) {
      const all = await res.json();
      const approved = Array.isArray(all)
        ? all.filter(u => (u.status || '').toUpperCase() === 'APPROVED').length
        : 0;
      if (totalUsersCount) totalUsersCount.textContent = approved;
    }
  } catch (err) {
    console.error('Total users:', err);
  }

  // Community posts
  try {
    const res = await fetch(`${API}/community/posts`, { headers: authHeaders() });
    if (res.ok) {
      const posts = await res.json();
      if (totalPostsCount) totalPostsCount.textContent = Array.isArray(posts) ? posts.length : 0;
    }
  } catch (err) {
    console.error('Posts:', err);
  }

  // Events
  try {
    const res = await fetch(`${API}/events`, { headers: authHeaders() });
    if (res.ok) {
      const events = await res.json();
      if (totalEventsCount) totalEventsCount.textContent = Array.isArray(events) ? events.length : 0;
    }
  } catch (err) {
    console.error('Events:', err);
  }
}

// ============================================================
//  Recent activity from audit API
// ============================================================
async function loadActivity() {
  if (!activityList) return;

  try {
    const res = await fetch(`${API}/admin/audit-logs?page=0&size=6`, { headers: authHeaders() });
    if (redirectIfUnauthorized(res)) return;
    if (!res.ok) throw new Error('Failed to load activity');

    const data = await res.json();
    const logs = data.content || [];

    activityList.innerHTML = '';

    if (logs.length === 0) {
      activityList.innerHTML = '<p class="empty-hint">No recent activity yet. Admin actions will appear here.</p>';
      return;
    }

    logs.forEach(entry => {
      const item = document.createElement('div');
      item.className = 'activity-item';

      const actionType = deriveActionType(entry.action);

      item.innerHTML = `
        <span class="activity-dot dot-${actionType}"></span>
        <div class="activity-body">
          <div class="activity-text">
            <strong>${escapeHtml(entry.actorName || 'Admin')}</strong>
            ${escapeHtml(entry.description || 'performed an action')}
          </div>
          <div class="activity-time">${formatRelativeTime(entry.createdAt)}</div>
        </div>
      `;
      activityList.appendChild(item);
    });
  } catch (err) {
    console.error(err);
    activityList.innerHTML = `<p class="empty-hint">Could not load activity: ${escapeHtml(err.message)}</p>`;
  }
}

// ============================================================
//  Helpers
// ============================================================
function deriveActionType(action) {
  const a = (action || '').toUpperCase();
  if (a.includes('APPROV')) return 'approve';
  if (a.includes('REJECT')) return 'reject';
  if (a.includes('DELETE')) return 'delete';
  if (a.includes('CREATE')) return 'create';
  return 'edit';
}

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
//  Welcome header — real date + logged-in admin's role
// ============================================================
async function loadWelcome() {
  // 1. Date — today, from the browser clock
  const dateEl = $('welcomeDate');
  if (dateEl) {
    dateEl.textContent = new Date().toLocaleDateString('en-ZA', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    });
  }

  // 2. Role — from /api/auth/me
  try {
    const res = await fetch(`${API}/auth/me`, { headers: authHeaders() });
    if (redirectIfUnauthorized(res)) return;
    if (!res.ok) return;

    const user = await res.json();
    const role = (user.role || '').toUpperCase();

    const roleLabel = {
      SUPER_ADMIN: 'Super Admin',
      ADMIN: 'Admin',
      FACULTY_ADMIN: 'Faculty Admin',
    }[role] || 'Admin';

    const accessLabel = {
      SUPER_ADMIN: 'Full system access',
      ADMIN: 'Full system access',
      FACULTY_ADMIN: 'Faculty access',
    }[role] || '';

    const roleEl = $('welcomeRole');
    const accessEl = $('welcomeAccess');
    if (roleEl) roleEl.textContent = roleLabel;
    if (accessEl) accessEl.textContent = accessLabel;
  } catch (err) {
    console.error('Welcome:', err);
  }
} 

// ============================================================
//  Init
// ============================================================
loadWelcome();
loadStats();
loadActivity();