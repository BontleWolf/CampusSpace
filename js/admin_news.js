// ============================================================
//  Admin News — real backend and admin since they have the same permissions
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
const logoutBtn = $('logoutBtn');
const newsGrid = $('newsGrid') || $('newsList');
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
let news = [];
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

if (logoutBtn) {
  logoutBtn.addEventListener('click', () => {
    if (!confirm('Log out?')) return;
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'login.html';
  });
}

// ============================================================
//  Load news
// ============================================================
async function loadNews() {
  try {
    const res = await fetch(`${API}/news`, { headers: authHeaders() });
    if (res.status === 401 || res.status === 403) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = 'login.html';
      return;
    }
    if (!res.ok) throw new Error('Failed to load news');
    news = await res.json();
    render();
  } catch (err) {
    console.error(err);
    if (newsGrid) newsGrid.innerHTML = `<p style="color:#dc2626;padding:20px;">Cannot reach server: ${err.message}</p>`;
  }
}

// ============================================================
//  Render
// ============================================================
function render() {
  if (!newsGrid) return;
  newsGrid.innerHTML = '';

  let filtered = news;

  if (currentFilter === 'pinned') {
    filtered = news.filter(n => n.pinned);
  } else if (currentFilter === 'mine') {
    const uid = JSON.parse(localStorage.getItem('user') || '{}').userId;
    filtered = news.filter(n => n.authorId === uid);
  } else if (currentFilter !== 'all') {
    filtered = news.filter(n => (n.category || '').toLowerCase() === currentFilter);
  }

  if (searchTerm) {
    const q = searchTerm.toLowerCase();
    filtered = filtered.filter(n =>
      (n.title || '').toLowerCase().includes(q) ||
      (n.content || '').toLowerCase().includes(q)
    );
  }

  if (newsCount) newsCount.textContent = `${filtered.length} post${filtered.length === 1 ? '' : 's'}`;

  if (filtered.length === 0) {
    if (emptyState) emptyState.classList.remove('hidden');
    return;
  }

  if (emptyState) emptyState.classList.add('hidden');

  filtered.forEach(item => {
    newsGrid.appendChild(createCard(item));
  });
}

function createCard(item) {
  const card = document.createElement('div');
  const uid = JSON.parse(localStorage.getItem('user') || '{}').userId;
  const isOwn = item.authorId === uid;
  card.className = 'news-card' + (item.pinned ? ' pinned' : '') + (isOwn ? ' own-post' : '');

  const initials = getInitials(item.authorName || 'Staff');
  const timeAgo = formatRelativeTime(item.createdAt);
  const preview = truncate(item.content, 160);
  const cat = (item.category || 'general').toLowerCase();

  card.innerHTML = `
    ${item.pinned ? `
      <span class="pin-badge">
        <svg viewBox="0 0 24 24"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
        Pinned
      </span>
    ` : ''}
    <div class="news-meta-top">
      <div class="news-avatar">${initials}</div>
      <div class="news-author">
        <span class="news-author-name">${escapeHtml(item.authorName || 'Staff')}</span>
        <span class="news-author-sub">Staff · ${timeAgo}</span>
      </div>
    </div>
    <span class="news-category cat-${cat}">${item.category || 'General'}</span>
    <h3 class="news-title">${escapeHtml(item.title)}</h3>
    <p class="news-preview">${escapeHtml(preview)}</p>
    <div class="news-footer">
      <span>${formatDate(item.createdAt)}</span>
      <span class="read-more">Read more →</span>
    </div>
  `;

  card.addEventListener('click', () => openDetail(item));
  return card;
}

