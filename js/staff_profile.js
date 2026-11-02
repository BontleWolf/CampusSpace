// ============================================================
//  Staff Profile — load, edit, office hours, privacy
// ============================================================

// ---------- Element refs ----------
const sidebar = document.getElementById('sidebar');
const main = document.getElementById('main');
const toggleBtn = document.getElementById('sidebarToggle');
const logoutBtn = document.getElementById('logoutBtn');
const logoutActionBtn = document.getElementById('logoutActionBtn');

const profileAvatar = document.getElementById('profileAvatar');
const profileName = document.getElementById('profileName');
const profileStaffNumber = document.getElementById('profileStaffNumber');
const profileMeta = document.getElementById('profileMeta');
const topbarAvatar = document.getElementById('topbarAvatar');

const editProfileBtn = document.getElementById('editProfileBtn');
const editModal = document.getElementById('editModal');
const closeEdit = document.getElementById('closeEdit');
const cancelEdit = document.getElementById('cancelEdit');
const editForm = document.getElementById('editForm');
const editError = document.getElementById('editError');

const editOfficeHoursBtn = document.getElementById('editOfficeHoursBtn');
const officeModal = document.getElementById('officeModal');
const closeOffice = document.getElementById('closeOffice');
const cancelOffice = document.getElementById('cancelOffice');
const officeForm = document.getElementById('officeForm');
const officeError = document.getElementById('officeError');

const officeHoursPrimary = document.getElementById('officeHoursPrimary');
const officeHoursSub = document.getElementById('officeHoursSub');

// Privacy toggles
const directoryToggle = document.getElementById('directoryToggle');
const emailToggle = document.getElementById('emailToggle');
const officeToggle = document.getElementById('officeToggle');
const directoryStatus = document.getElementById('directoryStatus');
const emailStatus = document.getElementById('emailStatus');
const officeStatus = document.getElementById('officeStatus');

// ============================================================
//  Current user
// ============================================================
function getCurrentUser() {
  try {
    const raw = localStorage.getItem('user');
    if (raw) return JSON.parse(raw);
  } catch {}
  return {
    firstName: 'Thabo',
    lastName: 'Nkosi',
    email: 'thabo.nkosi@tut.ac.za',
    phoneNumber: '012 382 5000',
    staffNumber: 'STF123456',
    department: 'Computer Science',
    faculty: 'Faculty of ICT',
    officeLocation: 'Building 5, Room 210',
    officeHours: '',
    role: 'LECTURER',
    createdAt: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString(),
  };
}

let currentUser = getCurrentUser();

