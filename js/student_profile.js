// ============================================================
//  Student Profile — load user, edit, privacy settings
// ============================================================

// ---------- Element refs ----------
const sidebar = document.getElementById('sidebar');
const main = document.getElementById('main');
const toggleBtn = document.getElementById('sidebarToggle');
const logoutBtn = document.getElementById('logoutBtn');
const logoutActionBtn = document.getElementById('logoutActionBtn');

const profileAvatar = document.getElementById('profileAvatar');
const profileName = document.getElementById('profileName');
const profileStudentNumber = document.getElementById('profileStudentNumber');
const profileMeta = document.getElementById('profileMeta');
const topbarAvatar = document.getElementById('topbarAvatar');

const editProfileBtn = document.getElementById('editProfileBtn');
const editModal = document.getElementById('editModal');
const closeEdit = document.getElementById('closeEdit');
const cancelEdit = document.getElementById('cancelEdit');
const editForm = document.getElementById('editForm');
const editError = document.getElementById('editError');

// Privacy toggles
const directoryToggle = document.getElementById('directoryToggle');
const emailToggle = document.getElementById('emailToggle');
const phoneToggle = document.getElementById('phoneToggle');
const directoryStatus = document.getElementById('directoryStatus');
const emailStatus = document.getElementById('emailStatus');
const phoneStatus = document.getElementById('phoneStatus');

// ============================================================
//  Current user
// ============================================================
function getCurrentUser() {
  try {
    const raw = localStorage.getItem('user');
    if (raw) return JSON.parse(raw);
  } catch {}
  // Mock user for testing
  return {
    firstName: 'Thabo',
    lastName: 'Mokoena',
    email: 'thabo.m@tut4life.ac.za',
    phoneNumber: '072 123 4567',
    studentNumber: '221234567',
    course: 'Diploma in Information Technology',
    yearOfStudy: '3',
    faculty: 'Faculty of ICT',
    campus: 'Pretoria',
    role: 'STUDENT',
    createdAt: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString(),
  };
}

let currentUser = getCurrentUser();

// ============================================================
//  Sidebar
// ============================================================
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
  localStorage.removeItem('user');
  window.location.href = 'login.html';
}

logoutBtn.addEventListener('click', doLogout);
logoutActionBtn.addEventListener('click', doLogout);

// ============================================================
//  Render profile
// ============================================================
function renderProfile() {
  const fullName = `${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim() || 'User';
  const initials = getInitials(fullName);

  // Header
  profileAvatar.textContent = initials;
  profileName.textContent = fullName;
  profileStudentNumber.textContent = currentUser.studentNumber
    ? `Student · ${currentUser.studentNumber}`
    : 'Student';

  const metaParts = [];
  if (currentUser.course) metaParts.push(currentUser.course);
  if (currentUser.yearOfStudy) metaParts.push(`Year ${currentUser.yearOfStudy}`);
  if (currentUser.campus) metaParts.push(`${currentUser.campus} Campus`);
  profileMeta.textContent = metaParts.join(' · ') || 'Student';

  // Topbar avatar
  topbarAvatar.textContent = (currentUser.firstName || 'U').charAt(0).toUpperCase();

  // Info list — personal
  setText('infoFirstName', currentUser.firstName);
  setText('infoLastName', currentUser.lastName);
  setText('infoEmail', currentUser.email);
  setText('infoPhone', currentUser.phoneNumber);

  // Info list — academic
  setText('infoStudentNumber', currentUser.studentNumber);
  setText('infoCourse', currentUser.course);
  setText('infoYear', currentUser.yearOfStudy ? `Year ${currentUser.yearOfStudy}` : '');
  setText('infoFaculty', currentUser.faculty);
  setText('infoCampus', currentUser.campus);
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
//  Privacy settings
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

  // Email/phone toggles are pointless if not listed in directory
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
  document.getElementById('editFirstName').value = currentUser.firstName || '';
  document.getElementById('editLastName').value = currentUser.lastName || '';
  document.getElementById('editPhone').value = currentUser.phoneNumber || '';
  document.getElementById('editCourse').value = currentUser.course || '';
  document.getElementById('editYear').value = currentUser.yearOfStudy || '';
  document.getElementById('editCampus').value = currentUser.campus || '';
  document.getElementById('editEmail').value = currentUser.email || '';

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

  currentUser.firstName = firstName;
  currentUser.lastName = lastName;
  currentUser.phoneNumber = document.getElementById('editPhone').value.trim();
  currentUser.course = document.getElementById('editCourse').value.trim();
  currentUser.yearOfStudy = document.getElementById('editYear').value;
  currentUser.campus = document.getElementById('editCampus').value;

  localStorage.setItem('user', JSON.stringify(currentUser));

  renderProfile();
  closeEditModal();
});

// ============================================================
//  Escape closes modal
// ============================================================
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !editModal.classList.contains('hidden')) {
    closeEditModal();
  }
});

// ============================================================
//  Init
// ============================================================
renderProfile();
loadPrivacySettings();