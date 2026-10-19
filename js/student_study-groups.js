// ============================================================
//  Study Groups — browse, create, join/leave
// ============================================================

// ---------- Element refs ----------
const sidebar = document.getElementById('sidebar');
const main = document.getElementById('main');
const toggleBtn = document.getElementById('sidebarToggle');
const logoutBtn = document.getElementById('logoutBtn');
const groupsGrid = document.getElementById('groupsGrid');
const emptyState = document.getElementById('emptyState');
const emptyTitle = document.getElementById('emptyTitle');
const emptyMsg = document.getElementById('emptyMsg');
const groupsCount = document.getElementById('groupsCount');
const filterTabs = document.querySelectorAll('.filter-tab');

const createBtn = document.getElementById('createGroupBtn');
const createModal = document.getElementById('createModal');
const closeModal = document.getElementById('closeModal');
const cancelModal = document.getElementById('cancelModal');
const createForm = document.getElementById('createForm');
const modalError = document.getElementById('modalError');

const detailModal = document.getElementById('detailModal');
const closeDetail = document.getElementById('closeDetail');
const detailTitle = document.getElementById('detailTitle');
const detailBody = document.getElementById('detailBody');
const detailActions = document.getElementById('detailActions');

// ---------- State ----------
let groups = loadGroups();
let currentFilter = 'all';
const currentUser = getCurrentUser();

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

logoutBtn.addEventListener('click', () => {
  if (!confirm('Are you sure you want to log out?')) return;
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = 'login.html';
});

// ============================================================
//  Current user
// ============================================================
function getCurrentUser() {
  try {
    const raw = localStorage.getItem('user');
    if (raw) return JSON.parse(raw);
  } catch {}
  return { firstName: 'Thabo', lastName: 'Mokoena' };
}

function userName() {
  return `${currentUser.firstName || 'You'} ${currentUser.lastName || ''}`.trim();
}

// ============================================================
//  Storage + mock data
// ============================================================
function loadGroups() {
  try {
    const raw = localStorage.getItem('campusStudyGroups');
    if (raw) return JSON.parse(raw);
    const mock = getMockGroups();
    localStorage.setItem('campusStudyGroups', JSON.stringify(mock));
    return mock;
  } catch {
    return [];
  }
}

function saveGroups() {
  localStorage.setItem('campusStudyGroups', JSON.stringify(groups));
}

function getMockGroups() {
  return [
    {
      id: 'g1',
      name: 'CSC301 Exam Prep Squad',
      description: 'Weekly sessions to work through past papers and tricky concepts before the exam.',
      module: 'CSC301',
      moduleLabel: 'CSC301 — Programming III',
      day: 'Wednesday',
      time: '17:00',
      venue: 'Library, 2nd Floor',
      maxMembers: 10,
      members: [
        { name: 'Thabo Mokoena', isOwner: true },
        { name: 'Lerato Dlamini', isOwner: false },
        { name: 'Sipho Nkosi', isOwner: false },
        { name: 'Naledi Mthembu', isOwner: false },
      ],
      requireApproval: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'g2',
      name: 'MAT201 Problem Solvers',
      description: 'We meet to tackle linear algebra problems together. All levels welcome.',
      module: 'MAT201',
      moduleLabel: 'MAT201 — Linear Algebra',
      day: 'Tuesday',
      time: '15:00',
      venue: 'Building 3, Room 112',
      maxMembers: 8,
      members: [
        { name: 'Lerato Dlamini', isOwner: true },
        { name: 'Karabo Ndlovu', isOwner: false },
      ],
      requireApproval: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'g3',
      name: 'INF202 Database Wizards',
      description: 'Deep dive into SQL, normalization, and query optimization. Bring your laptop.',
      module: 'INF202',
      moduleLabel: 'INF202 — Database Systems',
      day: 'Thursday',
      time: '14:00',
      venue: 'Building 5, Lab 3',
      maxMembers: 12,
      members: [
        { name: 'Karabo Ndlovu', isOwner: true },
        { name: 'Naledi Mthembu', isOwner: false },
        { name: 'Sipho Nkosi', isOwner: false },
      ],
      requireApproval: true,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'g4',
      name: 'STA101 Stats Study Circle',
      description: 'Casual weekly meetup for STA101. We review notes and help each other with assignments.',
      module: 'STA101',
      moduleLabel: 'STA101 — Statistics I',
      day: 'Monday',
      time: '16:00',
      venue: 'Building 2, Room 305',
      maxMembers: 6,
      members: [
        { name: 'Naledi Mthembu', isOwner: true },
      ],
      requireApproval: false,
      createdAt: new Date().toISOString(),
    },
  ];
}

