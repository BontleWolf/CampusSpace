// ============================================================
//  Admin News — create, edit, pin, delete announcements
// ============================================================

function $(id) { return document.getElementById(id); }

// ---------- Element refs ----------
const sidebar = $('sidebar');
const main = $('main');
const toggleBtn = $('sidebarToggle');
const pendingBadge = $('pendingBadge');
const newsList = $('newsList');
const emptyState = $('emptyState');
const newsCount = $('newsCount');
const filterTabs = document.querySelectorAll('.filter-tab');
const searchInput = $('searchInput');

const createBtn = $('createNewsBtn');
const createModal = $('createModal');
const modalTitle = $('modalTitle');
const closeModal = $('closeModal');
const cancelModal = $('cancelModal');
const createForm = $('createForm');
const submitBtn = $('submitBtn');
const modalError = $('modalError');
const charCount = $('charCount');
const newsContent = $('newsContent');

const detailModal = $('detailModal');
const closeDetail = $('closeDetail');
const detailTitle = $('detailTitle');
const detailBody = $('detailBody');
const detailActions = $('detailActions');

// ---------- State ----------
let currentFilter = 'all';
let searchTerm = '';
let editingId = null;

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

// ---------- Current admin ----------
function getCurrentAdmin() {
  try {
    const raw = localStorage.getItem('adminUser');
    if (raw) return JSON.parse(raw);
  } catch {}
  return { firstName: 'Super', lastName: 'Admin', email: 'admin@campusspace.local', role: 'SUPER_ADMIN' };
}

function adminName() {
  const a = getCurrentAdmin();
  return `${a.firstName || 'Admin'} ${a.lastName || ''}`.trim();
}

// ============================================================
//  Data
// ============================================================
function loadNews() {
  try {
    return JSON.parse(localStorage.getItem('campusNews') || '[]');
  } catch { return []; }
}

