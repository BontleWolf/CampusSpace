// ============================================================
//  Community — feed, posts, likes, comments
// ============================================================

// ---------- Element refs ----------
const sidebar = document.getElementById('sidebar');
const main = document.getElementById('main');
const toggleBtn = document.getElementById('sidebarToggle');
const logoutBtn = document.getElementById('logoutBtn');
const feed = document.getElementById('feed');
const emptyState = document.getElementById('emptyState');
const filterTabs = document.querySelectorAll('.filter-tab');
const postContent = document.getElementById('postContent');
const postCategory = document.getElementById('postCategory');
const postBtn = document.getElementById('postBtn');
const charCount = document.getElementById('charCount');
const sortSelect = document.getElementById('sortSelect');
const composerAvatar = document.getElementById('composerAvatar');

// ---------- State ----------
let posts = loadPosts();
let currentFilter = 'all';
let currentSort = 'newest';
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
  return { firstName: 'Thabo', lastName: 'Mokoena', role: 'STUDENT' };
}

function userName() {
  return `${currentUser.firstName || 'You'} ${currentUser.lastName || ''}`.trim();
}

if (composerAvatar) {
  composerAvatar.textContent = (currentUser.firstName || 'T').charAt(0).toUpperCase();
}

// ============================================================
//  Storage + mock data
// ============================================================
function loadPosts() {
  try {
    const raw = localStorage.getItem('campusPosts');
    if (raw) return JSON.parse(raw);
    const mock = getMockPosts();
    localStorage.setItem('campusPosts', JSON.stringify(mock));
    return mock;
  } catch {
    return [];
  }
}

function savePosts() {
  localStorage.setItem('campusPosts', JSON.stringify(posts));
}

function getMockPosts() {
  const now = Date.now();
  const hoursAgo = (h) => new Date(now - h * 60 * 60 * 1000).toISOString();
  const daysAgo = (d) => new Date(now - d * 24 * 60 * 60 * 1000).toISOString();

  return [
    {
      id: 'p1',
      author: 'Prof. Nkosi',
      authorRole: 'STAFF',
      authorDept: 'Faculty of ICT',
      category: 'announcement',
      content: 'Reminder: CSC301 practical exam is next Wednesday at 14:00 in Lab 4. Bring your student card. No exceptions. If you have a medical or compassionate reason to miss it, contact me BEFORE the exam date, not after.',
      likes: ['Lerato Dlamini', 'Sipho Nkosi', 'Naledi Mthembu', 'Karabo Ndlovu'],
      comments: [
        {
          author: 'Lerato Dlamini',
          text: 'Thank you Prof. Will there be a seating plan posted?',
          createdAt: hoursAgo(2),
        },
        {
          author: 'Prof. Nkosi',
          text: 'Yes, it will be on the lab door by Monday morning.',
          createdAt: hoursAgo(1),
          isStaff: true,
        },
      ],
      createdAt: hoursAgo(6),
    },
    {
      id: 'p2',
      author: 'Lerato Dlamini',
      authorRole: 'STUDENT',
      authorDept: 'ICT, 3rd Year',
      category: 'question',
      content: 'Has anyone figured out the assignment 3 for INF202? I keep getting a foreign key constraint error when I try to insert into the orders table. I have checked my schema three times. Help a girl out 😅',
      likes: ['Thabo Mokoena', 'Naledi Mthembu'],
      comments: [
        {
          author: 'Sipho Nkosi',
          text: 'Check if the customer_id in your insert actually exists in the customers table first. FK constraint means the parent row is missing.',
          createdAt: hoursAgo(3),
        },
        {
          author: 'Lerato Dlamini',
          text: 'OMG that was it. One row from my test data had customer_id 999 that I deleted. Thank you! 🙏',
          createdAt: hoursAgo(2),
        },
      ],
      createdAt: hoursAgo(4),
    },
    {
      id: 'p3',
      author: 'Karabo Ndlovu',
      authorRole: 'STUDENT',
      authorDept: 'ICT, 2nd Year',
      category: 'study-tip',
      content: 'Pro tip for anyone doing MAT201: Professor Dlamini posts full solutions to past papers on the module page every Friday. I only found this out in week 8. Do not be like me. Check the module page regularly. Those solutions are gold for exam prep.',
      likes: ['Thabo Mokoena', 'Lerato Dlamini', 'Sipho Nkosi', 'Naledi Mthembu', 'Zinhle Khumalo'],
      comments: [],
      createdAt: daysAgo(1),
    },
    {
      id: 'p4',
      author: 'Thabo Mokoena',
      authorRole: 'STUDENT',
      authorDept: 'ICT, 3rd Year',
      category: 'general',
      content: 'Anybody keen on a Friday afternoon study session for CSC301 at the library? I am free from 14:00 and I need someone to keep me accountable. I get too distracted alone. Comment if interested.',
      likes: ['Karabo Ndlovu'],
      comments: [
        {
          author: 'Naledi Mthembu',
          text: 'Count me in! Same time same place?',
          createdAt: daysAgo(2),
        },
      ],
      createdAt: daysAgo(2),
    },
    {
      id: 'p5',
      author: 'Ms. Mokoena',
      authorRole: 'STAFF',
      authorDept: 'Faculty of ICT',
      category: 'announcement',
      content: 'Database Systems tutorials for this week have been moved from Thursday to Friday at 10:00, due to a scheduling conflict. Same venue: Building 5, Room 210. Attendance will be taken as usual.',
      likes: ['Thabo Mokoena', 'Lerato Dlamini', 'Sipho Nkosi'],
      comments: [],
      createdAt: daysAgo(3),
    },
  ];
}

