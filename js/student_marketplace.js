// ============================================================
//  Marketplace — listings, create, mark sold, contact
// ============================================================

// ---------- Element refs ----------
const sidebar = document.getElementById('sidebar');
const main = document.getElementById('main');
const toggleBtn = document.getElementById('sidebarToggle');
const logoutBtn = document.getElementById('logoutBtn');
const listingsGrid = document.getElementById('listingsGrid');
const emptyState = document.getElementById('emptyState');
const emptyTitle = document.getElementById('emptyTitle');
const emptyMsg = document.getElementById('emptyMsg');
const listingsCount = document.getElementById('listingsCount');
const filterTabs = document.querySelectorAll('.filter-tab');
const searchInput = document.getElementById('searchInput');

const createListingBtn = document.getElementById('createListingBtn');
const createModal = document.getElementById('createModal');
const closeModal = document.getElementById('closeModal');
const cancelModal = document.getElementById('cancelModal');
const createForm = document.getElementById('createForm');
const modalError = document.getElementById('modalError');

const detailModal = document.getElementById('detailModal');
const closeDetail = document.getElementById('closeDetail');
const detailTitle = document.getElementById('detailTitle');
const detailBody = document.getElementById('detailBody');
const detailActions = document.getElementById('detailActions');

// ---------- State ----------
let listings = loadListings();
let currentFilter = 'all';
let currentSearch = '';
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

// ============================================================
//  Storage + mock data
// ============================================================
function loadListings() {
  try {
    const raw = localStorage.getItem('campusListings');
    if (raw) return JSON.parse(raw);
    const mock = getMockListings();
    localStorage.setItem('campusListings', JSON.stringify(mock));
    return mock;
  } catch {
    return [];
  }
}

function saveListings() {
  localStorage.setItem('campusListings', JSON.stringify(listings));
}

function getMockListings() {
  const now = Date.now();
  const hoursAgo = (h) => new Date(now - h * 60 * 60 * 1000).toISOString();
  const daysAgo = (d) => new Date(now - d * 24 * 60 * 60 * 1000).toISOString();

  return [
    {
      id: 'l1',
      title: 'Calculus: Early Transcendentals (8th Edition)',
      price: 380,
      category: 'textbooks',
      condition: 'good',
      description: 'Stewart textbook. Some highlighting in chapters 1-3, otherwise in great shape. Used for MAT101 and MAT201.',
      contact: 'WhatsApp 072 345 6789',
      seller: 'Lerato Dlamini',
      sold: false,
      createdAt: hoursAgo(5),
    },
    {
      id: 'l2',
      title: 'HP Laptop Charger (USB-C, 65W)',
      price: 250,
      category: 'electronics',
      condition: 'like-new',
      description: 'Barely used. Compatible with most HP EliteBook and ProBook models. Original charger, not a knock-off.',
      contact: 'Email thabo.m@tut4life.ac.za',
      seller: 'Thabo Mokoena',
      sold: false,
      createdAt: hoursAgo(12),
    },
    {
      id: 'l3',
      title: 'Study Desk (Compact)',
      price: 450,
      category: 'furniture',
      condition: 'good',
      description: 'Solid wood desk, 100x50cm. Perfect for a res room. Moving out at end of semester so need it gone.',
      contact: 'WhatsApp 083 456 7890',
      seller: 'Karabo Ndlovu',
      sold: false,
      createdAt: daysAgo(1),
    },
    {
      id: 'l4',
      title: 'TUT Hoodie (Navy, Size M)',
      price: 180,
      category: 'clothing',
      condition: 'like-new',
      description: 'Official TUT hoodie. Worn twice, no stains or damage. Too small for me.',
      contact: 'DM on Instagram @naledi_m',
      seller: 'Naledi Mthembu',
      sold: false,
      createdAt: daysAgo(1),
    },
    {
      id: 'l5',
      title: 'Maths Tutoring — MAT101, MAT201, STA101',
      price: 150,
      category: 'services',
      condition: 'new',
      description: 'Third-year student offering tutoring. R150 per hour, group rates available. Can meet at library or online.',
      contact: 'WhatsApp 071 234 5678',
      seller: 'Sipho Nkosi',
      sold: false,
      createdAt: daysAgo(2),
    },
    {
      id: 'l6',
      title: 'Scientific Calculator (Casio fx-991)',
      price: 200,
      category: 'electronics',
      condition: 'good',
      description: 'Works perfectly. All functions tested. Includes slide cover. Great for engineering and science students.',
      contact: 'Email sipho.n@tut4life.ac.za',
      seller: 'Sipho Nkosi',
      sold: false,
      createdAt: daysAgo(3),
    },
    {
      id: 'l7',
      title: 'Database Systems Textbook (Elmasri 7th)',
      price: 420,
      category: 'textbooks',
      condition: 'good',
      description: 'Fundamentals of Database Systems. Required for INF202. Light wear on cover, no writing inside.',
      contact: 'WhatsApp 082 111 2222',
      seller: 'Zinhle Khumalo',
      sold: true,
      createdAt: daysAgo(5),
    },
  ];
}