function saveNews(news) {
  localStorage.setItem('campusNews', JSON.stringify(news));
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

function updatePendingBadge() {
  try {
    const users = JSON.parse(localStorage.getItem('campusUsers') || '[]');
    const pending = users.filter(u => u.status === 'PENDING').length;
    pendingBadge.textContent = pending;
    pendingBadge.setAttribute('data-count', pending);
  } catch {}
}

// ============================================================
//  Custom confirm
// ============================================================
function showConfirm({ title, message, confirmText = 'Delete' }) {
  return new Promise((resolve) => {
    const modal = $('confirmModal');
    $('confirmTitle').textContent = title;
    $('confirmMessage').innerHTML = message;
    $('confirmBtn').textContent = confirmText;

    modal.classList.remove('hidden');

    function cleanup() {
      modal.classList.add('hidden');
      $('confirmBtn').removeEventListener('click', onConfirm);
      $('cancelConfirm').removeEventListener('click', onCancel);
      $('closeConfirm').removeEventListener('click', onCancel);
      modal.removeEventListener('click', onBackdrop);
      document.removeEventListener('keydown', onKey);
    }

    function onConfirm() { cleanup(); resolve(true); }
    function onCancel() { cleanup(); resolve(false); }
    function onBackdrop(e) { if (e.target === modal) { cleanup(); resolve(false); } }
    function onKey(e) { if (e.key === 'Escape') { cleanup(); resolve(false); } }

    $('confirmBtn').addEventListener('click', onConfirm);
    $('cancelConfirm').addEventListener('click', onCancel);
    $('closeConfirm').addEventListener('click', onCancel);
    modal.addEventListener('click', onBackdrop);
    document.addEventListener('keydown', onKey);
  });
}

// ============================================================
//  Render
// ============================================================
function render() {
  newsList.innerHTML = '';
  updatePendingBadge();

  let news = loadNews();

  if (currentFilter === 'pinned') {
    news = news.filter(n => n.pinned);
  } else if (currentFilter === 'mine') {
    news = news.filter(n => n.author === adminName());
  } else if (currentFilter !== 'all') {
    news = news.filter(n => n.category === currentFilter);
  }

  if (searchTerm) {
    const q = searchTerm.toLowerCase();
    news = news.filter(n =>
      (n.title || '').toLowerCase().includes(q) ||
      (n.content || '').toLowerCase().includes(q) ||
      (n.author || '').toLowerCase().includes(q)
    );
  }

  news.sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

  newsCount.textContent = `${news.length} post${news.length === 1 ? '' : 's'}`;

  if (news.length === 0) {
    newsList.classList.add('hidden');
    emptyState.classList.remove('hidden');
    return;
  }

  newsList.classList.remove('hidden');
  emptyState.classList.add('hidden');

  news.forEach(item => {
    newsList.appendChild(createNewsCard(item));
  });
}

function createNewsCard(item) {
  const card = document.createElement('div');
  card.className = 'news-card' + (item.pinned ? ' pinned' : '');

  const initials = getInitials(item.author);
  const timeAgo = formatRelativeTime(item.createdAt);
  const preview = truncate(item.content, 160);

  card.innerHTML = `
    ${item.pinned ? `
      <span class="pin-badge">
        <svg viewBox="0 0 24 24"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
        Pinned
      </span>
    ` : ''}

    <div class="news-avatar">${initials}</div>
    <div class="news-body" data-action="view">
      <div class="news-header">
        <span class="news-author">${escapeHtml(item.author)}</span>
        <span class="news-category-pill cat-${item.category}">${escapeHtml(item.categoryLabel || item.category)}</span>
        <span class="news-time-label">· ${timeAgo}</span>
      </div>
      <div class="news-title">${escapeHtml(item.title)}</div>
      <div class="news-preview">${escapeHtml(preview)}</div>
      <div class="news-footer">
        <span>${formatDate(item.createdAt)}</span>
        <span>Read more →</span>
      </div>
    </div>
    <div class="news-actions">
      <button class="btn-pin-sm" data-action="pin">
        ${item.pinned ? 'Unpin' : 'Pin'}
      </button>
      <button class="btn-edit-sm" data-action="edit">Edit</button>
      <button class="btn-delete-sm" data-action="delete">Delete</button>
    </div>
  `;

  card.querySelector('[data-action="view"]').addEventListener('click', () => openDetail(item.id));
  card.querySelector('[data-action="pin"]').addEventListener('click', () => togglePin(item.id));
  card.querySelector('[data-action="edit"]').addEventListener('click', () => openEdit(item.id));
  card.querySelector('[data-action="delete"]').addEventListener('click', () => deleteNews(item.id));

  return card;
}

// ============================================================
//  Detail modal
// ============================================================
function openDetail(id) {
  const news = loadNews();
  const item = news.find(n => n.id === id);
  if (!item) return;

  detailTitle.textContent = item.categoryLabel || 'Announcement';

  const initials = getInitials(item.author);
  const fullDate = new Date(item.createdAt).toLocaleDateString('en-ZA', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  detailBody.innerHTML = `
    ${item.pinned ? `
      <span class="detail-pinned">
        <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
        Pinned
      </span>
    ` : ''}

    <div class="detail-header">
      <div class="detail-avatar">${initials}</div>
      <div>
        <div class="detail-author">${escapeHtml(item.author)}</div>
        <div class="detail-subtitle">${escapeHtml(item.authorRole || 'Staff')} · ${fullDate}</div>
      </div>
    </div>

    <div class="detail-title-large">${escapeHtml(item.title)}</div>
    <div class="detail-content">${escapeHtml(item.content)}</div>
  `;

  detailActions.innerHTML = `
    <button class="btn-ghost-dark" id="closeDetailBtn">Close</button>
    <button class="btn-pin" id="pinFromDetailBtn">${item.pinned ? 'Unpin' : 'Pin'}</button>
    <button class="btn-edit" id="editFromDetailBtn">Edit</button>
    <button class="btn-danger" id="deleteFromDetailBtn">Delete</button>
  `;

  $('closeDetailBtn').addEventListener('click', closeDetailModal);
  $('pinFromDetailBtn').addEventListener('click', () => {
    closeDetailModal();
    togglePin(id);
  });
  $('editFromDetailBtn').addEventListener('click', () => {
    closeDetailModal();
    openEdit(id);
  });
  $('deleteFromDetailBtn').addEventListener('click', () => {
    closeDetailModal();
    deleteNews(id);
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
//  Pin toggle
// ============================================================
function togglePin(id) {
  const news = loadNews();
  const item = news.find(n => n.id === id);
  if (!item) return;

  item.pinned = !item.pinned;
  saveNews(news);
  logActivity('edit', `${item.pinned ? 'pinned' : 'unpinned'} the news post "${item.title}"`);
  render();
}

// ============================================================
//  Delete
// ============================================================
async function deleteNews(id) {
  const news = loadNews();
  const item = news.find(n => n.id === id);
  if (!item) return;

  const confirmed = await showConfirm({
    title: 'Delete News Post?',
    message: `<strong>"${escapeHtml(item.title)}"</strong> will be permanently removed from all student feeds. This cannot be undone.`,
    confirmText: 'Delete Post',
  });

  if (!confirmed) return;

  saveNews(news.filter(n => n.id !== id));
  logActivity('delete', `deleted the news post "${item.title}"`);
  render();
}

// ============================================================
//  Create / Edit modal
// ============================================================
createBtn.addEventListener('click', () => {
  editingId = null;
  modalTitle.textContent = 'Post News';
  submitBtn.textContent = 'Post News';
  createForm.reset();
  modalError.classList.add('hidden');
  charCount.textContent = '0';
  createModal.classList.remove('hidden');
});

function openEdit(id) {
  const news = loadNews();
  const item = news.find(n => n.id === id);
  if (!item) return;

  editingId = id;
  modalTitle.textContent = 'Edit News';
  submitBtn.textContent = 'Save Changes';

  $('newsTitle').value = item.title;
  $('newsContent').value = item.content;
  $('newsFaculty').value = item.category;
  $('newsPinned').checked = item.pinned;
  charCount.textContent = item.content.length;

  modalError.classList.add('hidden');
  createModal.classList.remove('hidden');
}

function closeCreateModal() {
  createModal.classList.add('hidden');
  editingId = null;
}

closeModal.addEventListener('click', closeCreateModal);
cancelModal.addEventListener('click', closeCreateModal);
createModal.addEventListener('click', (e) => {
  if (e.target === createModal) closeCreateModal();
});

newsContent.addEventListener('input', () => {
  charCount.textContent = newsContent.value.length;
});

createForm.addEventListener('submit', (e) => {
  e.preventDefault();
  modalError.classList.add('hidden');

  const title = $('newsTitle').value.trim();
  const content = $('newsContent').value.trim();
  const faculty = $('newsFaculty').value;
  const pinned = $('newsPinned').checked;

  if (!title || !content || !faculty) {
    modalError.textContent = 'Please fill in all required fields.';
    modalError.classList.remove('hidden');
    return;
  }

  const facultyLabels = {
    ict: 'Faculty of ICT',
    science: 'Faculty of Science',
    engineering: 'Faculty of Engineering',
    humanities: 'Faculty of Humanities',
    management: 'Faculty of Management Sciences',
  };

  const news = loadNews();

  if (editingId) {
    const item = news.find(n => n.id === editingId);
    if (item) {
      item.title = title;
      item.content = content;
      item.category = faculty;
      item.categoryLabel = facultyLabels[faculty];
      item.pinned = pinned;
      logActivity('edit', `edited the news post "${title}"`);
    }
  } else {
    const newItem = {
      id: 'n' + Date.now(),
      title,
      content,
      category: faculty,
      categoryLabel: facultyLabels[faculty],
      author: adminName(),
      authorRole: 'Super Admin',
      pinned,
      createdAt: new Date().toISOString(),
    };
    news.unshift(newItem);
    logActivity('create', `published a new announcement "${title}"`);
  }

  saveNews(news);
  render();
  closeCreateModal();
});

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
//  Escape key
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

function truncate(text, len) {
  if (!text) return '';
  if (text.length <= len) return text;
  return text.slice(0, len).trim() + '…';
}

function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' });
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
  return formatDate(iso);
}

// ============================================================
//  Init
// ============================================================
render();