// ============================================================
//  Staff News — create, edit, pin, delete announcements
// ============================================================

// ---------- Element refs ----------
const sidebar = document.getElementById('sidebar');
const main = document.getElementById('main');
const toggleBtn = document.getElementById('sidebarToggle');
const logoutBtn = document.getElementById('logoutBtn');
const newsGrid = document.getElementById('newsGrid');
const emptyState = document.getElementById('emptyState');
const newsCount = document.getElementById('newsCount');
const filterTabs = document.querySelectorAll('.filter-tab');

const createBtn = document.getElementById('createNewsBtn');
const createModal = document.getElementById('createModal');
const modalTitle = document.getElementById('modalTitle');
const closeModal = document.getElementById('closeModal');
const cancelModal = document.getElementById('cancelModal');
const createForm = document.getElementById('createForm');
const submitBtn = document.getElementById('submitBtn');
const modalError = document.getElementById('modalError');
const charCount = document.getElementById('charCount');
const newsContent = document.getElementById('newsContent');

const detailModal = document.getElementById('detailModal');
const closeDetail = document.getElementById('closeDetail');
const detailTitle = document.getElementById('detailTitle');
const detailBody = document.getElementById('detailBody');
const detailActions = document.getElementById('detailActions');

// ---------- State ----------
let news = loadNews();
let currentFilter = 'all';
let editingId = null;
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
  return { firstName: 'Dr.', lastName: 'Nkosi', role: 'STAFF', faculty: 'ict' };
}

function userName() {
  return `${currentUser.firstName || 'You'} ${currentUser.lastName || ''}`.trim();
}

// ============================================================
//  Storage + mock data
// ============================================================
function loadNews() {
  try {
    const raw = localStorage.getItem('campusNews');
    if (raw) return JSON.parse(raw);
    const mock = getMockNews();
    localStorage.setItem('campusNews', JSON.stringify(mock));
    return mock;
  } catch {
    return [];
  }
}

function saveNews() {
  localStorage.setItem('campusNews', JSON.stringify(news));
}

function getMockNews() {
  const now = Date.now();
  const hoursAgo = (h) => new Date(now - h * 60 * 60 * 1000).toISOString();
  const daysAgo = (d) => new Date(now - d * 24 * 60 * 60 * 1000).toISOString();

  return [
    {
      id: 'n1',
      title: 'Exam Timetable for Semester 2 Now Available',
      content: 'The final examination timetable for Semester 2 has been published. Please check your student portal for your personalized exam schedule.\n\nKey dates:\n• Exams begin: 15 November 2026\n• Exams end: 3 December 2026\n\nIf you have any clashes, contact your faculty admin office immediately.\n\nGood luck with your preparations!',
      category: 'ict',
      categoryLabel: 'Faculty of ICT',
      author: 'Prof. Nkosi',
      authorRole: 'Lecturer',
      pinned: true,
      createdAt: daysAgo(0),
    },
    {
      id: 'n2',
      title: 'Lab 4 Closed for Maintenance (Mon–Wed)',
      content: 'Please be advised that ICT Building Lab 4 will be closed for maintenance from Monday to Wednesday next week.\n\nAll practical sessions scheduled in Lab 4 during this period have been moved to Lab 2. Check your timetable for the updated venue.',
      category: 'ict',
      categoryLabel: 'Faculty of ICT',
      author: 'Dr. Nkosi',
      authorRole: 'Lecturer',
      pinned: false,
      createdAt: hoursAgo(4),
    },
    {
      id: 'n3',
      title: 'Guest Lecture: AI in South African Healthcare',
      content: 'The Faculty of Science invites all students to a guest lecture by Dr. Sipho Mokoena from the CSIR.\n\nTopic: "AI in South African Healthcare: Challenges and Opportunities"\n\nDate: 24 October 2026\nTime: 14:00–16:00\nVenue: Auditorium, Building 7\n\nOpen to all students. Refreshments provided.',
      category: 'science',
      categoryLabel: 'Faculty of Science',
      author: 'Dr. Mokoena',
      authorRole: 'Guest Lecturer',
      pinned: false,
      createdAt: hoursAgo(20),
    },
  ];
}

// ============================================================
//  Render news
// ============================================================
function renderNews() {
  newsGrid.innerHTML = '';

  let filtered = news;

  if (currentFilter === 'mine') {
    filtered = news.filter(n => n.author === userName());
  } else if (currentFilter === 'pinned') {
    filtered = news.filter(n => n.pinned);
  } else if (currentFilter !== 'all') {
    filtered = news.filter(n => n.category === currentFilter);
  }

  // Sort: pinned first, then newest
  filtered.sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

  newsCount.textContent = `${filtered.length} post${filtered.length === 1 ? '' : 's'}`;

  if (filtered.length === 0) {
    newsGrid.classList.add('hidden');
    emptyState.classList.remove('hidden');
    return;
  }

  newsGrid.classList.remove('hidden');
  emptyState.classList.add('hidden');

  filtered.forEach(item => {
    newsGrid.appendChild(createNewsCard(item));
  });
}

