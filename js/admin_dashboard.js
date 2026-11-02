// ============================================================
//  Admin Dashboard — stats, pending queue, activity feed
// ============================================================

// ---------- Element refs ----------
const sidebar = document.getElementById('sidebar');
const main = document.getElementById('main');
const toggleBtn = document.getElementById('sidebarToggle');
const pendingBadge = document.getElementById('pendingBadge');
const pendingUsersCount = document.getElementById('pendingUsersCount');
const totalUsersCount = document.getElementById('totalUsersCount');
const totalPostsCount = document.getElementById('totalPostsCount');
const totalEventsCount = document.getElementById('totalEventsCount');
const pendingAlertCard = document.getElementById('pendingAlertCard');
const alertTitle = document.getElementById('alertTitle');
const alertMessage = document.getElementById('alertMessage');
const activityList = document.getElementById('activityList');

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
//  Data loaders
// ============================================================
function loadPendingUsers() {
  try {
    const raw = localStorage.getItem('campusUsers') || '[]';
    const users = JSON.parse(raw);
    return users.filter(u => u.status === 'PENDING');
  } catch {
    return [];
  }
}

function loadAllUsers() {
  try {
    const raw = localStorage.getItem('campusUsers') || '[]';
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function loadPosts() {
  try {
    const raw = localStorage.getItem('campusPosts') || '[]';
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function loadEvents() {
  try {
    const raw = localStorage.getItem('campusEvents') || '[]';
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function loadActivityLog() {
  try {
    const raw = localStorage.getItem('campusAuditLog') || '[]';
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

// ============================================================
//  Render stats
// ============================================================
function renderStats() {
  const pendingUsers = loadPendingUsers();
  const allUsers = loadAllUsers();
  const allPosts = loadPosts();
  const allEvents = loadEvents();

  pendingUsersCount.textContent = pendingUsers.length;
  totalUsersCount.textContent = allUsers.filter(u => u.status === 'APPROVED').length;
  totalPostsCount.textContent = allPosts.length;
  totalEventsCount.textContent = allEvents.length;

  pendingBadge.textContent = pendingUsers.length;
  pendingBadge.setAttribute('data-count', pendingUsers.length);

  if (pendingUsers.length > 0) {
    pendingAlertCard.classList.remove('hidden');
    alertTitle.textContent = `${pendingUsers.length} account${pendingUsers.length === 1 ? '' : 's'} awaiting approval`;
    alertMessage.textContent = 'New signups are waiting for review. Approve or reject them to grant or deny access.';
  } else {
    pendingAlertCard.classList.add('hidden');
  }
}

// ============================================================
//  Render activity feed
// ============================================================
function renderActivity() {
  activityList.innerHTML = '';

  const log = loadActivityLog();

  if (log.length === 0) {
    activityList.innerHTML = '<p class="empty-hint">No recent activity yet. Admin actions will appear here.</p>';
    return;
  }

  // Show latest 6
  const recent = log.slice(-6).reverse();

  recent.forEach(entry => {
    const item = document.createElement('div');
    item.className = 'activity-item';

    item.innerHTML = `
      <span class="activity-dot dot-${entry.actionType || 'create'}"></span>
      <div class="activity-body">
        <div class="activity-text">
          <strong>${escapeHtml(entry.adminName || 'Admin')}</strong>
          ${escapeHtml(entry.description || 'performed an action')}
        </div>
        <div class="activity-time">${formatRelativeTime(entry.timestamp)}</div>
      </div>
    `;

    activityList.appendChild(item);
  });
}

// ============================================================
//  Seed mock data on first load (for demo)
// ============================================================
function seedMockDataIfEmpty() {
  // Seed mock users if none exist
  if (!localStorage.getItem('campusUsers')) {
    const now = Date.now();
    const hoursAgo = (h) => new Date(now - h * 60 * 60 * 1000).toISOString();
    const daysAgo = (d) => new Date(now - d * 24 * 60 * 60 * 1000).toISOString();

    const mockUsers = [
      { id: 'u1', firstName: 'Thabo', lastName: 'Mokoena', email: 'thabo.m@tut4life.ac.za', role: 'STUDENT', status: 'PENDING', studentNumber: '221234567', course: 'Diploma in IT', faculty: 'Faculty of ICT', campus: 'Pretoria', createdAt: hoursAgo(2) },
      { id: 'u2', firstName: 'Lerato', lastName: 'Dlamini', email: 'lerato.d@tut4life.ac.za', role: 'STUDENT', status: 'PENDING', studentNumber: '221234568', course: 'Diploma in IT', faculty: 'Faculty of ICT', campus: 'Pretoria', createdAt: hoursAgo(6) },
      { id: 'u3', firstName: 'Sipho', lastName: 'Nkosi', email: 'sipho.n@tut4life.ac.za', role: 'STUDENT', status: 'PENDING', studentNumber: '221234569', course: 'BSc Computer Science', faculty: 'Faculty of ICT', campus: 'Pretoria', createdAt: hoursAgo(12) },
      { id: 'u4', firstName: 'Dr. Naledi', lastName: 'Dlamini', email: 'naledi.dlamini@tut.ac.za', role: 'LECTURER', status: 'PENDING', staffNumber: 'STF556677', department: 'Mathematics', faculty: 'Faculty of Science', createdAt: daysAgo(1) },
      { id: 'u5', firstName: 'Karabo', lastName: 'Ndlovu', email: 'karabo.n@tut4life.ac.za', role: 'STUDENT', status: 'PENDING', studentNumber: '221234571', course: 'Diploma in IT', faculty: 'Faculty of ICT', campus: 'Soshanguve North', createdAt: daysAgo(1) },
      { id: 'u6', firstName: 'Mr. Sipho', lastName: 'Sithole', email: 'sipho.sithole@tut.ac.za', role: 'STAFF', status: 'PENDING', staffNumber: 'STF998877', department: 'ICT Faculty Office', faculty: 'Faculty of ICT', createdAt: daysAgo(2) },
      { id: 'u7', firstName: 'Naledi', lastName: 'Mthembu', email: 'naledi.m@tut4life.ac.za', role: 'STUDENT', status: 'REJECTED', studentNumber: '221234570', course: 'Diploma in IT', faculty: 'Faculty of ICT', campus: 'Pretoria', createdAt: daysAgo(3), rejectedAt: daysAgo(2), rejectionReason: 'Invalid student number' },
      { id: 'u8', firstName: 'Zinhle', lastName: 'Khumalo', email: 'zinhle.k@tut4life.ac.za', role: 'STUDENT', status: 'APPROVED', studentNumber: '221234572', course: 'Diploma in IT', faculty: 'Faculty of ICT', campus: 'Pretoria', createdAt: daysAgo(10), approvedAt: daysAgo(9) },
    ];

    localStorage.setItem('campusUsers', JSON.stringify(mockUsers));
  }

  // Seed mock audit log
  if (!localStorage.getItem('campusAuditLog')) {
    const now = Date.now();
    const hoursAgo = (h) => new Date(now - h * 60 * 60 * 1000).toISOString();
    const daysAgo = (d) => new Date(now - d * 24 * 60 * 60 * 1000).toISOString();

    const mockLog = [
      {
        id: 'a1',
        adminName: 'Super Admin',
        actionType: 'approve',
        description: 'approved the account for Zinhle Khumalo',
        timestamp: daysAgo(9),
      },
      {
        id: 'a2',
        adminName: 'Super Admin',
        actionType: 'reject',
        description: 'rejected the account for Naledi Mthembu (Invalid student number)',
        timestamp: daysAgo(2),
      },
      {
        id: 'a3',
        adminName: 'Super Admin',
        actionType: 'create',
        description: 'published a new announcement "Exam timetable released"',
        timestamp: hoursAgo(3),
      },
      {
        id: 'a4',
        adminName: 'Super Admin',
        actionType: 'edit',
        description: 'updated Building 5 details in the directory',
        timestamp: hoursAgo(6),
      },
    ];

    localStorage.setItem('campusAuditLog', JSON.stringify(mockLog));
  }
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
seedMockDataIfEmpty();
renderStats();
renderActivity();