// ============================================================
//  Render feed
// ============================================================
function renderFeed() {
  feed.innerHTML = '';

  let filtered = posts;
  if (currentFilter !== 'all') {
    filtered = posts.filter(p => p.category === currentFilter);
  }

  if (currentSort === 'popular') {
    filtered.sort((a, b) => b.likes.length - a.likes.length);
  } else {
    filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  if (filtered.length === 0) {
    feed.classList.add('hidden');
    emptyState.classList.remove('hidden');
    return;
  }

  feed.classList.remove('hidden');
  emptyState.classList.add('hidden');

  filtered.forEach(post => {
    feed.appendChild(createPostCard(post));
  });
}

function createPostCard(post) {
  const card = document.createElement('div');
  const isOfficial = post.authorRole === 'STAFF';
  card.className = 'post-card' + (isOfficial ? ' is-official' : '');

  const isLiked = post.likes.includes(userName());
  const initials = getInitials(post.author);
  const timeAgo = formatRelativeTime(post.createdAt);
  const categoryLabel = {
    general: 'General',
    question: 'Question',
    'study-tip': 'Study Tip',
    announcement: 'Announcement',
  }[post.category] || post.category;

  const commentsHtml = post.comments.map(c => `
    <div class="comment">
      <div class="comment-avatar">${getInitials(c.author)}</div>
      <div class="comment-body">
        <div class="comment-author">${escapeHtml(c.author)}${c.isStaff ? ' <span class="official-badge" style="font-size:9px;padding:1px 6px;"><svg viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>Staff</span>' : ''}</div>
        <div class="comment-text">${escapeHtml(c.text)}</div>
        <div class="comment-time">${formatRelativeTime(c.createdAt)}</div>
      </div>
    </div>
  `).join('');

  card.innerHTML = `
    <div class="post-header">
      <div class="post-avatar ${isOfficial ? 'staff' : ''}">${initials}</div>
      <div class="post-meta">
        <div class="post-author">
          <span class="post-author-name">${escapeHtml(post.author)}</span>
          ${isOfficial ? `
            <span class="official-badge">
              <svg viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
              Official
            </span>
          ` : ''}
        </div>
        <div class="post-author-sub">${escapeHtml(post.authorDept || '')} · ${timeAgo}</div>
      </div>
      <span class="post-category-pill cat-${post.category}">${categoryLabel}</span>
    </div>

    <div class="post-content">${escapeHtml(post.content)}</div>

    <div class="post-actions">
      <button class="post-action like-btn ${isLiked ? 'liked' : ''}" data-id="${post.id}">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="${isLiked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
        </svg>
        <span>${post.likes.length}</span>
      </button>
      <button class="post-action comment-toggle" data-id="${post.id}">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
        </svg>
        <span>${post.comments.length}</span>
      </button>
    </div>

    <div class="comments-section" id="comments-${post.id}">
      ${commentsHtml}
      <div class="comment-composer">
        <input type="text" class="comment-input" placeholder="Write a comment…" data-id="${post.id}" maxlength="300" />
        <button class="comment-submit" data-id="${post.id}">Post</button>
      </div>
    </div>
  `;

  // Like button
  card.querySelector('.like-btn').addEventListener('click', () => toggleLike(post.id));

  // Comment toggle
  card.querySelector('.comment-toggle').addEventListener('click', () => {
    const section = document.getElementById(`comments-${post.id}`);
    section.classList.toggle('open');
  });

  // Comment submit
  const input = card.querySelector('.comment-input');
  const submit = card.querySelector('.comment-submit');

  function submitComment() {
    const text = input.value.trim();
    if (!text) return;
    addComment(post.id, text);
  }

  submit.addEventListener('click', submitComment);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submitComment();
    }
  });

  return card;
}

