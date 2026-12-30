// ============================================================
//  Staff Modules — view, edit, add (API-backed)
// ============================================================

// ---------- API config ----------
const API = 'http://localhost:8080/api';

function authHeaders() {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` })
  };
}

function handleAuthFailure(res) {
  if (res.status === 401 || res.status === 403) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'login.html';
    return true;
  }
  return false;
}

// ---------- Element refs ----------
const sidebar = document.getElementById('sidebar');
const main = document.getElementById('main');
const toggleBtn = document.getElementById('sidebarToggle');
const logoutBtn = document.getElementById('logoutBtn');
const modulesGrid = document.getElementById('modulesGrid');
const emptyState = document.getElementById('emptyState');
const modulesCount = document.getElementById('modulesCount');
const filterTabs = document.querySelectorAll('.filter-tab');

const detailModal = document.getElementById('detailModal');
const closeDetail = document.getElementById('closeDetail');
const detailTitle = document.getElementById('detailTitle');
const detailBody = document.getElementById('detailBody');
const detailActions = document.getElementById('detailActions');

const editModal = document.getElementById('editModal');
const closeEdit = document.getElementById('closeEdit');
const cancelEdit = document.getElementById('cancelEdit');
const editForm = document.getElementById('editForm');
const editError = document.getElementById('editError');

// Add-module refs
const addModal = document.getElementById('addModal');
const addBtn = document.getElementById('addModuleBtn');
const closeAdd = document.getElementById('closeAdd');
const cancelAdd = document.getElementById('cancelAdd');
const addForm = document.getElementById('addForm');
const addError = document.getElementById('addError');

// ---------- State ----------
let modules = [];
let currentFilter = 'active';
let selectedModuleId = null;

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
//  Load modules from backend
// ============================================================
async function loadModules() {
  const params = new URLSearchParams();
  if (currentFilter !== 'all') params.set('status', currentFilter);

  try {
    const res = await fetch(`${API}/staff/modules?${params}`, { headers: authHeaders() });
    if (handleAuthFailure(res)) return;
    if (!res.ok) throw new Error('Failed to load modules');

    modules = await res.json();
    renderModules();
  } catch (err) {
    console.error(err);
    modulesGrid.innerHTML = `
      <p style="color:#dc2626;padding:20px;grid-column:1/-1;">
        Cannot reach server: ${escapeHtml(err.message)}
      </p>`;
    modulesCount.textContent = '0 modules';
  }
}

// ============================================================
//  Render modules
// ============================================================
function renderModules() {
  modulesGrid.innerHTML = '';

  modulesCount.textContent = `${modules.length} module${modules.length === 1 ? '' : 's'}`;

  if (modules.length === 0) {
    modulesGrid.classList.add('hidden');
    emptyState.classList.remove('hidden');
    return;
  }

  modulesGrid.classList.remove('hidden');
  emptyState.classList.add('hidden');

  modules.forEach(mod => {
    modulesGrid.appendChild(createModuleCard(mod));
  });
}

function createModuleCard(mod) {
  const card = document.createElement('div');
  card.className = 'module-card' + (mod.status === 'archived' ? ' archived' : '');

  card.innerHTML = `
    <div class="module-top">
      <span class="module-code-big">${escapeHtml(mod.code)}</span>
      <span class="status-badge ${mod.status}">${mod.status}</span>
    </div>

    <div>
      <div class="module-name">${escapeHtml(mod.name)}</div>
      <div class="module-desc">${escapeHtml(mod.description || '')}</div>
    </div>

    <div class="module-stats">
      <div class="module-stat">
        <span class="module-stat-num">${mod.credits}</span>
        <span class="module-stat-lbl">Credits</span>
      </div>
      <div class="module-stat">
        <span class="module-stat-num">${escapeHtml(String(mod.semester).split('-')[1] || mod.semester)}</span>
        <span class="module-stat-lbl">Semester</span>
      </div>
      <div class="module-stat">
        <span class="module-stat-num">${mod.status === 'active' ? '✓' : '×'}</span>
        <span class="module-stat-lbl">Status</span>
      </div>
    </div>

    <div class="module-footer">
      <span>Click to view details</span>
      <svg class="module-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="9 18 15 12 9 6"/>
      </svg>
    </div>
  `;

  card.addEventListener('click', () => openDetail(mod.id));
  return card;
}

// ============================================================
//  Detail modal
// ============================================================
function openDetail(id) {
  const mod = modules.find(m => m.id === id);
  if (!mod) return;

  selectedModuleId = id;
  detailTitle.textContent = `${mod.code} — ${mod.name}`;

  detailBody.innerHTML = `
    <div class="detail-header">
      <div class="detail-icon">${escapeHtml(mod.code.substring(0, 3))}</div>
      <div class="detail-info">
        <div class="detail-code">${escapeHtml(mod.code)}</div>
        <div class="detail-name">${escapeHtml(mod.name)}</div>
      </div>
    </div>

    <p class="detail-desc">${escapeHtml(mod.description || 'No description provided.')}</p>

    <div class="detail-stats">
      <div class="detail-stat">
        <span class="detail-stat-num">${mod.credits}</span>
        <span class="detail-stat-lbl">Credits</span>
      </div>
      <div class="detail-stat">
        <span class="detail-stat-num">${escapeHtml(mod.semester)}</span>
        <span class="detail-stat-lbl">Semester</span>
      </div>
      <div class="detail-stat">
        <span class="detail-stat-num">${mod.status === 'active' ? 'Active' : 'Archived'}</span>
        <span class="detail-stat-lbl">Status</span>
      </div>
    </div>
  `;

  detailActions.innerHTML = `
    <button class="btn-ghost-dark" id="closeDetailBtn">Close</button>
    <button class="btn-edit" id="editModuleBtn">Edit Module</button>
  `;

  document.getElementById('closeDetailBtn').addEventListener('click', closeDetailModal);
  document.getElementById('editModuleBtn').addEventListener('click', () => {
    closeDetailModal();
    openEdit(mod.id);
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
//  Edit modal
// ============================================================
function openEdit(id) {
  const mod = modules.find(m => m.id === id);
  if (!mod) return;

  selectedModuleId = id;

  document.getElementById('editCode').value = mod.code;
  document.getElementById('editName').value = mod.name;
  document.getElementById('editCredits').value = mod.credits;
  document.getElementById('editSemester').value = mod.semester;
  document.getElementById('editDescription').value = mod.description || '';

  editError.classList.add('hidden');
  editModal.classList.remove('hidden');
}

function closeEditModal() {
  editModal.classList.add('hidden');
  selectedModuleId = null;
}

closeEdit.addEventListener('click', closeEditModal);
cancelEdit.addEventListener('click', closeEditModal);
editModal.addEventListener('click', (e) => {
  if (e.target === editModal) closeEditModal();
});

editForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  editError.classList.add('hidden');

  const name = document.getElementById('editName').value.trim();
  const credits = parseInt(document.getElementById('editCredits').value, 10);
  const semester = document.getElementById('editSemester').value.trim();
  const description = document.getElementById('editDescription').value.trim();

  if (!name || !semester) {
    editError.textContent = 'Name and semester are required.';
    editError.classList.remove('hidden');
    return;
  }

  if (isNaN(credits) || credits < 1) {
    editError.textContent = 'Credits must be at least 1.';
    editError.classList.remove('hidden');
    return;
  }

  const mod = modules.find(m => m.id === selectedModuleId);
  if (!mod) return;

  try {
    const res = await fetch(`${API}/staff/modules/${mod.id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify({ name, credits, semester, description }),
    });

    if (handleAuthFailure(res)) return;

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.message || 'Failed to save changes');
    }

    const updated = await res.json();

    const idx = modules.findIndex(m => m.id === updated.id);
    if (idx >= 0) modules[idx] = updated;

    closeEditModal();
    loadModules();
  } catch (err) {
    editError.textContent = err.message;
    editError.classList.remove('hidden');
  }
});

