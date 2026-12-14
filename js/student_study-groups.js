// ============================================================
//  Student Study Groups — real backend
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

function currentUserId() {
  try { return JSON.parse(localStorage.getItem('user') || '{}').userId; }
  catch { return null; }
}

// ---------- Element refs ----------
const sidebar = $('sidebar');
const main = $('main');
const toggleBtn = $('sidebarToggle');
const logoutBtn = $('logoutBtn');
const groupsGrid = $('groupsGrid');
const emptyState = $('emptyState');
const emptyTitle = $('emptyTitle');
const emptyMsg = $('emptyMsg');
const groupsCount = $('groupsCount');
const filterTabs = document.querySelectorAll('.filter-tab');

const createBtn = $('createGroupBtn');
const createModal = $('createModal');
const closeModal = $('closeModal');
const cancelModal = $('cancelModal');
const createForm = $('createForm');
const modalError = $('modalError');

const detailModal = $('detailModal');
const closeDetail = $('closeDetail');
const detailTitle = $('detailTitle');
const detailBody = $('detailBody');
const detailActions = $('detailActions');

// ---------- State ----------
let groups = [];
let currentFilter = 'all';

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

if (logoutBtn) {
  logoutBtn.addEventListener('click', () => {
    if (!confirm('Log out?')) return;
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'login.html';
  });
}

// ============================================================
//  Load groups
// ============================================================
async function loadGroups() {
  try {
    const res = await fetch(`${API}/study-groups`, { headers: authHeaders() });
    if (res.status === 401 || res.status === 403) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = 'login.html';
      return;
    }
    if (!res.ok) throw new Error('Failed to load');
    groups = await res.json();
    render();
  } catch (err) {
    console.error(err);
    if (groupsGrid) groupsGrid.innerHTML = `<p style="color:#dc2626;padding:20px;">Cannot reach server: ${err.message}</p>`;
  }
}

// ============================================================
//  Render
// ============================================================
function render() {
  if (!groupsGrid) return;
  groupsGrid.innerHTML = '';

  let filtered = groups;

  if (currentFilter === 'mine') {
    filtered = groups.filter(g => g.myRole);
  } else if (currentFilter.startsWith('module:')) {
    const mod = currentFilter.replace('module:', '');
    filtered = groups.filter(g => (g.moduleCode || '').toUpperCase() === mod.toUpperCase());
  }

  if (groupsCount) groupsCount.textContent = `${filtered.length} group${filtered.length === 1 ? '' : 's'}`;

  if (filtered.length === 0) {
    if (emptyState) emptyState.classList.remove('hidden');
    if (currentFilter === 'mine') {
      if (emptyTitle) emptyTitle.textContent = "You haven't joined any groups yet";
      if (emptyMsg) emptyMsg.textContent = 'Browse the list and click Join on any group.';
    } else {
      if (emptyTitle) emptyTitle.textContent = 'No study groups yet';
      if (emptyMsg) emptyMsg.textContent = 'Create the first one for your module.';
    }
    return;
  }

  if (emptyState) emptyState.classList.add('hidden');

  filtered.forEach(g => groupsGrid.appendChild(createCard(g)));
}

