// ============================================================
//  Admin Content — moderate posts, listings, study groups
// ============================================================

// ---------- Element refs ----------
const sidebar = document.getElementById('sidebar');
const main = document.getElementById('main');
const toggleBtn = document.getElementById('sidebarToggle');
const pendingBadge = document.getElementById('pendingBadge');

const contentTabs = document.querySelectorAll('.content-tab');
const postsTabCount = document.getElementById('postsTabCount');
const listingsTabCount = document.getElementById('listingsTabCount');
const groupsTabCount = document.getElementById('groupsTabCount');

const searchInput = document.getElementById('searchInput');
const categoryFilter = document.getElementById('categoryFilter');
const contentList = document.getElementById('contentList');
const emptyState = document.getElementById('emptyState');

const detailModal = document.getElementById('detailModal');
const closeDetail = document.getElementById('closeDetail');
const detailTitle = document.getElementById('detailTitle');
const detailBody = document.getElementById('detailBody');
const detailActions = document.getElementById('detailActions');

// ---------- State ----------
let currentTab = 'posts';
let searchTerm = '';
let categoryValue = 'all';
let detailTarget = null;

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
function loadPosts() {
  try {
    return JSON.parse(localStorage.getItem('campusPosts') || '[]');
  } catch { return []; }
}

function loadListings() {
  try {
    return JSON.parse(localStorage.getItem('campusListings') || '[]');
  } catch { return []; }
}

function loadGroups() {
  try {
    return JSON.parse(localStorage.getItem('campusStudyGroups') || '[]');
  } catch { return []; }
}

function savePosts(posts) {
  localStorage.setItem('campusPosts', JSON.stringify(posts));
}

function saveListings(listings) {
  localStorage.setItem('campusListings', JSON.stringify(listings));
}

function saveGroups(groups) {
  localStorage.setItem('campusStudyGroups', JSON.stringify(groups));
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

// ============================================================
//  Custom confirm helper
// ============================================================
function showConfirm({ title, message, confirmText = 'Delete' }) {
  return new Promise((resolve) => {
    const modal = document.getElementById('confirmModal');
    const titleEl = document.getElementById('confirmTitle');
    const messageEl = document.getElementById('confirmMessage');
    const confirmBtn = document.getElementById('confirmBtn');
    const cancelBtn = document.getElementById('cancelConfirm');
    const closeBtn = document.getElementById('closeConfirm');

    titleEl.textContent = title;
    messageEl.innerHTML = message;
    confirmBtn.textContent = confirmText;

    modal.classList.remove('hidden');

    function cleanup() {
      modal.classList.add('hidden');
      confirmBtn.removeEventListener('click', onConfirm);
      cancelBtn.removeEventListener('click', onCancel);
      closeBtn.removeEventListener('click', onCancel);
      modal.removeEventListener('click', onBackdrop);
      document.removeEventListener('keydown', onKey);
    }

    function onConfirm() { cleanup(); resolve(true); }
    function onCancel() { cleanup(); resolve(false); }
    function onBackdrop(e) { if (e.target === modal) { cleanup(); resolve(false); } }
    function onKey(e) { if (e.key === 'Escape') { cleanup(); resolve(false); } }

    confirmBtn.addEventListener('click', onConfirm);
    cancelBtn.addEventListener('click', onCancel);
    closeBtn.addEventListener('click', onCancel);
    modal.addEventListener('click', onBackdrop);
    document.addEventListener('keydown', onKey);
  });
}

// ============================================================
//  Update counts
// ============================================================
function updateCounts() {
  const posts = loadPosts();
  const listings = loadListings();
  const groups = loadGroups();

  postsTabCount.textContent = posts.length;
  listingsTabCount.textContent = listings.length;
  groupsTabCount.textContent = groups.length;

  // Update pending badge in sidebar
  try {
    const users = JSON.parse(localStorage.getItem('campusUsers') || '[]');
    const pending = users.filter(u => u.status === 'PENDING').length;
    pendingBadge.textContent = pending;
    pendingBadge.setAttribute('data-count', pending);
  } catch {}
}

// ============================================================
//  Update category filter options per tab
// ============================================================
function updateCategoryFilter() {
  const options = {
    posts: [
      { value: 'all', label: 'All' },
      { value: 'general', label: 'General' },
      { value: 'question', label: 'Questions' },
      { value: 'study-tip', label: 'Study Tips' },
      { value: 'announcement', label: 'Announcements' },
    ],
    listings: [
      { value: 'all', label: 'All' },
      { value: 'textbooks', label: 'Textbooks' },
      { value: 'electronics', label: 'Electronics' },
      { value: 'furniture', label: 'Furniture' },
      { value: 'clothing', label: 'Clothing' },
      { value: 'services', label: 'Services' },
      { value: 'other', label: 'Other' },
    ],
    groups: [
      { value: 'all', label: 'All' },
    ],
  };

  const list = options[currentTab] || options.posts;
  categoryFilter.innerHTML = list
    .map(o => `<option value="${o.value}">${o.label}</option>`)
    .join('');
  categoryValue = 'all';
}

// ============================================================
//  Render list
// ============================================================
function render() {
  contentList.innerHTML = '';
  updateCounts();

  let items = [];

  if (currentTab === 'posts') {
    items = loadPosts();
    if (categoryValue !== 'all') {
      items = items.filter(p => p.category === categoryValue);
    }
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      items = items.filter(p =>
        (p.content || '').toLowerCase().includes(q) ||
        (p.author || '').toLowerCase().includes(q)
      );
    }
    items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  } else if (currentTab === 'listings') {
    items = loadListings();
    if (categoryValue !== 'all') {
      items = items.filter(l => l.category === categoryValue);
    }
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      items = items.filter(l =>
        (l.title || '').toLowerCase().includes(q) ||
        (l.description || '').toLowerCase().includes(q) ||
        (l.seller || '').toLowerCase().includes(q)
      );
    }
    items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  } else {
    items = loadGroups();
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      items = items.filter(g =>
        (g.name || '').toLowerCase().includes(q) ||
        (g.description || '').toLowerCase().includes(q) ||
        (g.module || '').toLowerCase().includes(q)
      );
    }
    items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  if (items.length === 0) {
    contentList.classList.add('hidden');
    emptyState.classList.remove('hidden');
    return;
  }

  contentList.classList.remove('hidden');
  emptyState.classList.add('hidden');

  items.forEach(item => {
    contentList.appendChild(createContentCard(item, currentTab));
  });
}