// ============================================================
//  Render groups grid
// ============================================================
function renderGroups() {
  groupsGrid.innerHTML = '';

  let filtered = groups;

  if (currentFilter === 'mine') {
    filtered = groups.filter(g => g.members.some(m => m.name === userName()));
  } else if (currentFilter.startsWith('module:')) {
    const mod = currentFilter.replace('module:', '');
    filtered = groups.filter(g => g.module === mod);
  }

  groupsCount.textContent = `${filtered.length} group${filtered.length === 1 ? '' : 's'}`;

  if (filtered.length === 0) {
    groupsGrid.classList.add('hidden');
    emptyState.classList.remove('hidden');

    if (currentFilter === 'mine') {
      emptyTitle.textContent = 'You haven\'t joined any groups yet';
      emptyMsg.textContent = 'Browse the list and click Join on any group.';
    } else {
      emptyTitle.textContent = 'No study groups yet';
      emptyMsg.textContent = 'Create the first one for your module.';
    }
    return;
  }

  groupsGrid.classList.remove('hidden');
  emptyState.classList.add('hidden');

  filtered.forEach(group => {
    groupsGrid.appendChild(createGroupCard(group));
  });
}

function createGroupCard(group) {
  const card = document.createElement('div');
  const isMember = group.members.some(m => m.name === userName());
  const isFull = group.members.length >= group.maxMembers;

  card.className = 'group-card' + (isMember ? ' is-member' : '');

  const membersPercent = Math.min((group.members.length / group.maxMembers) * 100, 100);
  let fillClass = '';
  if (membersPercent >= 100) fillClass = 'full';
  else if (membersPercent >= 75) fillClass = 'warning';

  card.innerHTML = `
    <div class="group-top">
      <span class="module-pill">${escapeHtml(group.module)}</span>
      ${isMember ? `
        <span class="member-badge">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
          Member
        </span>
      ` : ''}
    </div>

    <h3 class="group-name" data-id="${group.id}">${escapeHtml(group.name)}</h3>
    <p class="group-description">${escapeHtml(group.description || 'No description provided.')}</p>

    <div class="group-meeting">
      <div class="group-meta">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
          <line x1="16" y1="2" x2="16" y2="6"/>
          <line x1="8" y1="2" x2="8" y2="6"/>
          <line x1="3" y1="10" x2="21" y2="10"/>
        </svg>
        <span>${group.day} · ${group.time}</span>
      </div>
      <div class="group-meta">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
          <circle cx="12" cy="10" r="3"/>
        </svg>
        <span>${escapeHtml(group.venue)}</span>
      </div>
    </div>

    <div class="group-members">
      <div class="members-bar">
        <div class="members-fill ${fillClass}" style="width:${membersPercent}%"></div>
      </div>
      <span class="members-text">${group.members.length}/${group.maxMembers} members</span>
    </div>

    <div class="group-footer">
      <button class="btn-join ${isMember ? 'leave' : (isFull ? 'full' : 'join')}" data-id="${group.id}">
        ${isMember ? 'Leave Group' : (isFull ? 'Group Full' : (group.requireApproval ? 'Request to Join' : 'Join Group'))}
      </button>
    </div>
  `;

  card.querySelector('.group-name').addEventListener('click', () => openDetail(group.id));
  card.querySelector('.btn-join').addEventListener('click', (e) => {
    e.stopPropagation();
    handleJoinLeave(group.id);
  });

  return card;
}

// ============================================================
//  Join / Leave
// ============================================================
function handleJoinLeave(id) {
  const group = groups.find(g => g.id === id);
  if (!group) return;

  const isMember = group.members.some(m => m.name === userName());

  if (isMember) {
    if (!confirm(`Leave "${group.name}"?`)) return;
    group.members = group.members.filter(m => m.name !== userName());
    saveGroups();
    renderGroups();
    if (!detailModal.classList.contains('hidden')) openDetail(id);
    return;
  }

  // Not a member — try to join
  if (group.members.length >= group.maxMembers) {
    return alert('This group is full.');
  }

  if (group.requireApproval) {
    alert(`"${group.name}" requires approval. A request has been sent to the group owner.`);
    return;
  }

  group.members.push({ name: userName(), isOwner: false });
  saveGroups();
  renderGroups();
  if (!detailModal.classList.contains('hidden')) openDetail(id);
}

