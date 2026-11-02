// ============================================================
//  Admin Profile — account info, activity summary, security
// ============================================================

// ---------- Element refs ----------
const sidebar = document.getElementById('sidebar');
const main = document.getElementById('main');
const toggleBtn = document.getElementById('sidebarToggle');
const logoutBtn = document.getElementById('logoutBtn');
const logoutActionBtn = document.getElementById('logoutActionBtn');
const pendingBadge = document.getElementById('pendingBadge');

const profileAvatar = document.getElementById('profileAvatar');
const profileName = document.getElementById('profileName');
const profileBadge = document.getElementById('profileBadge');
const profileMeta = document.getElementById('profileMeta');
const topbarAvatar = document.getElementById('topbarAvatar');

const editProfileBtn = document.getElementById('editProfileBtn');
const editModal = document.getElementById('editModal');
const closeEdit = document.getElementById('closeEdit');
const cancelEdit = document.getElementById('cancelEdit');
const editForm = document.getElementById('editForm');
const editError = document.getElementById('editError');

const statApprovals = document.getElementById('statApprovals');
const statRejections = document.getElementById('statRejections');
const statDeletions = document.getElementById('statDeletions');
const statTotal = document.getElementById('statTotal');
const recentActivity = document.getElementById('recentActivity');

// ---------- Current admin ----------
function getCurrentAdmin() {
  try {
    const raw = localStorage.getItem('adminUser');
    if (raw) return JSON.parse(raw);
  } catch {}
  return {
    firstName: 'Super',
    lastName: 'Admin',
    email: 'admin@campusspace.local',
    phoneNumber: '012 382 5000',
    role: 'SUPER_ADMIN',
    createdAt: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString(),
  };
}

let currentAdmin = getCurrentAdmin();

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

function doLogout() {
  if (!confirm('Are you sure you want to log out?')) return;
  localStorage.removeItem('token');
  localStorage.removeItem('adminUser');
  window.location.href = 'index.html';
}

logoutBtn.addEventListener('click', doLogout);
logoutActionBtn.addEventListener('click', doLogout);

// ============================================================
//  Pending badge
// ============================================================
function updatePendingBadge() {
  try {
    const users = JSON.parse(localStorage.getItem('campusUsers') || '[]');
    const pending = users.filter(u => u.status === 'PENDING').length;
    pendingBadge.textContent = pending;
    pendingBadge.setAttribute('data-count', pending);
  } catch {}
}

// ============================================================
//  Render profile
// ============================================================
function renderProfile() {
  const fullName = `${currentAdmin.firstName || ''} ${currentAdmin.lastName || ''}`.trim() || 'Admin';
  const initials = getInitials(fullName);

  profileAvatar.textContent = initials;
  profileName.textContent = fullName;

  const roleLabel = {
    SUPER_ADMIN: 'Super Admin',
    ADMIN: 'Admin',
    FACULTY_ADMIN: 'Faculty Admin',
  }[currentAdmin.role] || 'Admin';

  profileBadge.textContent = roleLabel;

  profileMeta.textContent = `${currentAdmin.email} · Member since ${formatDateLong(currentAdmin.createdAt)}`;
  topbarAvatar.textContent = (currentAdmin.firstName || 'A').charAt(0).toUpperCase();

  // Info list
  setText('infoFirstName', currentAdmin.firstName);
  setText('infoLastName', currentAdmin.lastName);
  setText('infoEmail', currentAdmin.email);
  setText('infoPhone', currentAdmin.phoneNumber);
  setText('infoRole', roleLabel);
  setText('infoMemberSince', formatDateLong(currentAdmin.createdAt));
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value || '—';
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

// ============================================================
//  Activity summary
// ============================================================
function renderActivity() {
  let log = [];
  try {
    log = JSON.parse(localStorage.getItem('campusAuditLog') || '[]');
  } catch {}

  // Count by action type
  const approvals = log.filter(e => e.actionType === 'approve').length;
  const rejections = log.filter(e => e.actionType === 'reject').length;
  const deletions = log.filter(e => e.actionType === 'delete').length;

  statApprovals.textContent = approvals;
  statRejections.textContent = rejections;
  statDeletions.textContent = deletions;
  statTotal.textContent = log.length;

  // Recent 4 actions
  recentActivity.innerHTML = '';

  if (log.length === 0) {
    recentActivity.innerHTML = '<p class="empty-hint">No recent activity yet.</p>';
    return;
  }

  const recent = log.slice(-4).reverse();

  recent.forEach(entry => {
    const item = document.createElement('div');
    item.className = 'activity-recent-item';
    item.innerHTML = `
      <span class="activity-recent-dot"></span>
      <div class="activity-recent-text">
        ${escapeHtml(entry.description || 'Performed an action')}
        <div class="activity-recent-time">${formatRelativeTime(entry.timestamp)}</div>
      </div>
    `;
    recentActivity.appendChild(item);
  });
}

// ============================================================
//  Edit Profile modal
// ============================================================
editProfileBtn.addEventListener('click', openEdit);

function openEdit() {
  document.getElementById('editFirstName').value = currentAdmin.firstName || '';
  document.getElementById('editLastName').value = currentAdmin.lastName || '';
  document.getElementById('editPhone').value = currentAdmin.phoneNumber || '';
  document.getElementById('editEmail').value = currentAdmin.email || '';

  editError.classList.add('hidden');
  editModal.classList.remove('hidden');
}

function closeEditModal() {
  editModal.classList.add('hidden');
}

closeEdit.addEventListener('click', closeEditModal);
cancelEdit.addEventListener('click', closeEditModal);
editModal.addEventListener('click', (e) => {
  if (e.target === editModal) closeEditModal();
});

editForm.addEventListener('submit', (e) => {
  e.preventDefault();
  editError.classList.add('hidden');

  const firstName = document.getElementById('editFirstName').value.trim();
  const lastName = document.getElementById('editLastName').value.trim();

  if (!firstName || !lastName) {
    editError.textContent = 'First and last name are required.';
    editError.classList.remove('hidden');
    return;
  }

  currentAdmin.firstName = firstName;
  currentAdmin.lastName = lastName;
  currentAdmin.phoneNumber = document.getElementById('editPhone').value.trim();

  localStorage.setItem('adminUser', JSON.stringify(currentAdmin));

  renderProfile();
  closeEditModal();
});

// ============================================================
//  Escape key
// ============================================================
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !editModal.classList.contains('hidden')) {
    closeEditModal();
  }
});