// ============================================================
//  Create content card
// ============================================================
function createContentCard(item, type) {
  const card = document.createElement('div');
  card.className = 'content-card';

  if (type === 'posts') {
    const initials = getInitials(item.author);
    const timeAgo = formatRelativeTime(item.createdAt);
    const catLabel = {
      general: 'General',
      question: 'Question',
      'study-tip': 'Study Tip',
      announcement: 'Announcement',
    }[item.category] || item.category;

    card.innerHTML = `
      <div class="content-avatar">${initials}</div>
      <div class="content-body" data-action="view">
        <div class="content-header">
          <span class="content-author">${escapeHtml(item.author)}</span>
          <span class="content-category-pill cat-${item.category}">${catLabel}</span>
          <span class="content-time">· ${timeAgo}</span>
        </div>
        <p class="content-preview">${escapeHtml(item.content)}</p>
        <div class="content-meta-line">
          <span>❤️ ${item.likes?.length || 0} likes</span>
          <span>💬 ${item.comments?.length || 0} comments</span>
        </div>
      </div>
      <div class="content-actions">
        <button class="btn-delete-sm" data-action="delete">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
          </svg>
          Delete
        </button>
      </div>
    `;
  } else if (type === 'listings') {
    const initials = getInitials(item.seller);
    const timeAgo = formatRelativeTime(item.createdAt);
    const catLabel = item.category.charAt(0).toUpperCase() + item.category.slice(1);

    card.innerHTML = `
      <div class="content-avatar" style="background: linear-gradient(135deg, #7C3AED, #6D28D9); box-shadow: 0 3px 10px rgba(124, 58, 237, 0.3);">${initials}</div>
      <div class="content-body" data-action="view">
        <div class="content-header">
          <span class="content-author">${escapeHtml(item.seller)}</span>
          <span class="content-category-pill cat-${item.category}">${catLabel}</span>
          <span class="content-time">· ${timeAgo}</span>
        </div>
        <div class="content-title">${escapeHtml(item.title)} — R${item.price}</div>
        <p class="content-preview">${escapeHtml(item.description || '')}</p>
        <div class="content-meta-line">
          <span>${item.sold ? '🔴 Sold' : '🟢 Available'}</span>
          <span>📞 ${escapeHtml(item.contact || '')}</span>
        </div>
      </div>
      <div class="content-actions">
        <button class="btn-delete-sm" data-action="delete">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
          </svg>
          Delete
        </button>
      </div>
    `;
  } else {
    // Study groups
    const timeAgo = formatRelativeTime(item.createdAt);
    const memberCount = item.members?.length || 0;
    const maxMembers = item.maxMembers || '?';

    card.innerHTML = `
      <div class="content-avatar" style="background: linear-gradient(135deg, #16A34A, #15803D); box-shadow: 0 3px 10px rgba(22, 163, 74, 0.3);">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
          <circle cx="9" cy="7" r="4"/>
        </svg>
      </div>
      <div class="content-body" data-action="view">
        <div class="content-header">
          <span class="content-author">${escapeHtml(item.name)}</span>
          <span class="content-category-pill cat-general">${escapeHtml(item.module || 'No module')}</span>
          <span class="content-time">· ${timeAgo}</span>
        </div>
        <p class="content-preview">${escapeHtml(item.description || '')}</p>
        <div class="content-meta-line">
          <span>👥 ${memberCount}/${maxMembers} members</span>
          <span>📅 ${item.day || '—'} · ${item.time || '—'}</span>
        </div>
      </div>
      <div class="content-actions">
        <button class="btn-delete-sm" data-action="delete">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
          </svg>
          Delete
        </button>
      </div>
    `;
  }

  // Wire events
  card.querySelector('[data-action="view"]').addEventListener('click', () => openDetail(item.id, type));
  card.querySelector('[data-action="delete"]').addEventListener('click', () => deleteContent(item.id, type));

  return card;
}

