// ============================================================
//  Admin Content Moderation — posts + listings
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
const contentList = $('contentList') || $('postsList') || $('contentGrid');
const emptyState = $('emptyState');
const searchInput = $('searchInput');
const tabs = document.querySelectorAll('.content-tab');

const detailModal = $('detailModal');
const closeDetail = $('closeDetail');
const detailTitle = $('detailTitle');
const detailBody = $('detailBody');
const detailActions = $('detailActions');

const confirmModal = $('confirmModal');
const confirmTitle = $('confirmTitle');
const confirmMessage = $('confirmMessage');
const confirmBtn = $('confirmBtn');
const cancelConfirm = $('cancelConfirm');
const closeConfirm = $('closeConfirm');

// ---------- State ----------
let posts = [];
let listings = [];
let currentTab = 'posts';
let searchTerm = '';
let pendingDelete = null;
let groups = [];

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
//  Load — posts + listings
// ============================================================
async function loadAll() {
  try {
    const postsRes = await fetch(`${API}/community/posts`, { headers: authHeaders() });
    if (postsRes.status === 401 || postsRes.status === 403) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = 'login.html';
      return;
    }
    if (postsRes.ok) posts = await postsRes.json();

    const listingsRes = await fetch(`${API}/marketplace/listings`, { headers: authHeaders() });
    if (listingsRes.ok) listings = await listingsRes.json();

    const groupsRes = await fetch(`${API}/study-groups`, { headers: authHeaders() });
    if (groupsRes.ok) groups = await groupsRes.json();

    render();
  } catch (err) {
    console.error(err);
    if (contentList) contentList.innerHTML = `<p style="color:#dc2626;padding:20px;">Cannot reach server: ${err.message}</p>`;
  }
}
// ============================================================
//  Render
// ============================================================
function render() {
  if (!contentList) return;
  contentList.innerHTML = '';

  if (currentTab === 'posts') {
    let filtered = posts;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      filtered = filtered.filter(p =>
        (p.content || '').toLowerCase().includes(q) ||
        (p.authorName || '').toLowerCase().includes(q)
      );
    }
    if (filtered.length === 0) {
      if (emptyState) emptyState.classList.remove('hidden');
      return;
    }
    if (emptyState) emptyState.classList.add('hidden');
    filtered.forEach(p => contentList.appendChild(createPostCard(p)));
  } else if (currentTab === 'listings') {
    let filtered = listings;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      filtered = filtered.filter(l =>
        (l.title || '').toLowerCase().includes(q) ||
        (l.sellerName || '').toLowerCase().includes(q)
      );
    }
    if (filtered.length === 0) {
      if (emptyState) emptyState.classList.remove('hidden');
      return;
    }
    if (emptyState) emptyState.classList.add('hidden');
    filtered.forEach(l => contentList.appendChild(createListingCard(l)));
  } else if (currentTab === 'groups') {
  let filtered = groups;
  if (searchTerm) {
    const q = searchTerm.toLowerCase();
    filtered = filtered.filter(g =>
      (g.name || '').toLowerCase().includes(q) ||
      (g.moduleCode || '').toLowerCase().includes(q)
    );
  }
  if (filtered.length === 0) {
    if (emptyState) emptyState.classList.remove('hidden');
    return;
  }
  if (emptyState) emptyState.classList.add('hidden');
  filtered.forEach(g => contentList.appendChild(createGroupCard(g)));
} else {
  contentList.innerHTML = `<p style="padding:20px;color:var(--ink-dim);">Nothing to show.</p>`;
}
}