// ============================================================
//  Like / comment actions
// ============================================================
function toggleLike(id) {
  const post = posts.find(p => p.id === id);
  if (!post) return;

  const me = userName();
  const idx = post.likes.indexOf(me);

  if (idx >= 0) {
    post.likes.splice(idx, 1);
  } else {
    post.likes.push(me);
  }

  savePosts();
  renderFeed();
}

function addComment(id, text) {
  const post = posts.find(p => p.id === id);
  if (!post) return;

  post.comments.push({
    author: userName(),
    text,
    createdAt: new Date().toISOString(),
  });

  savePosts();
  renderFeed();

  // Re-open the comments section so the user sees their comment
  const section = document.getElementById(`comments-${id}`);
  if (section) section.classList.add('open');
}

// ============================================================
//  Composer
// ============================================================
postContent.addEventListener('input', () => {
  const len = postContent.value.length;
  charCount.textContent = `${len} / 500`;

  charCount.classList.remove('warning', 'danger');
  if (len > 450) charCount.classList.add('danger');
  else if (len > 350) charCount.classList.add('warning');

  postBtn.disabled = len === 0 || len > 500;
});

postBtn.addEventListener('click', () => {
  const content = postContent.value.trim();
  if (!content) return;

  const newPost = {
    id: 'p' + Date.now(),
    author: userName(),
    authorRole: currentUser.role === 'STAFF' ? 'STAFF' : 'STUDENT',
    authorDept: currentUser.department || currentUser.course || '',
    category: postCategory.value,
    content,
    likes: [],
    comments: [],
    createdAt: new Date().toISOString(),
  };

  posts.unshift(newPost);
  savePosts();

  postContent.value = '';
  charCount.textContent = '0 / 500';
  postBtn.disabled = true;

  // Reset filter to All so the new post is visible
  currentFilter = 'all';
  filterTabs.forEach(t => t.classList.remove('active'));
  document.querySelector('.filter-tab[data-filter="all"]').classList.add('active');

  renderFeed();

  // Scroll to the top where the new post appears
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// ============================================================
//  Filter & sort
// ============================================================
filterTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    filterTabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    currentFilter = tab.dataset.filter;
    renderFeed();
  });
});

sortSelect.addEventListener('change', () => {
  currentSort = sortSelect.value;
  renderFeed();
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

// ============================================================
//  Initial render
// ============================================================
renderFeed();