// Office hours structured data
let officeHoursData = loadOfficeHours();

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
  const fullName = `${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim() || 'Staff Member';
  const initials = getInitials(fullName);

  profileAvatar.textContent = initials;
  profileName.textContent = fullName;
  profileStaffNumber.textContent = currentUser.staffNumber
    ? `Staff · ${currentUser.staffNumber}`
    : 'Staff';

  const metaParts = [];
  if (currentUser.department) metaParts.push(currentUser.department);
  if (currentUser.faculty) metaParts.push(currentUser.faculty);
  profileMeta.textContent = metaParts.join(' · ') || 'Staff Member';

  topbarAvatar.textContent = (currentUser.firstName || 'S').charAt(0).toUpperCase();

  // Info list — personal
  setText('infoFirstName', currentUser.firstName);
  setText('infoLastName', currentUser.lastName);
  setText('infoEmail', currentUser.email);
  setText('infoPhone', currentUser.phoneNumber);

  // Info list — professional
  setText('infoStaffNumber', currentUser.staffNumber);
  setText('infoDepartment', currentUser.department);
  setText('infoFaculty', currentUser.faculty);
  setText('infoOffice', currentUser.officeLocation);
  setText('infoOfficeHours', buildOfficeHoursString());

  // Office hours card
  renderOfficeHoursCard();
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
//  Office hours
// ============================================================
function loadOfficeHours() {
  try {
    const raw = localStorage.getItem('staffOfficeHours');
    if (raw) return JSON.parse(raw);
  } catch {}
  return {
    monday: '',
    tuesday: '',
    wednesday: '',
    thursday: '',
    friday: '',
    notes: '',
  };
}

function saveOfficeHours() {
  localStorage.setItem('staffOfficeHours', JSON.stringify(officeHoursData));
}

function buildOfficeHoursString() {
  const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
  const parts = [];
  days.forEach(day => {
    if (officeHoursData[day]) {
      const label = day.charAt(0).toUpperCase() + day.slice(1);
      parts.push(`${label}: ${officeHoursData[day]}`);
    }
  });
  return parts.length > 0 ? parts.join(' · ') : '—';
}

function renderOfficeHoursCard() {
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
  const todayHours = officeHoursData[today];

  if (todayHours) {
    officeHoursPrimary.textContent = `Today (${capitalize(today)}): ${todayHours}`;
    officeHoursSub.textContent = officeHoursData.notes || 'Walk in during these hours — no appointment needed.';
    officeHoursSub.classList.add('has-hours');
  } else {
    const hasAnyHours = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday']
      .some(d => officeHoursData[d]);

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

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// Office hours modal
editOfficeHoursBtn.addEventListener('click', openOfficeModal);

function openOfficeModal() {
  document.getElementById('officeDay1').value = officeHoursData.monday || '';
  document.getElementById('officeDay2').value = officeHoursData.tuesday || '';
  document.getElementById('officeDay3').value = officeHoursData.wednesday || '';
  document.getElementById('officeDay4').value = officeHoursData.thursday || '';
  document.getElementById('officeDay5').value = officeHoursData.friday || '';
  document.getElementById('officeNotes').value = officeHoursData.notes || '';
  officeError.classList.add('hidden');
  officeModal.classList.remove('hidden');
}

function closeOfficeModal() {
  officeModal.classList.add('hidden');
}

closeOffice.addEventListener('click', closeOfficeModal);
cancelOffice.addEventListener('click', closeOfficeModal);
officeModal.addEventListener('click', (e) => {
  if (e.target === officeModal) closeOfficeModal();
});

officeForm.addEventListener('submit', (e) => {
  e.preventDefault();
  officeError.classList.add('hidden');

  officeHoursData.monday = document.getElementById('officeDay1').value.trim();
  officeHoursData.tuesday = document.getElementById('officeDay2').value.trim();
  officeHoursData.wednesday = document.getElementById('officeDay3').value.trim();
  officeHoursData.thursday = document.getElementById('officeDay4').value.trim();
  officeHoursData.friday = document.getElementById('officeDay5').value.trim();
  officeHoursData.notes = document.getElementById('officeNotes').value.trim();

  saveOfficeHours();
  renderProfile();
  closeOfficeModal();
});

// ============================================================
//  Privacy settings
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

  // Sub-toggles are pointless if not listed in directory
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
editProfileBtn.addEventListener('click', openEdit);

function openEdit() {
  document.getElementById('editFirstName').value = currentUser.firstName || '';
  document.getElementById('editLastName').value = currentUser.lastName || '';
  document.getElementById('editPhone').value = currentUser.phoneNumber || '';
  document.getElementById('editDepartment').value = currentUser.department || '';
  document.getElementById('editOffice').value = currentUser.officeLocation || '';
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
  currentUser.department = document.getElementById('editDepartment').value.trim();
  currentUser.officeLocation = document.getElementById('editOffice').value.trim();

  localStorage.setItem('user', JSON.stringify(currentUser));

  renderProfile();
  closeEditModal();
});

// ============================================================
//  Escape closes modals
// ============================================================
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!editModal.classList.contains('hidden')) closeEditModal();
  if (!officeModal.classList.contains('hidden')) closeOfficeModal();
});

// ============================================================
//  Init
// ============================================================
renderProfile();
loadPrivacySettings();