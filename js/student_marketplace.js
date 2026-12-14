// ============================================================
//  Student Marketplace — real backend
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

function currentUserId() {
  try { return JSON.parse(localStorage.getItem('user') || '{}').userId; }
  catch { return null; }
}

// ---------- Element refs ----------
const sidebar = $('sidebar');
const main = $('main');
const toggleBtn = $('sidebarToggle');
const logoutBtn = $('logoutBtn');
const listingsGrid = $('listingsGrid');
const emptyState = $('emptyState');
const emptyTitle = $('emptyTitle');
const emptyMsg = $('emptyMsg');
const listingsCount = $('listingsCount');
const filterTabs = document.querySelectorAll('.filter-tab');
const searchInput = $('searchInput');

const createListingBtn = $('createListingBtn');
const createModal = $('createModal');
const closeModal = $('closeModal');
const cancelModal = $('cancelModal');
const createForm = $('createForm');
const modalError = $('modalError');

const detailModal = $('detailModal');
const closeDetail = $('closeDetail');
const detailTitle = $('detailTitle');
const detailBody = $('detailBody');
const detailActions = $('detailActions');

// ---------- State ----------
let listings = [];
let currentFilter = 'all';
let currentSearch = '';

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
//  Load listings
// ============================================================
async function loadListings() {
  try {
    const res = await fetch(`${API}/marketplace/listings`, { headers: authHeaders() });
    if (res.status === 401 || res.status === 403) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = 'login.html';
      return;
    }
    if (!res.ok) throw new Error('Failed to load');
    listings = await res.json();
    render();
  } catch (err) {
    console.error(err);
    if (listingsGrid) listingsGrid.innerHTML = `<p style="color:#dc2626;padding:20px;">Cannot reach server: ${err.message}</p>`;
  }
}

// ============================================================
//  Render
// ============================================================
function render() {
  if (!listingsGrid) return;
  listingsGrid.innerHTML = '';

  const uid = currentUserId();

  let filtered = listings;

  if (currentFilter === 'mine') {
    filtered = filtered.filter(l => l.sellerId === uid);
  } else if (currentFilter !== 'all') {
    filtered = filtered.filter(l => (l.category || '').toLowerCase() === currentFilter);
  }

  if (currentSearch) {
    const q = currentSearch.toLowerCase();
    filtered = filtered.filter(l =>
      (l.title || '').toLowerCase().includes(q) ||
      (l.description || '').toLowerCase().includes(q) ||
      (l.category || '').toLowerCase().includes(q)
    );
  }

  filtered.sort((a, b) => {
    if (a.sold && !b.sold) return 1;
    if (!a.sold && b.sold) return -1;
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

  if (listingsCount) listingsCount.textContent = `${filtered.length} listing${filtered.length === 1 ? '' : 's'}`;

  if (filtered.length === 0) {
    if (emptyState) emptyState.classList.remove('hidden');
    if (currentFilter === 'mine') {
      if (emptyTitle) emptyTitle.textContent = 'You have no listings yet';
      if (emptyMsg) emptyMsg.textContent = 'Click "Post Listing" to sell your first item.';
    } else if (currentSearch) {
      if (emptyTitle) emptyTitle.textContent = 'No matches found';
      if (emptyMsg) emptyMsg.textContent = 'Try a different search term.';
    } else {
      if (emptyTitle) emptyTitle.textContent = 'No listings found';
      if (emptyMsg) emptyMsg.textContent = 'Try a different filter.';
    }
    return;
  }

  if (emptyState) emptyState.classList.add('hidden');

  filtered.forEach(l => listingsGrid.appendChild(createCard(l)));
}

function createCard(listing) {
  const card = document.createElement('div');
  const uid = currentUserId();
  const isOwn = listing.sellerId === uid;
  card.className = 'listing-card' + (listing.sold ? ' sold' : '') + (isOwn ? ' own-listing' : '');

  const cat = (listing.category || 'other').toLowerCase();
  const conditionLabel = {
    'new': 'Brand New', 'NEW': 'Brand New',
    'like_new': 'Like New', 'LIKE_NEW': 'Like New',
    'good': 'Good', 'GOOD': 'Good',
    'fair': 'Fair', 'FAIR': 'Fair'
  }[listing.condition] || listing.condition || '';

  const initials = getInitials(listing.sellerName || 'Seller');

  card.innerHTML = `
    <div class="listing-image cat-${cat}">
      ${listing.sold ? '<span class="sold-ribbon">Sold</span>' : ''}
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"/>
      </svg>
      <span class="price-badge">R${listing.price || 0}</span>
    </div>
    <div class="listing-body">
      <div class="listing-top">
        <span class="listing-category cat-${cat}">${listing.category || 'Other'}</span>
        <span class="listing-condition">${conditionLabel}</span>
      </div>
      <h3 class="listing-title">${escapeHtml(listing.title)}</h3>
      <p class="listing-desc">${escapeHtml(listing.description || '')}</p>
      <div class="listing-footer">
        <span class="listing-seller">
          <span class="seller-avatar">${initials}</span>
          ${escapeHtml(listing.sellerName || 'Seller')}
        </span>
        <span>${formatRelativeTime(listing.createdAt)}</span>
      </div>
    </div>
  `;

  card.addEventListener('click', () => openDetail(listing));
  return card;
}

// ============================================================
//  Detail
// ============================================================
function openDetail(listing) {
  if (!detailModal) return;

  detailTitle.textContent = listing.category || 'Listing';
  const uid = currentUserId();
  const isOwn = listing.sellerId === uid;
  const cat = (listing.category || 'other').toLowerCase();
  const conditionLabel = {
    'new': 'Brand New', 'NEW': 'Brand New',
    'like_new': 'Like New', 'LIKE_NEW': 'Like New',
    'good': 'Good', 'GOOD': 'Good',
    'fair': 'Fair', 'FAIR': 'Fair'
  }[listing.condition] || listing.condition || '';

  detailBody.innerHTML = `
    <div class="detail-hero cat-${cat}">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"/>
      </svg>
      <span class="hero-price">R${listing.price || 0}</span>
    </div>
    <div class="detail-badges">
      <span class="listing-category cat-${cat}">${listing.category || 'Other'}</span>
      <span class="listing-condition">${conditionLabel}</span>
      ${listing.sold ? '<span class="listing-condition" style="background:rgba(220,38,38,0.15);color:#dc2626;">SOLD</span>' : ''}
    </div>
    <h3 class="detail-title">${escapeHtml(listing.title)}</h3>
    <p class="detail-desc">${escapeHtml(listing.description || '')}</p>
    <div class="detail-info">
      <div class="detail-info-row"><strong>Seller:</strong> <span>${escapeHtml(listing.sellerName || 'Unknown')}</span></div>
      <div class="detail-info-row"><strong>Listed:</strong> <span>${formatRelativeTime(listing.createdAt)}</span></div>
    </div>
  `;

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
      document.getElementById('contactBtn').addEventListener('click', () => {
        const btn = document.getElementById('contactBtn');
        if (btn) {
          btn.outerHTML = `<div class="contact-reveal" style="width:100%;">📞 ${escapeHtml(listing.contact || 'No contact info')}</div>`;
        }
      });
    }
  }

  detailModal.classList.remove('hidden');
}