// ============================================================
//  Change Password Modal
// ============================================================
const changePasswordBtn = document.getElementById('changePasswordBtn');
const passwordModal = document.getElementById('passwordModal');
const closePasswordModal = document.getElementById('closePasswordModal');
const cancelPasswordModal = document.getElementById('cancelPasswordModal');
const sendResetBtn = document.getElementById('sendResetBtn');
const resetEmail = document.getElementById('resetEmail');
const passwordModalError = document.getElementById('passwordModalError');
const passwordFormStep = document.getElementById('passwordFormStep');
const passwordSuccessStep = document.getElementById('passwordSuccessStep');
const passwordSuccessMessage = document.getElementById('passwordSuccessMessage');
const closePasswordSuccess = document.getElementById('closePasswordSuccess');

// Open modal
if (changePasswordBtn) {
  changePasswordBtn.addEventListener('click', () => {
    // Pre-fill email from current user
    const email = (typeof currentUser !== 'undefined' && currentUser?.email)
      || (typeof currentAdmin !== 'undefined' && currentAdmin?.email)
      || '';

    resetEmail.value = email;

    // Reset to form state
    passwordFormStep.classList.remove('hidden');
    passwordSuccessStep.classList.add('hidden');
    passwordModalError.classList.add('hidden');
    sendResetBtn.disabled = false;
    sendResetBtn.textContent = 'Send Reset Link';

    passwordModal.classList.remove('hidden');
  });
}

// Close handlers
function closePassword() {
  passwordModal.classList.add('hidden');
}

if (closePasswordModal) closePasswordModal.addEventListener('click', closePassword);
if (cancelPasswordModal) cancelPasswordModal.addEventListener('click', closePassword);
if (closePasswordSuccess) closePasswordSuccess.addEventListener('click', closePassword);

if (passwordModal) {
  passwordModal.addEventListener('click', (e) => {
    if (e.target === passwordModal) closePassword();
  });
}

// Send reset link
if (sendResetBtn) {
  sendResetBtn.addEventListener('click', () => {
    passwordModalError.classList.add('hidden');

    const email = resetEmail.value.trim().toLowerCase();

    if (!email) {
      passwordModalError.textContent = 'Please enter your email address.';
      passwordModalError.classList.remove('hidden');
      return;
    }

    // Basic email validation
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      passwordModalError.textContent = 'Please enter a valid email address.';
      passwordModalError.classList.remove('hidden');
      return;
    }

    // Show "sending" state
    sendResetBtn.disabled = true;
    sendResetBtn.textContent = 'Sending…';

    // Simulate sending
    setTimeout(() => {
      // Generate demo token
      const token = 'demo_' + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);

      // Store for validation on reset-password page
      try {
        const pendingResets = JSON.parse(localStorage.getItem('campusPasswordResets') || '{}');
        pendingResets[token] = {
          email,
          createdAt: new Date().toISOString(),
          expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        };
        localStorage.setItem('campusPasswordResets', JSON.stringify(pendingResets));
      } catch {}

      // Log demo link to console
      console.log('%c🔗 DEMO — this is the link that would be in the email:', 'color: #D2232A; font-weight: bold; font-size: 14px;');
      console.log(`${window.location.origin}/reset-password.html?token=${token}&email=${encodeURIComponent(email)}`);

      // Switch to success state
      passwordSuccessMessage.textContent = `If an account exists for ${email}, a reset link has been sent. Check your inbox (and spam folder).`;
      passwordFormStep.classList.add('hidden');
      passwordSuccessStep.classList.remove('hidden');
    }, 1000);
  });
}

// Escape key closes modal
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && passwordModal && !passwordModal.classList.contains('hidden')) {
    closePassword();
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

function formatDateLong(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-ZA', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatRelativeTime(iso) {
  if (!iso) return '';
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
//  Init
// ============================================================
updatePendingBadge();
renderProfile();
renderActivity();