// ============================================================
//  Add modal
// ============================================================
function openAddModal() {
  addForm.reset();
  document.getElementById('addCredits').value = 12;
  addError.classList.add('hidden');
  addModal.classList.remove('hidden');
  document.getElementById('addCode').focus();
}

function closeAddModal() {
  addModal.classList.add('hidden');
}

addBtn.addEventListener('click', openAddModal);
closeAdd.addEventListener('click', closeAddModal);
cancelAdd.addEventListener('click', closeAddModal);
addModal.addEventListener('click', (e) => {
  if (e.target === addModal) closeAddModal();
});

addForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  addError.classList.add('hidden');

  const code = document.getElementById('addCode').value.trim();
  const name = document.getElementById('addName').value.trim();
  const credits = parseInt(document.getElementById('addCredits').value, 10);
  const semester = document.getElementById('addSemester').value.trim();
  const description = document.getElementById('addDescription').value.trim();

  if (!code || !name || !semester) {
    addError.textContent = 'Code, name, and semester are required.';
    addError.classList.remove('hidden');
    return;
  }

  if (isNaN(credits) || credits < 1) {
    addError.textContent = 'Credits must be at least 1.';
    addError.classList.remove('hidden');
    return;
  }

  try {
    const res = await fetch(`${API}/staff/modules`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ code, name, credits, semester, description }),
    });

    if (handleAuthFailure(res)) return;

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.message || 'Failed to create module');
    }

    closeAddModal();

    // New modules are active — switch to Active tab so it's visible
    if (currentFilter === 'archived') {
      currentFilter = 'active';
      filterTabs.forEach(t => {
        t.classList.toggle('active', t.dataset.filter === 'active');
      });
    }

    loadModules();
  } catch (err) {
    addError.textContent = err.message;
    addError.classList.remove('hidden');
  }
});

// ============================================================
//  Filter tabs
// ============================================================
filterTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    filterTabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    currentFilter = tab.dataset.filter;
    loadModules();
  });
});

// ============================================================
//  Escape key
// ============================================================
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!detailModal.classList.contains('hidden')) closeDetailModal();
  if (!editModal.classList.contains('hidden')) closeEditModal();
  if (!addModal.classList.contains('hidden')) closeAddModal();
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

// ============================================================
//  Init
// ============================================================
loadModules();