function createCard(group) {
  const card = document.createElement('div');
  const isMember = !!group.myRole;
  const isFull = group.memberCount >= group.maxMembers;

  card.className = 'group-card' + (isMember ? ' is-member' : '');

  const percent = group.maxMembers ? Math.min((group.memberCount / group.maxMembers) * 100, 100) : 0;
  let fillClass = '';
  if (percent >= 100) fillClass = 'full';
  else if (percent >= 75) fillClass = 'warning';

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

  card.innerHTML = `
    <div class="group-top">
      <span class="module-pill">${escapeHtml(group.moduleCode || 'General')}</span>
      ${isMember ? `
        <span class="member-badge">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
          ${group.myRole === 'OWNER' ? 'Owner' : 'Member'}
        </span>
      ` : ''}
    </div>

    <h3 class="group-name" data-id="${group.id}">${escapeHtml(group.name)}</h3>
    <p class="group-description">${escapeHtml(group.description || '')}</p>

    <div class="group-meeting">
      <div class="group-meta">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
          <line x1="16" y1="2" x2="16" y2="6"/>
          <line x1="8" y1="2" x2="8" y2="6"/>
          <line x1="3" y1="10" x2="21" y2="10"/>
        </svg>
        <span>${escapeHtml(group.day || '—')} · ${escapeHtml(group.time || '—')}</span>
      </div>
      <div class="group-meta">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
          <circle cx="12" cy="10" r="3"/>
        </svg>
        <span>${escapeHtml(group.venue || '—')}</span>
      </div>
    </div>

    <div class="group-members">
      <div class="members-bar">
        <div class="members-fill ${fillClass}" style="width:${percent}%"></div>
      </div>
      <span class="members-text">${group.memberCount}/${group.maxMembers || '?'} members</span>
    </div>

    <div class="group-footer">
      ${group.myRole === 'OWNER' 
        ? `<button class="btn-delete-card" data-id="${group.id}">Delete Group</button>`
        : `<button class="btn-join ${btnClass}" data-id="${group.id}">${btnLabel}</button>`
      }
    </div>
  `;

  card.querySelector('.group-name').addEventListener('click', () => openDetail(group.id));
    const joinBtn = card.querySelector('.btn-join');
  if (joinBtn) {
    joinBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (group.myRole) leaveGroup(group.id);
      else joinGroup(group.id);
    });
  }
  
  const deleteBtn = card.querySelector('.btn-delete-card');
  if (deleteBtn) {
    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteGroup(group.id);
    });
  }

  return card;
}

