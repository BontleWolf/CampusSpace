// ============================================================
//  Staff Modules — view, edit, see details
// ============================================================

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

// ---------- State ----------
let modules = loadModules();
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
//  Storage + mock data
// ============================================================
function loadModules() {
  try {
    const raw = localStorage.getItem('staffModules');
    if (raw) return JSON.parse(raw);
    const mock = getMockModules();
    localStorage.setItem('staffModules', JSON.stringify(mock));
    return mock;
  } catch {
    return [];
  }
}

function saveModules() {
  localStorage.setItem('staffModules', JSON.stringify(modules));
}

function getMockModules() {
  return [
    {
      id: 'm1',
      code: 'CSC301',
      name: 'Programming III',
      credits: 12,
      semester: '2026-S2',
      description: 'Advanced programming concepts including OOP, data structures, and modern design patterns. Includes weekly lab sessions.',
      status: 'active',
    },
    {
      id: 'm2',
      code: 'CSC302',
      name: 'Advanced Programming',
      credits: 12,
      semester: '2026-S2',
      description: 'Deep dive into advanced software engineering: concurrency, patterns, testing, and performance.',
      status: 'active',
    },
    {
      id: 'm3',
      code: 'CSC201',
      name: 'Data Structures',
      credits: 12,
      semester: '2026-S2',
      description: 'Arrays, linked lists, trees, hash maps, and algorithm analysis. Foundation course for the CS stream.',
      status: 'active',
    },
    {
      id: 'm4',
      code: 'CSC202',
      name: 'Web Development',
      credits: 12,
      semester: '2026-S1',
      description: 'HTML, CSS, JavaScript, and modern web frameworks. Covers full-stack basics.',
      status: 'archived',
    },
  ];
}

// ============================================================
//  Render modules
// ============================================================
function renderModules() {
  modulesGrid.innerHTML = '';

  let filtered = modules;

  if (currentFilter !== 'all') {
    filtered = modules.filter(m => m.status === currentFilter);
  }

  modulesCount.textContent = `${filtered.length} module${filtered.length === 1 ? '' : 's'}`;

  if (filtered.length === 0) {
    modulesGrid.classList.add('hidden');
    emptyState.classList.remove('hidden');
    return;
  }

  modulesGrid.classList.remove('hidden');
  emptyState.classList.add('hidden');

  filtered.forEach(mod => {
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
        <span class="module-stat-num">${mod.semester.split('-')[1] || mod.semester}</span>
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

editForm.addEventListener('submit', (e) => {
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

  mod.name = name;
  mod.credits = credits;
  mod.semester = semester;
  mod.description = description;

  saveModules();
  renderModules();
  closeEditModal();
});

// ============================================================
//  Filter tabs
// ============================================================
filterTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    filterTabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    currentFilter = tab.dataset.filter;
    renderModules();
  });
});

// ============================================================
//  Escape key
// ============================================================
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!detailModal.classList.contains('hidden')) closeDetailModal();
  if (!editModal.classList.contains('hidden')) closeEditModal();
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
renderModules();