// ============================================================
//  Render listings
// ============================================================
function renderListings() {
  listingsGrid.innerHTML = '';

  let filtered = listings;

  // Filter by category or "mine"
  if (currentFilter === 'mine') {
    filtered = filtered.filter(l => l.seller === userName());
  } else if (currentFilter !== 'all') {
    filtered = filtered.filter(l => l.category === currentFilter);
  }

  // Search filter
  if (currentSearch) {
    const q = currentSearch.toLowerCase();
    filtered = filtered.filter(l =>
      l.title.toLowerCase().includes(q) ||
      l.description.toLowerCase().includes(q) ||
      l.category.toLowerCase().includes(q)
    );
  }

  // Sort: available items first, then by newest
  filtered.sort((a, b) => {
    if (a.sold && !b.sold) return 1;
    if (!a.sold && b.sold) return -1;
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

  listingsCount.textContent = `${filtered.length} listing${filtered.length === 1 ? '' : 's'}`;

  if (filtered.length === 0) {
    listingsGrid.classList.add('hidden');
    emptyState.classList.remove('hidden');

    if (currentFilter === 'mine') {
      emptyTitle.textContent = 'You have no listings yet';
      emptyMsg.textContent = 'Click "Post Listing" to sell your first item.';
    } else if (currentSearch) {
      emptyTitle.textContent = 'No matches found';
      emptyMsg.textContent = 'Try a different search term.';
    } else {
      emptyTitle.textContent = 'No listings found';
      emptyMsg.textContent = 'Try a different filter.';
    }
    return;
  }

  listingsGrid.classList.remove('hidden');
  emptyState.classList.add('hidden');

  filtered.forEach(listing => {
    listingsGrid.appendChild(createListingCard(listing));
  });
}

function createListingCard(listing) {
  const card = document.createElement('div');
  const isOwn = listing.seller === userName();
  card.className = 'listing-card' +
    (listing.sold ? ' sold' : '') +
    (isOwn ? ' own-listing' : '');

  const categoryIcons = {
    textbooks: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    electronics: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/>',
    furniture: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
    clothing: '<path d="M20.38 3.46L16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/>',
    services: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    other: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
  };

  const iconPath = categoryIcons[listing.category] || categoryIcons.other;
  const conditionLabel = {
    new: 'Brand New',
    'like-new': 'Like New',
    good: 'Good',
    fair: 'Fair',
  }[listing.condition] || listing.condition;

  card.innerHTML = `
    <div class="listing-image cat-${listing.category}">
      ${listing.sold ? '<span class="sold-ribbon">Sold</span>' : ''}
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        ${iconPath}
      </svg>
      <span class="price-badge">R${listing.price}</span>
    </div>
    <div class="listing-body">
      <div class="listing-top">
        <span class="listing-category cat-${listing.category}">${listing.category}</span>
        <span class="listing-condition">${conditionLabel}</span>
      </div>
      <h3 class="listing-title">${escapeHtml(listing.title)}</h3>
      <p class="listing-desc">${escapeHtml(listing.description || '')}</p>
      <div class="listing-footer">
        <span class="listing-seller">
          <span class="seller-avatar">${getInitials(listing.seller)}</span>
          ${escapeHtml(listing.seller)}
        </span>
        <span>${formatRelativeTime(listing.createdAt)}</span>
      </div>
    </div>
  `;

  card.addEventListener('click', () => openDetail(listing.id));
  return card;
}

// ============================================================
//  Detail modal
// ============================================================
function openDetail(id) {
  const listing = listings.find(l => l.id === id);
  if (!listing) return;

  detailTitle.textContent = listing.category.charAt(0).toUpperCase() + listing.category.slice(1);

  const isOwn = listing.seller === userName();
  const conditionLabel = {
    new: 'Brand New',
    'like-new': 'Like New',
    good: 'Good',
    fair: 'Fair',
  }[listing.condition] || listing.condition;

  const categoryIcons = {
    textbooks: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    electronics: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/>',
    furniture: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    clothing: '<path d="M20.38 3.46L16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/>',
    services: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    other: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
  };

  detailBody.innerHTML = `
    <div class="detail-hero cat-${listing.category}">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        ${categoryIcons[listing.category] || categoryIcons.other}
      </svg>
      <span class="hero-price">R${listing.price}</span>
    </div>

    <div class="detail-badges">
      <span class="listing-category cat-${listing.category}">${listing.category}</span>
      <span class="listing-condition">${conditionLabel}</span>
      ${listing.sold ? '<span class="listing-condition" style="background:rgba(220,38,38,0.15);color:#dc2626;">SOLD</span>' : ''}
    </div>

    <h3 class="detail-title">${escapeHtml(listing.title)}</h3>
    <p class="detail-desc">${escapeHtml(listing.description || 'No description provided.')}</p>

    <div class="detail-info">
      <div class="detail-info-row">
        <strong>Seller:</strong>
        <span>${escapeHtml(listing.seller)}</span>
      </div>
      <div class="detail-info-row">
        <strong>Listed:</strong>
        <span>${formatRelativeTime(listing.createdAt)}</span>
      </div>
    </div>
  `;

  // Action buttons
  if (isOwn) {
    detailActions.innerHTML = `
      ${!listing.sold ? `<button class="btn-mark-sold" id="markSoldBtn">Mark as Sold</button>` : ''}
      <button class="btn-delete" id="deleteBtn">Delete Listing</button>
    `;
    if (!listing.sold) {
      document.getElementById('markSoldBtn').addEventListener('click', () => markSold(listing.id));
    }
    document.getElementById('deleteBtn').addEventListener('click', () => deleteListing(listing.id));
  } else {
    if (listing.sold) {
      detailActions.innerHTML = `<button class="btn-contact" disabled style="opacity:0.5;cursor:not-allowed;">Item Sold</button>`;
    } else {
      detailActions.innerHTML = `<button class="btn-contact" id="contactBtn">Reveal Contact Info</button>`;
      document.getElementById('contactBtn').addEventListener('click', () => revealContact(listing.id));
    }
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
//  Actions: reveal contact, mark sold, delete
// ============================================================
function revealContact(id) {
  const listing = listings.find(l => l.id === id);
  if (!listing) return;

  // Replace the reveal button with the actual contact info
  const contactBtn = document.getElementById('contactBtn');
  if (!contactBtn) return;

  contactBtn.outerHTML = `
    <div class="contact-reveal" style="width:100%;">
      📞 ${escapeHtml(listing.contact)}
    </div>
  `;
}

function markSold(id) {
  const listing = listings.find(l => l.id === id);
  if (!listing) return;

  if (!confirm(`Mark "${listing.title}" as sold? It will still show but be flagged as sold.`)) return;

  listing.sold = true;
  saveListings();
  renderListings();
  openDetail(id);
}

function deleteListing(id) {
  const listing = listings.find(l => l.id === id);
  if (!listing) return;

  if (!confirm(`Delete "${listing.title}"? This cannot be undone.`)) return;

  listings = listings.filter(l => l.id !== id);
  saveListings();
  renderListings();
  closeDetailModal();
}

// ============================================================
//  Create listing
// ============================================================
createListingBtn.addEventListener('click', () => {
  createForm.reset();
  modalError.classList.add('hidden');
  createModal.classList.remove('hidden');
});

function closeCreateModal() {
  createModal.classList.add('hidden');
}

closeModal.addEventListener('click', closeCreateModal);
cancelModal.addEventListener('click', closeCreateModal);
createModal.addEventListener('click', (e) => {
  if (e.target === createModal) closeCreateModal();
});

createForm.addEventListener('submit', (e) => {
  e.preventDefault();
  modalError.classList.add('hidden');

  const title = document.getElementById('listingTitle').value.trim();
  const price = parseInt(document.getElementById('listingPrice').value, 10);
  const category = document.getElementById('listingCategory').value;
  const condition = document.getElementById('listingCondition').value;
  const description = document.getElementById('listingDescription').value.trim();
  const contact = document.getElementById('listingContact').value.trim();

  if (!title || !category || !condition || !contact) {
    return showModalError('Please fill in all required fields.');
  }
  if (isNaN(price) || price < 0) {
    return showModalError('Please enter a valid price.');
  }

  const newListing = {
    id: 'l' + Date.now(),
    title,
    price,
    category,
    condition,
    description,
    contact,
    seller: userName(),
    sold: false,
    createdAt: new Date().toISOString(),
  };

  listings.unshift(newListing);
  saveListings();
  renderListings();
  closeCreateModal();

  // Switch to "My Listings" so they see it
  filterTabs.forEach(t => t.classList.remove('active'));
  document.querySelector('.filter-tab[data-filter="mine"]').classList.add('active');
  currentFilter = 'mine';
  renderListings();
});

function showModalError(msg) {
  modalError.textContent = msg;
  modalError.classList.remove('hidden');
}

// ============================================================
//  Filter + search
// ============================================================
filterTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    filterTabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    currentFilter = tab.dataset.filter;
    renderListings();
  });
});

let searchTimeout;
searchInput.addEventListener('input', () => {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    currentSearch = searchInput.value.trim();
    renderListings();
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
renderListings();