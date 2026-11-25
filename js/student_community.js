// ============================================================
//  Student Community — real backend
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

function currentUser() {
  try { return JSON.parse(localStorage.getItem('user') || '{}'); }
  catch { return {}; }
}

// ---------- Element refs ----------
const sidebar = $('sidebar');
const main = $('main');
const toggleBtn = $('sidebarToggle');
const logoutBtn = $('logoutBtn');
const feed = $('feed') || $('communityFeed') || $('postsList');
const emptyState = $('emptyState');
const filterTabs = document.querySelectorAll('.filter-tab');
const postContent = $('postContent');
const postCategory = $('postCategory');
const postBtn = $('postBtn');
const charCount = $('charCount');
const sortSelect = $('sortSelect');
const composerAvatar = $('composerAvatar');

// ---------- State ----------
let posts = [];
let currentFilter = 'all';
let currentSort = 'newest';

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

// Composer avatar
if (composerAvatar) {
  const u = currentUser();
  composerAvatar.textContent = (u.firstName || 'U').charAt(0).toUpperCase();
}

// ============================================================
//  Load posts
// ============================================================
async function loadPosts() {
  try {
    const res = await fetch(`${API}/community/posts`, { headers: authHeaders() });
    if (res.status === 401 || res.status === 403) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = 'login.html';
      return;
    }
    if (!res.ok) throw new Error('Failed to load posts');
    posts = await res.json();
    render();
  } catch (err) {
    console.error(err);
    if (feed) feed.innerHTML = `<p style="color:#dc2626;padding:20px;">Cannot reach server: ${err.message}</p>`;
  }
}

// ============================================================
//  Render
// ============================================================
function render() {
  if (!feed) return;
  feed.innerHTML = '';

  let filtered = posts;

  if (currentFilter !== 'all') {
    filtered = posts.filter(p => (p.category || '').toLowerCase() === currentFilter.toLowerCase());
  }

  if (currentSort === 'popular') {
    filtered = [...filtered].sort((a, b) => (b.likeCount || 0) - (a.likeCount || 0));
  } else {
    filtered = [...filtered].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  if (filtered.length === 0) {
    if (emptyState) emptyState.classList.remove('hidden');
    return;
  }

  if (emptyState) emptyState.classList.add('hidden');

  filtered.forEach(p => feed.appendChild(createPostCard(p)));
}

function createPostCard(post) {
  const card = document.createElement('div');
  const isOfficial = (post.authorRole || '').toUpperCase() === 'STAFF' || (post.authorRole || '').toUpperCase() === 'ADMIN';
  card.className = 'post-card' + (isOfficial ? ' is-official' : '');

  const initials = getInitials(post.authorName || 'User');
  const timeAgo = formatRelativeTime(post.createdAt);
  const catLabel = {
    general: 'General',
    question: 'Question',
    'study_tip': 'Study Tip',
    study_tip: 'Study Tip',
    announcement: 'Announcement'
  }[String(post.category || '').toLowerCase()] || post.category || 'General';
  const cat = String(post.category || 'general').toLowerCase().replace('_', '-');

  card.innerHTML = `
    <div class="post-header">
      <div class="post-avatar ${isOfficial ? 'staff' : ''}">${initials}</div>
      <div class="post-meta">
        <div class="post-author">
          <span class="post-author-name">${escapeHtml(post.authorName || 'User')}</span>
          ${isOfficial ? `
            <span class="official-badge">
              <svg viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
              Official
            </span>
          ` : ''}
        </div>
        <div class="post-author-sub">${post.authorRole || 'STUDENT'} · ${timeAgo}</div>
      </div>
      <span class="post-category-pill cat-${cat}">${catLabel}</span>
    </div>
    <div class="post-content">${escapeHtml(post.content)}</div>
    <div class="post-actions">
      <button class="post-action like-btn ${post.likedByMe ? 'liked' : ''}" data-id="${post.id}">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="${post.likedByMe ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
        </svg>
        <span>${post.likeCount || 0}</span>
      </button>
      <button class="post-action comment-toggle" data-id="${post.id}">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
        </svg>
        <span>${post.commentCount || 0}</span>
      </button>
    </div>
    <div class="comments-section" id="comments-${post.id}">
      <div class="comments-list" id="comments-list-${post.id}"></div>
      <div class="comment-composer">
        <input type="text" class="comment-input" placeholder="Write a comment…" data-id="${post.id}" maxlength="500" />
        <button class="comment-submit" data-id="${post.id}">Post</button>
      </div>
    </div>
  `;

  card.querySelector('.like-btn').addEventListener('click', () => toggleLike(post.id));
  card.querySelector('.comment-toggle').addEventListener('click', () => {
    const section = document.getElementById(`comments-${post.id}`);
    section.classList.toggle('open');
    if (section.classList.contains('open')) loadComments(post.id);
  });

  const input = card.querySelector('.comment-input');
  const submit = card.querySelector('.comment-submit');
  const doSubmit = () => submitComment(post.id, input.value);
  submit.addEventListener('click', doSubmit);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); doSubmit(); }
  });

  return card;
}

