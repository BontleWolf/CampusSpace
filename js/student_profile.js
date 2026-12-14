// ============================================================
//  Student Profile — wired to backend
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
const profileStudentNumber = $('profileStudentNumber');
const profileMeta = $('profileMeta');
const topbarAvatar = $('topbarAvatar');

const editProfileBtn = $('editProfileBtn');
const editModal = $('editModal');
const closeEdit = $('closeEdit');
const cancelEdit = $('cancelEdit');
const editForm = $('editForm');
const editError = $('editError');

const directoryToggle = $('directoryToggle');
const emailToggle = $('emailToggle');
const phoneToggle = $('phoneToggle');
const directoryStatus = $('directoryStatus');
const emailStatus = $('emailStatus');
const phoneStatus = $('phoneStatus');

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

  const fullName = `${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim() || 'User';
  profileAvatar.textContent = getInitials(fullName);
  profileName.textContent = fullName;

  profileStudentNumber.textContent = currentUser.studentNumber
    ? `Student · ${currentUser.studentNumber}`
    : 'Student';

  const metaParts = [];
  if (currentUser.course) metaParts.push(currentUser.course);
  if (currentUser.yearOfStudy) metaParts.push(`Year ${currentUser.yearOfStudy}`);
  if (currentUser.campus) metaParts.push(`${currentUser.campus} Campus`);
  profileMeta.textContent = metaParts.join(' · ') || 'Student';

  topbarAvatar.textContent = (currentUser.firstName || 'U').charAt(0).toUpperCase();

  setText('infoFirstName', currentUser.firstName);
  setText('infoLastName', currentUser.lastName);
  setText('infoEmail', currentUser.email);
  setText('infoPhone', currentUser.phoneNumber);

  setText('infoStudentNumber', currentUser.studentNumber);
  setText('infoCourse', currentUser.course);
  setText('infoYear', currentUser.yearOfStudy ? `Year ${currentUser.yearOfStudy}` : '');
  setText('infoFaculty', currentUser.faculty);
  setText('infoCampus', currentUser.campus);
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
//  Privacy settings — still localStorage (no backend column yet)
// ============================================================
function loadPrivacySettings() {
  const settings = JSON.parse(localStorage.getItem('privacySettings') || '{}');
  directoryToggle.checked = !!settings.directoryListing;
  emailToggle.checked = !!settings.showEmail;
  phoneToggle.checked = !!settings.showPhone;
  updateStatusPills();
}

function savePrivacySettings() {
  const settings = {
    directoryListing: directoryToggle.checked,
    showEmail: emailToggle.checked,
    showPhone: phoneToggle.checked,
  };
  localStorage.setItem('privacySettings', JSON.stringify(settings));
  updateStatusPills();
}

function updateStatusPills() {
  setPill(directoryStatus, directoryToggle.checked, 'Listed', 'Hidden');
  setPill(emailStatus, emailToggle.checked, 'On', 'Off');
  setPill(phoneStatus, phoneToggle.checked, 'On', 'Off');
  emailToggle.disabled = !directoryToggle.checked;
  phoneToggle.disabled = !directoryToggle.checked;
  [emailToggle, phoneToggle].forEach(t => {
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
phoneToggle.addEventListener('change', savePrivacySettings);

// ============================================================
//  Edit modal
// ============================================================
editProfileBtn.addEventListener('click', openEdit);

function openEdit() {
  if (!currentUser) return;
  $('editFirstName').value = currentUser.firstName || '';
  $('editLastName').value = currentUser.lastName || '';
  $('editPhone').value = currentUser.phoneNumber || '';
  $('editCourse').value = currentUser.course || '';
  $('editYear').value = currentUser.yearOfStudy || '';
  $('editCampus').value = currentUser.campus || '';
  $('editEmail').value = currentUser.email || '';

  editError.classList.add('hidden');
  editModal.classList.remove('hidden');
}

function closeEditModal() { editModal.classList.add('hidden'); }

closeEdit.addEventListener('click', closeEditModal);
cancelEdit.addEventListener('click', closeEditModal);
editModal.addEventListener('click', (e) => { if (e.target === editModal) closeEditModal(); });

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
    course: $('editCourse').value.trim(),
    yearOfStudy: $('editYear').value,
    campus: $('editCampus').value,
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
    await loadProfile();          // re-fetch to refresh every field from DB
    closeEditModal();
  } catch (err) {
    editError.textContent = err.message || 'Could not save profile';
    editError.classList.remove('hidden');
  }
});

// ============================================================
//  Escape key
// ============================================================
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !editModal.classList.contains('hidden')) closeEditModal();
});

// ============================================================
//  Init
// ============================================================
loadProfile();
loadPrivacySettings();