// ============================================================
//  Post card
// ============================================================
function createPostCard(post) {
  const card = document.createElement('div');
  card.className = 'content-card';
  const initials = getInitials(post.authorName || 'User');
  const isOfficial = (post.authorRole || '').toUpperCase() === 'STAFF' || (post.authorRole || '').toUpperCase() === 'ADMIN';
  const catLabel = (post.category || 'GENERAL').replace('_', ' ');

  card.innerHTML = `
    <div class="content-avatar" style="${isOfficial ? 'background:linear-gradient(135deg,#7C3AED,#6D28D9);' : ''}">${initials}</div>
    <div class="content-body" data-action="view">
      <div class="content-header">
        <span class="content-author">${escapeHtml(post.authorName || 'User')}</span>
        <span class="content-category-pill cat-general">${catLabel}</span>
        <span class="content-time">· ${formatRelativeTime(post.createdAt)}</span>
      </div>
      <p class="content-preview">${escapeHtml(post.content)}</p>
      <div class="content-meta-line">
        <span>❤️ ${post.likeCount || 0} likes</span>
        <span>💬 ${post.commentCount || 0} comments</span>
      </div>
    </div>
    <div class="content-actions">
      <button class="btn-delete-sm" data-action="delete">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="3 6 5 6 21 6"/>
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>
        </svg>
        Delete
      </button>
    </div>
  `;

  card.querySelector('[data-action="view"]').addEventListener('click', () => openDetail(post));
  card.querySelector('[data-action="delete"]').addEventListener('click', (e) => {
    e.stopPropagation();
    confirmDelete(post);
  });

  return card;
}

// ============================================================
//  Listing card
// ============================================================
function createListingCard(listing) {
  const card = document.createElement('div');
  card.className = 'content-card';
  const initials = getInitials(listing.sellerName || 'Seller');

  card.innerHTML = `
    <div class="content-avatar" style="background:linear-gradient(135deg,#7C3AED,#6D28D9);">${initials}</div>
    <div class="content-body">
      <div class="content-header">
        <span class="content-author">${escapeHtml(listing.sellerName || 'Seller')}</span>
        <span class="content-category-pill cat-general">${listing.category || 'Other'}</span>
        <span class="content-time">· ${formatRelativeTime(listing.createdAt)}</span>
      </div>
      <div class="content-title">${escapeHtml(listing.title)} — R${listing.price || 0}</div>
      <p class="content-preview">${escapeHtml(listing.description || '')}</p>
      <div class="content-meta-line">
        ${listing.sold ? '<span>🔴 Sold</span>' : '<span>🟢 Available</span>'}
      </div>
    </div>
    <div class="content-actions">
      <button class="btn-delete-sm" data-action="delete-listing">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="3 6 5 6 21 6"/>
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>
        </svg>
        Delete
      </button>
    </div>
  `;

  card.querySelector('[data-action="delete-listing"]').addEventListener('click', (e) => {
    e.stopPropagation();
    if (confirm(`Delete listing "${listing.title}"?`)) {
      deleteListing(listing.id);
    }
  });

  return card;
}

function createGroupCard(group) {
  const card = document.createElement('div');
  card.className = 'content-card';
  const initials = getInitials(group.name || 'Group');

  card.innerHTML = `
    <div class="content-avatar" style="background:linear-gradient(135deg,#16A34A,#15803D);">${initials}</div>
    <div class="content-body">
      <div class="content-header">
        <span class="content-author">${escapeHtml(group.name)}</span>
        <span class="content-category-pill cat-general">${escapeHtml(group.moduleCode || 'General')}</span>
        <span class="content-time">· ${formatRelativeTime(group.createdAt)}</span>
      </div>
      <p class="content-preview">${escapeHtml(group.description || '')}</p>
      <div class="content-meta-line">
        <span>👥 ${group.memberCount}/${group.maxMembers} members</span>
        <span>📅 ${escapeHtml(group.day || '—')} · ${escapeHtml(group.time || '—')}</span>
      </div>
    </div>
    <div class="content-actions">
      <button class="btn-delete-sm" data-action="delete-group" data-id="${group.id}">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="3 6 5 6 21 6"/>
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>
        </svg>
        Delete
      </button>
    </div>
  `;

  card.querySelector('[data-action="delete-group"]').addEventListener('click', async (e) => {
    e.stopPropagation();
    if (!confirm(`Delete group "${group.name}"?`)) return;
    try {
      const res = await fetch(`${API}/study-groups/${group.id}`, {
        method: 'DELETE',
        headers: authHeaders()
      });
      if (!res.ok) throw new Error('Delete failed');
      await loadAll();
    } catch (err) {
      alert('Error: ' + err.message);
    }
  });

  return card;
}