// ============================================================
//  Detail modal
// ============================================================
function openDetail(item) {
  if (!detailModal) return;

  detailTitle.textContent = item.category || 'Announcement';
  const fullDate = new Date(item.createdAt).toLocaleDateString('en-ZA', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  detailBody.innerHTML = `
    ${item.pinned ? `<span class="detail-pinned">📌 Pinned</span>` : ''}
    <div class="detail-header">
      <div class="detail-avatar">${getInitials(item.authorName || 'Staff')}</div>
      <div>
        <div class="detail-author">${escapeHtml(item.authorName || 'Staff')}</div>
        <div class="detail-subtitle">Staff · ${fullDate}</div>
      </div>
    </div>
    <div class="detail-title-large">${escapeHtml(item.title)}</div>
    <div class="detail-content">${escapeHtml(item.content)}</div>
  `;

  const uid = JSON.parse(localStorage.getItem('user') || '{}').userId;
  const isOwn = item.authorId === uid;

  detailActions.innerHTML = `
    <button class="btn-ghost-dark" id="dClose">Close</button>
    ${isOwn ? `
      <button class="btn-pin" id="dPin">${item.pinned ? 'Unpin' : 'Pin'}</button>
      <button class="btn-edit" id="dEdit">Edit</button>
      <button class="btn-danger" id="dDel">Delete</button>
    ` : ''}
  `;

  document.getElementById('dClose').addEventListener('click', () => detailModal.classList.add('hidden'));
  if (isOwn) {
    document.getElementById('dPin').addEventListener('click', () => togglePin(item.id));
    document.getElementById('dEdit').addEventListener('click', () => openEdit(item.id));
    document.getElementById('dDel').addEventListener('click', () => deleteNews(item.id));
  }

  detailModal.classList.remove('hidden');
}

if (closeDetail) closeDetail.addEventListener('click', () => detailModal.classList.add('hidden'));
if (detailModal) detailModal.addEventListener('click', (e) => {
  if (e.target === detailModal) detailModal.classList.add('hidden');
});

// ============================================================
//  Create / Edit
// ============================================================
if (createBtn) {
  createBtn.addEventListener('click', () => {
    editingId = null;
    if (modalTitle) modalTitle.textContent = 'Post News';
    if (submitBtn) submitBtn.textContent = 'Post News';
    createForm.reset();
    if (modalError) modalError.classList.add('hidden');
    if (charCount) charCount.textContent = '0';
    createModal.classList.remove('hidden');
  });
}

function openEdit(id) {
  const item = news.find(n => n.id === id);
  if (!item) return;

  editingId = id;
  if (modalTitle) modalTitle.textContent = 'Edit News';
  if (submitBtn) submitBtn.textContent = 'Save Changes';

  $('newsTitle').value = item.title;
  $('newsContent').value = item.content;
  $('newsFaculty').value = (item.category || '').toLowerCase();
  $('newsPinned').checked = item.pinned;
  if (charCount) charCount.textContent = item.content.length;

  if (modalError) modalError.classList.add('hidden');
  if (detailModal) detailModal.classList.add('hidden');
  createModal.classList.remove('hidden');
}

function closeCreateModal() {
  if (createModal) createModal.classList.add('hidden');
  editingId = null;
}

if (closeModal) closeModal.addEventListener('click', closeCreateModal);
if (cancelModal) cancelModal.addEventListener('click', closeCreateModal);
if (createModal) createModal.addEventListener('click', (e) => {
  if (e.target === createModal) closeCreateModal();
});

if (newsContent) {
  newsContent.addEventListener('input', () => {
    if (charCount) charCount.textContent = newsContent.value.length;
  });
}

if (createForm) {
  createForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (modalError) modalError.classList.add('hidden');

    const title = $('newsTitle').value.trim();
    const content = $('newsContent').value.trim();
    const category = $('newsFaculty').value;
    const pinned = $('newsPinned').checked;

    if (!title || !content || !category) {
      return showModalError('Please fill in all required fields.');
    }

    const payload = {
      title,
      content,
      category: category.toUpperCase(),
      pinned
    };

    try {
      const url = editingId ? `${API}/news/${editingId}` : `${API}/news`;
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return showModalError(data.message || 'Save failed');
      }
      await loadNews();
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
//  Pin / Delete
// ============================================================
async function togglePin(id) {
  try {
    const res = await fetch(`${API}/news/${id}/pin`, {
      method: 'POST',
      headers: authHeaders()
    });
    if (!res.ok) throw new Error('Pin failed');
    await loadNews();
    if (detailModal) detailModal.classList.add('hidden');
  } catch (err) {
    alert('Error: ' + err.message);
  }
}

async function deleteNews(id) {
  if (!confirm('Delete this post?')) return;
  try {
    const res = await fetch(`${API}/news/${id}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    if (!res.ok) throw new Error('Delete failed');
    await loadNews();
    if (detailModal) detailModal.classList.add('hidden');
  } catch (err) {
    alert('Error: ' + err.message);
  }
}

// ============================================================
//  Filters + search
// ============================================================
filterTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    filterTabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    currentFilter = tab.dataset.filter;
    render();
  });
});

if (searchInput) {
  let t;
  searchInput.addEventListener('input', () => {
    clearTimeout(t);
    t = setTimeout(() => {
      searchTerm = searchInput.value.trim();
      render();
    }, 200);
  });
}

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
  const m = Math.floor(diffMs / 60000);
  const h = Math.floor(diffMs / 3600000);
  const d = Math.floor(diffMs / 86400000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  if (h < 24) return `${h}h ago`;
  if (d === 1) return 'yesterday';
  if (d < 7) return `${d}d ago`;
  return formatDate(iso);
}

// ============================================================
//  Init
// ============================================================
loadNews();