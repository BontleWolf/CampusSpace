// ============================================================
//  Staff Profile — wired to backend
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
const logoutActionBtn = $('logoutActionBtn');

const profileAvatar = $('profileAvatar');
const profileName = $('profileName');
const profileStaffNumber = $('profileStaffNumber');
const profileMeta = $('profileMeta');
const topbarAvatar = $('topbarAvatar');

const editProfileBtn = $('editProfileBtn');
const editModal = $('editModal');
const closeEdit = $('closeEdit');
const cancelEdit = $('cancelEdit');
const editForm = $('editForm');
const editError = $('editError');

const editOfficeHoursBtn = $('editOfficeHoursBtn');
const officeModal = $('officeModal');
const closeOffice = $('closeOffice');
const cancelOffice = $('cancelOffice');
const officeForm = $('officeForm');
const officeError = $('officeError');

const officeHoursPrimary = $('officeHoursPrimary');
const officeHoursSub = $('officeHoursSub');

const directoryToggle = $('directoryToggle');
const emailToggle = $('emailToggle');
const officeToggle = $('officeToggle');
const directoryStatus = $('directoryStatus');
const emailStatus = $('emailStatus');
const officeStatus = $('officeStatus');

// ---------- State ----------
let currentUser = null;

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
if (window.innerWidth < 900) { sidebar.classList.add('collapsed'); main.classList.add('expanded'); }

function doLogout() {
  if (!confirm('Are you sure you want to log out?')) return;
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = 'login.html';
}
if (logoutBtn) logoutBtn.addEventListener('click', doLogout);
if (logoutActionBtn) logoutActionBtn.addEventListener('click', doLogout);

// ============================================================
//  Load profile from backend
// ============================================================
async function loadProfile() {
  try {
    const res = await fetch(`${API}/auth/me`, { headers: authHeaders() });
    if (res.status === 401 || res.status === 403) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = 'login.html';
      return;
    }
    if (!res.ok) throw new Error('Failed to load profile');
    currentUser = await res.json();
    renderProfile();
  } catch (err) {
    console.error(err);
    profileName.textContent = 'Could not load profile';
    profileMeta.textContent = err.message || '';
  }
}