async function deleteListing(id) {
  try {
    const res = await fetch(`${API}/marketplace/listings/${id}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    if (!res.ok) throw new Error('Delete failed');
    await loadAll();
  } catch (err) {
    alert('Error: ' + err.message);
  }
}

// ============================================================
//  Post detail modal
// ============================================================
function openDetail(post) {
  if (!detailModal) return;
  detailTitle.textContent = 'Community Post';
  detailBody.innerHTML = `
    <div class="detail-header">
      <div class="detail-avatar">${getInitials(post.authorName || 'User')}</div>
      <div>
        <div class="detail-author">${escapeHtml(post.authorName || 'User')}</div>
        <div class="detail-subtitle">${post.authorRole || 'STUDENT'} · ${formatRelativeTime(post.createdAt)}</div>
      </div>
    </div>
    <p class="detail-content" style="white-space:pre-wrap;">${escapeHtml(post.content)}</p>
    <div class="detail-info-list">
      <div class="detail-row"><strong>Category:</strong> ${(post.category || 'GENERAL').replace('_',' ')}</div>
      <div class="detail-row"><strong>Likes:</strong> ${post.likeCount || 0}</div>
      <div class="detail-row"><strong>Comments:</strong> ${post.commentCount || 0}</div>
    </div>
  `;
  detailActions.innerHTML = `<button class="btn-danger" id="delFromDetail">Delete Post</button>`;
  document.getElementById('delFromDetail').addEventListener('click', () => {
    detailModal.classList.add('hidden');
    confirmDelete(post);
  });
  detailModal.classList.remove('hidden');
}

if (closeDetail) closeDetail.addEventListener('click', () => detailModal.classList.add('hidden'));
if (detailModal) detailModal.addEventListener('click', (e) => {
  if (e.target === detailModal) detailModal.classList.add('hidden');
});

// ============================================================
//  Delete confirm
// ============================================================
function confirmDelete(post) {
  pendingDelete = post;
  if (confirmTitle) confirmTitle.textContent = 'Delete Post';
  if (confirmMessage) confirmMessage.innerHTML = `Delete <strong>${escapeHtml(post.authorName || 'this')}'s</strong> post? This cannot be undone.`;
  if (confirmModal) confirmModal.classList.remove('hidden');
}

if (cancelConfirm) cancelConfirm.addEventListener('click', () => confirmModal.classList.add('hidden'));
if (closeConfirm) closeConfirm.addEventListener('click', () => confirmModal.classList.add('hidden'));
if (confirmModal) confirmModal.addEventListener('click', (e) => {
  if (e.target === confirmModal) confirmModal.classList.add('hidden');
});

if (confirmBtn) {
  confirmBtn.addEventListener('click', async () => {
    if (!pendingDelete) return;
    try {
      const res = await fetch(`${API}/community/posts/${pendingDelete.id}`, {
        method: 'DELETE',
        headers: authHeaders()
      });
      if (!res.ok) throw new Error('Delete failed');
      confirmModal.classList.add('hidden');
      pendingDelete = null;
      await loadAll();
    } catch (err) {
      alert('Error: ' + err.message);
    }
  });
}

// ============================================================
//  Tabs + search
// ============================================================
tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    tabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    currentTab = tab.dataset.tab;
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
  return new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' });
}

// ============================================================
//  Init
// ============================================================
loadAll();