// ============================================================
//  Like
// ============================================================
async function toggleLike(id) {
  try {
    const res = await fetch(`${API}/community/posts/${id}/like`, {
      method: 'POST',
      headers: authHeaders()
    });
    if (!res.ok) throw new Error('Like failed');
    await loadPosts();
    // Re-open comments if they were open before reload
    const openId = document.querySelector('.comments-section.open')?.id;
    if (openId) {
      document.getElementById(openId)?.classList.add('open');
    }
  } catch (err) {
    alert('Error: ' + err.message);
  }
}

// ============================================================
//  Comments
// ============================================================
async function loadComments(postId) {
  try {
    const res = await fetch(`${API}/community/posts/${postId}/comments`, { headers: authHeaders() });
    if (!res.ok) return;
    const comments = await res.json();
    const list = document.getElementById(`comments-list-${postId}`);
    if (!list) return;

    list.innerHTML = '';
    if (comments.length === 0) {
      list.innerHTML = '<p style="font-size:12px;color:var(--ink-dim);padding:8px 0;">No comments yet.</p>';
      return;
    }
    comments.forEach(c => {
      const div = document.createElement('div');
      div.className = 'comment';
      div.innerHTML = `
        <div class="comment-avatar">${getInitials(c.authorName || 'User')}</div>
        <div class="comment-body">
          <div class="comment-author">${escapeHtml(c.authorName || 'User')}</div>
          <div class="comment-text">${escapeHtml(c.content)}</div>
          <div class="comment-time">${formatRelativeTime(c.createdAt)}</div>
        </div>
      `;
      list.appendChild(div);
    });
  } catch (err) {
    console.error(err);
  }
}

async function submitComment(postId, text) {
  if (!text.trim()) return;
  try {
    const res = await fetch(`${API}/community/posts/${postId}/comments`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ content: text.trim() })
    });
    if (!res.ok) throw new Error('Comment failed');
    await loadPosts();
    document.getElementById(`comments-${postId}`)?.classList.add('open');
    await loadComments(postId);
  } catch (err) {
    alert('Error: ' + err.message);
  }
}

// ============================================================
//  Composer
// ============================================================
if (postContent) {
  postContent.addEventListener('input', () => {
    const len = postContent.value.length;
    if (charCount) {
      charCount.textContent = `${len} / 500`;
      charCount.classList.remove('warning', 'danger');
      if (len > 450) charCount.classList.add('danger');
      else if (len > 350) charCount.classList.add('warning');
    }
    if (postBtn) postBtn.disabled = len === 0 || len > 500;
  });
}

if (postBtn) {
  postBtn.addEventListener('click', async () => {
    const content = postContent.value.trim();
    if (!content) return;

    const category = (postCategory?.value || 'general').toUpperCase();

    try {
      const res = await fetch(`${API}/community/posts`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ content, category })
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Post failed');
      }
      postContent.value = '';
      if (charCount) charCount.textContent = '0 / 500';
      if (postBtn) postBtn.disabled = true;
      await loadPosts();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      alert('Error: ' + err.message);
    }
  });
}

// ============================================================
//  Filters + sort
// ============================================================
filterTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    filterTabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    currentFilter = tab.dataset.filter;
    render();
  });
});

if (sortSelect) {
  sortSelect.addEventListener('change', () => {
    currentSort = sortSelect.value;
    render();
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
loadPosts();