// ============================================================
//  Detail modal
// ============================================================
function openDetail(id) {
  const group = groups.find(g => g.id === id);
  if (!group) return;

  detailTitle.textContent = group.name;

  const isMember = group.members.some(m => m.name === userName());
  const isFull = group.members.length >= group.maxMembers;

  const memberChips = group.members
    .map(m => `
      <div class="member-chip ${m.isOwner ? 'owner' : ''}">
        <div class="member-avatar">${getInitials(m.name)}</div>
        <span>${escapeHtml(m.name)}</span>
      </div>
    `)
    .join('');

  detailBody.innerHTML = `
    <span class="module-pill" style="display:inline-block;margin-bottom:14px;">${escapeHtml(group.moduleLabel)}</span>
    ${group.description ? `<p class="detail-desc">${escapeHtml(group.description)}</p>` : ''}

    <div class="detail-meta">
      <div class="detail-meta-row">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
          <line x1="16" y1="2" x2="16" y2="6"/>
          <line x1="8" y1="2" x2="8" y2="6"/>
          <line x1="3" y1="10" x2="21" y2="10"/>
        </svg>
        <strong>When:</strong> ${group.day} at ${group.time}
      </div>
      <div class="detail-meta-row">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
          <circle cx="12" cy="10" r="3"/>
        </svg>
        <strong>Where:</strong> ${escapeHtml(group.venue)}
      </div>
      <div class="detail-meta-row">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
          <circle cx="9" cy="7" r="4"/>
        </svg>
        <strong>Members:</strong> ${group.members.length} / ${group.maxMembers}
      </div>
    </div>

    <div class="members-section-title">Members</div>
    <div class="members-list">${memberChips}</div>
  `;

  // Action button
  let btnLabel, btnClass;
  if (isMember) {
    btnLabel = 'Leave Group';
    btnClass = 'leave';
  } else if (isFull) {
    btnLabel = 'Group Full';
    btnClass = 'full';
  } else if (group.requireApproval) {
    btnLabel = 'Request to Join';
    btnClass = 'join';
  } else {
    btnLabel = 'Join Group';
    btnClass = 'join';
  }

  detailActions.innerHTML = `
    <button class="btn-join ${btnClass}" id="detailJoinBtn">${btnLabel}</button>
  `;

  document.getElementById('detailJoinBtn').addEventListener('click', () => {
    handleJoinLeave(group.id);
  });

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
//  Create group modal
// ============================================================
createBtn.addEventListener('click', () => {
  createForm.reset();
  modalError.classList.add('hidden');
  createModal.classList.remove('hidden');
});

function closeCreateModal() {
  createModal.classList.add('hidden');
}

closeModal.addEventListener('click', closeCreateModal);
cancelModal.addEventListener('click', closeCreateModal);
createModal.addEventListener('click', (e) => {
  if (e.target === createModal) closeCreateModal();
});

createForm.addEventListener('submit', (e) => {
  e.preventDefault();
  modalError.classList.add('hidden');

  const name = document.getElementById('groupName').value.trim();
  const description = document.getElementById('groupDescription').value.trim();
  const module = document.getElementById('groupModule').value;
  const maxMembers = parseInt(document.getElementById('groupMaxMembers').value, 10);
  const day = document.getElementById('groupDay').value;
  const time = document.getElementById('groupTime').value;
  const venue = document.getElementById('groupVenue').value.trim();
  const requireApproval = document.getElementById('groupApproval').checked;

  if (!name || !module || !day || !time || !venue) {
    return showModalError('Please fill in all required fields.');
  }
  if (maxMembers < 2) {
    return showModalError('Max members must be at least 2.');
  }

  // Find module label
  const moduleLabelMap = {
    CSC301: 'CSC301 — Programming III',
    MAT201: 'MAT201 — Linear Algebra',
    INF202: 'INF202 — Database Systems',
    STA101: 'STA101 — Statistics I',
    OTHER: 'Other Module',
  };

  const newGroup = {
    id: 'g' + Date.now(),
    name,
    description,
    module,
    moduleLabel: moduleLabelMap[module] || module,
    day,
    time,
    venue,
    maxMembers,
    members: [{ name: userName(), isOwner: true }],
    requireApproval,
    createdAt: new Date().toISOString(),
  };

  groups.push(newGroup);
  saveGroups();
  renderGroups();
  closeCreateModal();

  // Switch to "My Groups" so they see it right away
  filterTabs.forEach(t => t.classList.remove('active'));
  document.querySelector('.filter-tab[data-filter="mine"]').classList.add('active');
  currentFilter = 'mine';
  renderGroups();
});

function showModalError(msg) {
  modalError.textContent = msg;
  modalError.classList.remove('hidden');
}

// ============================================================
//  Filter tabs
// ============================================================
filterTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    filterTabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    currentFilter = tab.dataset.filter;
    renderGroups();
  });
});

// ============================================================
//  Escape key closes modals
// ============================================================
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!createModal.classList.contains('hidden')) closeCreateModal();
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

// ============================================================
//  Initial render
// ============================================================
renderGroups();