// ============================================================
//  Detail modal
// ============================================================
function openDetail(id, type) {
  const items = type === 'posts' ? loadPosts() :
                type === 'listings' ? loadListings() :
                loadGroups();

  const item = items.find(i => i.id === id);
  if (!item) return;

  detailTarget = { id, type };

  if (type === 'posts') {
    detailTitle.textContent = 'Community Post';
    const initials = getInitials(item.author);

    detailBody.innerHTML = `
      <div class="detail-header">
        <div class="detail-avatar">${initials}</div>
        <div>
          <div class="detail-author">${escapeHtml(item.author)}</div>
          <div class="detail-subtitle">${formatDateLong(item.createdAt)} · ${item.category}</div>
        </div>
      </div>
      <p class="detail-content">${escapeHtml(item.content)}</p>
      <div class="detail-info-list">
        <div class="detail-row"><strong>Likes:</strong> ${item.likes?.length || 0}</div>
        <div class="detail-row"><strong>Comments:</strong> ${item.comments?.length || 0}</div>
      </div>
    `;
  } else if (type === 'listings') {
    detailTitle.textContent = 'Marketplace Listing';
    const initials = getInitials(item.seller);

    detailBody.innerHTML = `
      <div class="detail-header">
        <div class="detail-avatar" style="background: linear-gradient(135deg, #7C3AED, #6D28D9);">${initials}</div>
        <div>
          <div class="detail-author">${escapeHtml(item.seller)}</div>
          <div class="detail-subtitle">${formatDateLong(item.createdAt)} · ${item.category}</div>
        </div>
      </div>
      <div style="font-size: 17px; font-weight: 700; color: var(--ink); margin: 12px 0 8px;">${escapeHtml(item.title)}</div>
      <div style="font-size: 20px; font-weight: 800; color: var(--tut-red); margin-bottom: 12px;">R${item.price}</div>
      <p class="detail-content">${escapeHtml(item.description || '')}</p>
      <div class="detail-info-list">
        <div class="detail-row"><strong>Condition:</strong> ${item.condition || '—'}</div>
        <div class="detail-row"><strong>Contact:</strong> ${escapeHtml(item.contact || '—')}</div>
        <div class="detail-row"><strong>Status:</strong> ${item.sold ? 'Sold' : 'Available'}</div>
      </div>
    `;
  } else {
    detailTitle.textContent = 'Study Group';
    const memberCount = item.members?.length || 0;

    detailBody.innerHTML = `
      <div class="detail-header">
        <div class="detail-avatar" style="background: linear-gradient(135deg, #16A34A, #15803D);">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
            <circle cx="9" cy="7" r="4"/>
          </svg>
        </div>
        <div>
          <div class="detail-author">${escapeHtml(item.name)}</div>
          <div class="detail-subtitle">${escapeHtml(item.module || '')} · ${formatDateLong(item.createdAt)}</div>
        </div>
      </div>
      <p class="detail-content">${escapeHtml(item.description || '')}</p>
      <div class="detail-info-list">
        <div class="detail-row"><strong>Meeting:</strong> ${escapeHtml(item.day || '—')} at ${escapeHtml(item.time || '—')}</div>
        <div class="detail-row"><strong>Venue:</strong> ${escapeHtml(item.venue || '—')}</div>
        <div class="detail-row"><strong>Members:</strong> ${memberCount} / ${item.maxMembers || '?'}</div>
        <div class="detail-row"><strong>Requires approval:</strong> ${item.requireApproval ? 'Yes' : 'No'}</div>
      </div>
    `;
  }

  detailActions.innerHTML = `
    <button class="btn-ghost-dark" id="closeDetailBtn">Close</button>
    <button class="btn-danger" id="deleteFromDetailBtn">Delete</button>
  `;

  document.getElementById('closeDetailBtn').addEventListener('click', closeDetailModal);
  document.getElementById('deleteFromDetailBtn').addEventListener('click', () => {
    closeDetailModal();
    deleteContent(id, type);
  });

  detailModal.classList.remove('hidden');
}