function createNewsCard(item) {
  const card = document.createElement('div');
  const isOwn = item.author === userName();
  card.className = 'news-card' +
    (item.pinned ? ' pinned' : '') +
    (isOwn ? ' own-post' : '');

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

    <div class="news-meta-top">
      <div class="news-avatar">${initials}</div>
      <div class="news-author">
        <span class="news-author-name">${escapeHtml(item.author)}</span>
        <span class="news-author-sub">${escapeHtml(item.authorRole)} · ${timeAgo}</span>
      </div>
    </div>

    <span class="news-category cat-${item.category}">${escapeHtml(item.categoryLabel)}</span>

    <h3 class="news-title">${escapeHtml(item.title)}</h3>
    <p class="news-preview">${escapeHtml(preview)}</p>

    <div class="news-footer">
      <span>${formatDate(item.createdAt)}</span>
      <span class="read-more">
        Read more
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="9 18 15 12 9 6"/>
        </svg>
      </span>
    </div>
  `;

  card.addEventListener('click', () => openDetail(item.id));
  return card;
}

// ============================================================
//  Detail modal
// ============================================================
function openDetail(id) {
  const item = news.find(n => n.id === id);
  if (!item) return;

  detailTitle.textContent = item.categoryLabel;

  const initials = getInitials(item.author);
  const isOwn = item.author === userName();
  const fullDate = new Date(item.createdAt).toLocaleDateString('en-ZA', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  detailBody.innerHTML = `
    ${item.pinned ? `
      <span class="detail-pinned">
        <svg viewBox="0 0 24 24"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
        Pinned
      </span>
    ` : ''}

    <h3 style="font-size: 22px; font-weight: 800; color: var(--ink); line-height: 1.35; margin-bottom: 16px;">
      ${escapeHtml(item.title)}
    </h3>

    <div class="detail-hero">
      <div class="detail-avatar">${initials}</div>
      <div>
        <div class="detail-author">${escapeHtml(item.author)}</div>
        <div class="detail-time">${escapeHtml(item.authorRole)} · ${fullDate}</div>
      </div>
    </div>

    <span class="detail-category news-category cat-${item.category}">${escapeHtml(item.categoryLabel)}</span>

    <div class="detail-content">${escapeHtml(item.content)}</div>
  `;

  // Owner actions
  if (isOwn) {
    detailActions.innerHTML = `
      <button class="btn-pin" id="pinBtn">${item.pinned ? 'Unpin' : 'Pin'}</button>
      <button class="btn-edit" id="editBtn">Edit</button>
      <button class="btn-danger" id="deleteBtn">Delete</button>
    `;
    document.getElementById('pinBtn').addEventListener('click', () => togglePin(item.id));
    document.getElementById('editBtn').addEventListener('click', () => openEdit(item.id));
    document.getElementById('deleteBtn').addEventListener('click', () => deleteNews(item.id));
  } else {
    detailActions.innerHTML = '';
  }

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
//  Pin / Delete
// ============================================================
function togglePin(id) {
  const item = news.find(n => n.id === id);
  if (!item) return;

  item.pinned = !item.pinned;
  saveNews();
  renderNews();
  closeDetailModal();
}

function deleteNews(id) {
  const item = news.find(n => n.id === id);
  if (!item) return;

  if (!confirm(`Delete "${item.title}"? This cannot be undone.`)) return;

  news = news.filter(n => n.id !== id);
  saveNews();
  renderNews();
  closeDetailModal();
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
  const item = news.find(n => n.id === id);
  if (!item) return;

  editingId = id;
  modalTitle.textContent = 'Edit News';
  submitBtn.textContent = 'Save Changes';

  document.getElementById('newsTitle').value = item.title;
  document.getElementById('newsContent').value = item.content;
  document.getElementById('newsFaculty').value = item.category;
  document.getElementById('newsPinned').checked = item.pinned;
  charCount.textContent = item.content.length;

  modalError.classList.add('hidden');
  closeDetailModal();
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

// Character counter
newsContent.addEventListener('input', () => {
  charCount.textContent = newsContent.value.length;
});

// Submit
createForm.addEventListener('submit', (e) => {
  e.preventDefault();
  modalError.classList.add('hidden');

  const title = document.getElementById('newsTitle').value.trim();
  const content = document.getElementById('newsContent').value.trim();
  const faculty = document.getElementById('newsFaculty').value;
  const pinned = document.getElementById('newsPinned').checked;

  if (!title || !content || !faculty) {
    return showModalError('Please fill in all required fields.');
  }

  const facultyLabels = {
    ict: 'Faculty of ICT',
    science: 'Faculty of Science',
    engineering: 'Faculty of Engineering',
    humanities: 'Faculty of Humanities',
    management: 'Faculty of Management Sciences',
  };

  if (editingId) {
    // Update existing
    const item = news.find(n => n.id === editingId);
    if (item) {
      item.title = title;
      item.content = content;
      item.category = faculty;
      item.categoryLabel = facultyLabels[faculty];
      item.pinned = pinned;
    }
  } else {
    // Create new
    const newItem = {
      id: 'n' + Date.now(),
      title,
      content,
      category: faculty,
      categoryLabel: facultyLabels[faculty],
      author: userName(),
      authorRole: currentUser.role === 'LECTURER' ? 'Lecturer' : 'Staff',
      pinned,
      createdAt: new Date().toISOString(),
    };
    news.unshift(newItem);
  }

  saveNews();
  renderNews();
  closeCreateModal();

  // Switch to "My Posts"
  filterTabs.forEach(t => t.classList.remove('active'));
  document.querySelector('.filter-tab[data-filter="mine"]').classList.add('active');
  currentFilter = 'mine';
  renderNews();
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
    renderNews();
  });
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
  return new Date(iso).toLocaleDateString('en-ZA', {
    day: 'numeric',
    month: 'short',
  });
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
  return formatDate(iso);
}

// ============================================================
//  Initial render
// ============================================================
renderNews();