if (closeDetail) closeDetail.addEventListener('click', () => detailModal.classList.add('hidden'));
if (detailModal) detailModal.addEventListener('click', (e) => {
  if (e.target === detailModal) detailModal.classList.add('hidden');
});

// ============================================================
//  Mark sold / Delete
// ============================================================
async function markSold(id) {
  if (!confirm('Mark as sold?')) return;
  try {
    const res = await fetch(`${API}/marketplace/listings/${id}/sold`, {
      method: 'POST',
      headers: authHeaders()
    });
    if (!res.ok) throw new Error('Failed');
    await loadListings();
    detailModal.classList.add('hidden');
  } catch (err) {
    alert('Error: ' + err.message);
  }
}

async function deleteListing(id) {
  if (!confirm('Delete this listing?')) return;
  try {
    const res = await fetch(`${API}/marketplace/listings/${id}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    if (!res.ok) throw new Error('Failed');
    await loadListings();
    detailModal.classList.add('hidden');
  } catch (err) {
    alert('Error: ' + err.message);
  }
}

// ============================================================
//  Create listing
// ============================================================
if (createListingBtn) {
  createListingBtn.addEventListener('click', () => {
    createForm.reset();
    if (modalError) modalError.classList.add('hidden');
    createModal.classList.remove('hidden');
  });
}

function closeCreateModal() {
  if (createModal) createModal.classList.add('hidden');
}

if (closeModal) closeModal.addEventListener('click', closeCreateModal);
if (cancelModal) cancelModal.addEventListener('click', closeCreateModal);
if (createModal) createModal.addEventListener('click', (e) => {
  if (e.target === createModal) closeCreateModal();
});

if (createForm) {
  createForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (modalError) modalError.classList.add('hidden');

    const title = $('listingTitle').value.trim();
    const price = parseFloat($('listingPrice').value);
    const category = $('listingCategory').value;
    const condition = $('listingCondition').value;
    const description = $('listingDescription').value.trim();
    const contact = $('listingContact').value.trim();

    if (!title || isNaN(price) || !category || !condition || !contact) {
      return showModalError('Please fill in all required fields.');
    }

    const payload = {
      title,
      description,
      price,
      category: category.toUpperCase(),
      condition: condition.toUpperCase(),
      contact
    };

    try {
      const res = await fetch(`${API}/marketplace/listings`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return showModalError(data.message || 'Create failed');

      await loadListings();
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
      currentSearch = searchInput.value.trim();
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
loadListings();