function closeDetailModal() {
  detailModal.classList.add('hidden');
  detailTarget = null;
}

closeDetail.addEventListener('click', closeDetailModal);
detailModal.addEventListener('click', (e) => {
  if (e.target === detailModal) closeDetailModal();
});

// ============================================================
//  Delete content
// ============================================================
async function deleteContent(id, type) {
  const label = type === 'posts' ? 'post' :
                type === 'listings' ? 'listing' :
                'study group';

  const confirmed = await showConfirm({
    title: `Delete ${label.charAt(0).toUpperCase() + label.slice(1)}?`,
    message: `This will permanently remove the ${label} from the platform. It will disappear from all student views. This cannot be undone.`,
    confirmText: 'Delete',
  });

  if (!confirmed) return;

  let item;

  if (type === 'posts') {
    const posts = loadPosts();
    item = posts.find(p => p.id === id);
    savePosts(posts.filter(p => p.id !== id));
  } else if (type === 'listings') {
    const listings = loadListings();
    item = listings.find(l => l.id === id);
    saveListings(listings.filter(l => l.id !== id));
  } else {
    const groups = loadGroups();
    item = groups.find(g => g.id === id);
    saveGroups(groups.filter(g => g.id !== id));
  }

  if (item) {
    const desc = type === 'posts'
      ? `deleted a community post by ${item.author}`
      : type === 'listings'
      ? `deleted a marketplace listing "${item.title}" by ${item.seller}`
      : `deleted the study group "${item.name}"`;
    logActivity('delete', desc);
  }

  render();
}

// ============================================================
//  Tab switching
// ============================================================
contentTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    contentTabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    currentTab = tab.dataset.tab;
    searchTerm = '';
    searchInput.value = '';
    updateCategoryFilter();
    render();
  });
});

// ============================================================
//  Filters + search
// ============================================================
categoryFilter.addEventListener('change', () => {
  categoryValue = categoryFilter.value;
  render();
});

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
  if (e.key === 'Escape' && !detailModal.classList.contains('hidden')) {
    closeDetailModal();
  }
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

function formatDateLong(iso) {
  return new Date(iso).toLocaleDateString('en-ZA', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });
}

// ============================================================
//  Init
// ============================================================
updateCategoryFilter();
render();