// ============================================================
//  Render
// ============================================================
function renderProfile() {
  if (!currentUser) return;

  const fullName = `${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim() || 'Staff Member';
  profileAvatar.textContent = getInitials(fullName);
  profileName.textContent = fullName;
  profileStaffNumber.textContent = currentUser.staffNumber
    ? `Staff · ${currentUser.staffNumber}`
    : 'Staff';

  const metaParts = [];
  if (currentUser.department) metaParts.push(currentUser.department);
  if (currentUser.faculty) metaParts.push(currentUser.faculty);
  profileMeta.textContent = metaParts.join(' · ') || 'Staff Member';

  topbarAvatar.textContent = (currentUser.firstName || 'S').charAt(0).toUpperCase();

  setText('infoFirstName', currentUser.firstName);
  setText('infoLastName', currentUser.lastName);
  setText('infoEmail', currentUser.email);
  setText('infoPhone', currentUser.phoneNumber);

  setText('infoStaffNumber', currentUser.staffNumber);
  setText('infoDepartment', currentUser.department);
  setText('infoFaculty', currentUser.faculty);
  setText('infoOffice', currentUser.officeLocation);
  setText('infoOfficeHours', buildOfficeHoursString());

  renderOfficeHoursCard();
}

function setText(id, value) {
  const el = $(id);
  if (el) el.textContent = value || '—';
}

function getInitials(name) {
  if (!name) return '?';
  return name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
}

// ============================================================
//  Office hours helpers (read from currentUser)
// ============================================================
function officeHoursObject() {
  return {
    monday:    currentUser.officeHoursMonday || '',
    tuesday:   currentUser.officeHoursTuesday || '',
    wednesday: currentUser.officeHoursWednesday || '',
    thursday:  currentUser.officeHoursThursday || '',
    friday:    currentUser.officeHoursFriday || '',
    notes:     currentUser.officeHoursNotes || '',
  };
}

function buildOfficeHoursString() {
  const oh = officeHoursObject();
  const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
  const parts = [];
  days.forEach(day => {
    if (oh[day]) {
      const label = day.charAt(0).toUpperCase() + day.slice(1);
      parts.push(`${label}: ${oh[day]}`);
    }
  });
  return parts.length > 0 ? parts.join(' · ') : '—';
}

function renderOfficeHoursCard() {
  const oh = officeHoursObject();
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
  const todayHours = oh[today];

  if (todayHours) {
    officeHoursPrimary.textContent = `Today (${capitalize(today)}): ${todayHours}`;
    officeHoursSub.textContent = oh.notes || 'Walk in during these hours — no appointment needed.';
    officeHoursSub.classList.add('has-hours');
  } else {
    const hasAnyHours = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'].some(d => oh[d]);
    if (hasAnyHours) {
      officeHoursPrimary.textContent = 'No office hours today';
      officeHoursSub.textContent = buildOfficeHoursString();
      officeHoursSub.classList.add('has-hours');
    } else {
      officeHoursPrimary.textContent = 'Not set';
      officeHoursSub.textContent = 'Set your office hours so students know when to visit.';
      officeHoursSub.classList.remove('has-hours');
    }
  }
}

function capitalize(str) { return str.charAt(0).toUpperCase() + str.slice(1); }

// ============================================================
//  Office hours modal — save via PUT /me
// ============================================================
if (editOfficeHoursBtn) editOfficeHoursBtn.addEventListener('click', openOfficeModal);

function openOfficeModal() {
  if (!currentUser) return;
  $('officeDay1').value = currentUser.officeHoursMonday || '';
  $('officeDay2').value = currentUser.officeHoursTuesday || '';
  $('officeDay3').value = currentUser.officeHoursWednesday || '';
  $('officeDay4').value = currentUser.officeHoursThursday || '';
  $('officeDay5').value = currentUser.officeHoursFriday || '';
  $('officeNotes').value = currentUser.officeHoursNotes || '';
  officeError.classList.add('hidden');
  officeModal.classList.remove('hidden');
}

function closeOfficeModal() { officeModal.classList.add('hidden'); }

if (closeOffice) closeOffice.addEventListener('click', closeOfficeModal);
if (cancelOffice) cancelOffice.addEventListener('click', closeOfficeModal);
if (officeModal) officeModal.addEventListener('click', (e) => { if (e.target === officeModal) closeOfficeModal(); });

if (officeForm) {
  officeForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    officeError.classList.add('hidden');

    const payload = {
      officeHoursMonday:    $('officeDay1').value.trim(),
      officeHoursTuesday:   $('officeDay2').value.trim(),
      officeHoursWednesday: $('officeDay3').value.trim(),
      officeHoursThursday:  $('officeDay4').value.trim(),
      officeHoursFriday:    $('officeDay5').value.trim(),
      officeHoursNotes:     $('officeNotes').value.trim(),
    };

    try {
      const res = await fetch(`${API}/auth/me`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || 'Save failed');
      }
      await loadProfile();
      closeOfficeModal();
    } catch (err) {
      officeError.textContent = err.message || 'Could not save office hours';
      officeError.classList.remove('hidden');
    }
  });
}

// ============================================================
//  Privacy settings — localStorage (no backend column yet)
// ============================================================
function loadPrivacySettings() {
  const settings = JSON.parse(localStorage.getItem('staffPrivacySettings') || '{}');
  directoryToggle.checked = !!settings.directoryListing;
  emailToggle.checked = !!settings.showEmail;
  officeToggle.checked = !!settings.showOffice;
  updateStatusPills();
}

function savePrivacySettings() {
  const settings = {
    directoryListing: directoryToggle.checked,
    showEmail: emailToggle.checked,
    showOffice: officeToggle.checked,
  };
  localStorage.setItem('staffPrivacySettings', JSON.stringify(settings));
  updateStatusPills();
}

function updateStatusPills() {
  setPill(directoryStatus, directoryToggle.checked, 'Listed', 'Hidden');
  setPill(emailStatus, emailToggle.checked, 'On', 'Off');
  setPill(officeStatus, officeToggle.checked, 'On', 'Off');
  emailToggle.disabled = !directoryToggle.checked;
  officeToggle.disabled = !directoryToggle.checked;
  [emailToggle, officeToggle].forEach(t => {
    t.parentElement.parentElement.style.opacity = directoryToggle.checked ? '1' : '0.5';
  });
}

function setPill(el, active, onText, offText) {
  el.textContent = active ? onText : offText;
  el.classList.toggle('on', active);
  el.classList.toggle('off', !active);
}

directoryToggle.addEventListener('change', savePrivacySettings);
emailToggle.addEventListener('change', savePrivacySettings);
officeToggle.addEventListener('change', savePrivacySettings);

// ============================================================
//  Edit Profile modal
// ============================================================
if (editProfileBtn) editProfileBtn.addEventListener('click', openEdit);

function openEdit() {
  if (!currentUser) return;
  $('editFirstName').value = currentUser.firstName || '';
  $('editLastName').value = currentUser.lastName || '';
  $('editPhone').value = currentUser.phoneNumber || '';
  $('editDepartment').value = currentUser.department || '';
  $('editOffice').value = currentUser.officeLocation || '';
  $('editEmail').value = currentUser.email || '';
  editError.classList.add('hidden');
  editModal.classList.remove('hidden');
}

function closeEditModal() { editModal.classList.add('hidden'); }

if (closeEdit) closeEdit.addEventListener('click', closeEditModal);
if (cancelEdit) cancelEdit.addEventListener('click', closeEditModal);
if (editModal) editModal.addEventListener('click', (e) => { if (e.target === editModal) closeEditModal(); });

if (editForm) {
  editForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    editError.classList.add('hidden');

    const firstName = $('editFirstName').value.trim();
    const lastName = $('editLastName').value.trim();

    if (!firstName || !lastName) {
      editError.textContent = 'First and last name are required.';
      editError.classList.remove('hidden');
      return;
    }

    const payload = {
      firstName,
      lastName,
      phoneNumber: $('editPhone').value.trim(),
      department: $('editDepartment').value.trim(),
      officeLocation: $('editOffice').value.trim(),
    };

    try {
      const res = await fetch(`${API}/auth/me`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || 'Save failed');
      }
      await loadProfile();
      closeEditModal();
    } catch (err) {
      editError.textContent = err.message || 'Could not save profile';
      editError.classList.remove('hidden');
    }
  });
}

// ============================================================
//  Escape key
// ============================================================
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (editModal && !editModal.classList.contains('hidden')) closeEditModal();
  if (officeModal && !officeModal.classList.contains('hidden')) closeOfficeModal();
});

// ============================================================
//  Init
// ============================================================
loadProfile();
loadPrivacySettings();