// ============================================================
//  Join / Leave
// ============================================================
async function joinGroup(id) {
  try {
    const res = await fetch(`${API}/study-groups/${id}/join`, {
      method: 'POST',
      headers: authHeaders()
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (data.pending) alert(data.message);
      else alert(data.message || 'Could not join');
      return;
    }
    await loadGroups();
  } catch (err) {
    alert('Error: ' + err.message);
  }
}

async function leaveGroup(id) {
  if (!confirm('Leave this group?')) return;
  try {
    const res = await fetch(`${API}/study-groups/${id}/leave`, {
      method: 'POST',
      headers: authHeaders()
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.message || 'Could not leave');
      return;
    }
    await loadGroups();
  } catch (err) {
    alert('Error: ' + err.message);
  }
}

async function deleteGroup(id) {
  const group = groups.find(g => g.id === id);
  if (!group) return;

  if (!confirm(`Delete "${group.name}"? All members will be removed. This cannot be undone.`)) return;

  try {
    const res = await fetch(`${API}/study-groups/${id}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.message || 'Delete failed');
      return;
    }
    detailModal.classList.add('hidden');
    await loadGroups();
  } catch (err) {
    alert('Error: ' + err.message);
  }
}

// ============================================================
//  Detail modal
// ============================================================
async function openDetail(id) {
  const group = groups.find(g => g.id === id);
  if (!group || !detailModal) return;

  detailTitle.textContent = group.name;

  let members = [];
  try {
    const res = await fetch(`${API}/study-groups/${id}/members`, { headers: authHeaders() });
    if (res.ok) members = await res.json();
  } catch (e) {}

  const isMember = !!group.myRole;
  const isFull = group.memberCount >= group.maxMembers;

  const memberChips = members.map(m => `
    <div class="member-chip ${m.role === 'OWNER' ? 'owner' : ''}">
      <div class="member-avatar">${getInitials(m.userName || '?')}</div>
      <span>${escapeHtml(m.userName || 'User')}</span>
    </div>
  `).join('');

  detailBody.innerHTML = `
    <span class="module-pill" style="display:inline-block;margin-bottom:14px;">${escapeHtml(group.moduleCode || 'General')}</span>
    ${group.description ? `<p class="detail-desc">${escapeHtml(group.description)}</p>` : ''}

    <div class="detail-meta">
      <div class="detail-meta-row"><strong>When:</strong> ${escapeHtml(group.day || '—')} at ${escapeHtml(group.time || '—')}</div>
      <div class="detail-meta-row"><strong>Where:</strong> ${escapeHtml(group.venue || '—')}</div>
      <div class="detail-meta-row"><strong>Members:</strong> ${group.memberCount} / ${group.maxMembers}</div>
    </div>

    <div class="members-section-title">Members</div>
    <div class="members-list">${memberChips || '<p style="color:var(--ink-dim);font-size:12px;">No members yet.</p>'}</div>
  `;

  if (group.myRole === 'OWNER') {
    // Owner sees only a delete button
    detailActions.innerHTML = `<button class="btn-danger" id="detailDeleteBtn">Delete Group</button>`;
    document.getElementById('detailDeleteBtn').addEventListener('click', () => {
      deleteGroup(group.id);
    });
  } else {
    let btnLabel, btnClass;
    if (isMember) {
      btnLabel = 'Leave Group';
      btnClass = 'leave';
    } else if (isFull) {
      btnLabel = 'Group Full';
      btnClass = 'full';
    } else {
      btnLabel = group.requireApproval ? 'Request to Join' : 'Join Group';
      btnClass = 'join';
    }

    detailActions.innerHTML = `<button class="btn-join ${btnClass}" id="detailJoinBtn">${btnLabel}</button>`;
    document.getElementById('detailJoinBtn').addEventListener('click', () => {
      if (isMember) leaveGroup(group.id);
      else joinGroup(group.id);
      detailModal.classList.add('hidden');
    });
  }

  detailModal.classList.remove('hidden');
}

if (closeDetail) closeDetail.addEventListener('click', () => detailModal.classList.add('hidden'));
if (detailModal) detailModal.addEventListener('click', (e) => {
  if (e.target === detailModal) detailModal.classList.add('hidden');
});

// ============================================================
//  Create group
// ============================================================
if (createBtn) {
  createBtn.addEventListener('click', () => {
    createForm.reset();
    if (modalError) modalError.classList.add('hidden');
    createModal.classList.remove('hidden');
  });
}

function closeCreateModal() {
  if (createModal) createModal.classList.add('hidden');
}

if (closeModal) closeModal.addEventListener('click', closeCreateModal);
if (cancelModal) cancelModal.addEventListener('click', closeCreateModal);
if (createModal) createModal.addEventListener('click', (e) => {
  if (e.target === createModal) closeCreateModal();
});

if (createForm) {
  createForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (modalError) modalError.classList.add('hidden');

    const name = $('groupName').value.trim();
    const description = $('groupDescription').value.trim();
    const moduleCode = ($('groupModule')?.value || '').trim().toUpperCase();
    const maxMembers = parseInt($('groupMaxMembers').value, 10);
    const day = $('groupDay').value;
    const time = $('groupTime').value;
    const venue = $('groupVenue').value.trim();
    const requireApproval = $('groupApproval').checked;

    if (!name || !day || !time || !venue) {
      return showModalError('Please fill in all required fields.');
    }
    if (isNaN(maxMembers) || maxMembers < 2) {
      return showModalError('Max members must be at least 2.');
    }

    const payload = {
      name, description, moduleCode,
      day, time, venue,
      maxMembers, requireApproval
    };

    try {
      const res = await fetch(`${API}/study-groups`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return showModalError(data.message || 'Create failed');

      await loadGroups();
      closeCreateModal();

      filterTabs.forEach(t => t.classList.remove('active'));
      document.querySelector('.filter-tab[data-filter="mine"]')?.classList.add('active');
      currentFilter = 'mine';
      render();
    } catch (err) {
      showModalError(err.message || 'Cannot reach server');
    }
  });
}

function showModalError(msg) {
  if (!modalError) return;
  modalError.textContent = msg;
  modalError.classList.remove('hidden');
}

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
//  Helpers
// ============================================================
function escapeHtml(str) {
  if (!str) return '';
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

function getInitials(name) {
  if (!name) return '?';
  return name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
}

// ============================================================
//  Init
// ============================================================
loadGroups();