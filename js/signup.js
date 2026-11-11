// ============================================================
//  Signup — posting to backend now :)
// ============================================================

// ---------- Element references ----------
const tabs = document.querySelectorAll('.tab');
const studentFields = document.getElementById('studentFields');
const staffFields = document.getElementById('staffFields');
const form = document.getElementById('signupForm');
const emailInput = document.getElementById('email');
const errorBox = document.getElementById('errorBox');
const successBox = document.getElementById('successBox');

let selectedRole = 'student';

// ---------- Tab switcher ----------
tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    tabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    selectedRole = tab.dataset.role;

    emailInput.placeholder = selectedRole === 'student'
      ? 'you@tut4life.ac.za'
      : 'you@tut.ac.za';

    if (selectedRole === 'student') {
      studentFields.classList.remove('hidden');
      staffFields.classList.add('hidden');
    } else {
      studentFields.classList.add('hidden');
      staffFields.classList.remove('hidden');
    }

    hideMessages();
  });
});

// ---------- Helpers ----------
function showError(msg) {
  errorBox.textContent = msg;
  errorBox.classList.remove('hidden');
  successBox.classList.add('hidden');
}

function showSuccess(msg) {
  successBox.textContent = msg;
  successBox.classList.remove('hidden');
  errorBox.classList.add('hidden');
}

function hideMessages() {
  errorBox.classList.add('hidden');
  successBox.classList.add('hidden');
}

// ---------- Submit handler ----------
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideMessages();

  const firstName = document.getElementById('firstName').value.trim();
  const lastName = document.getElementById('lastName').value.trim();
  const email = document.getElementById('email').value.trim().toLowerCase();
  const phoneNumber = document.getElementById('phoneNumber').value.trim();
  const password = document.getElementById('password').value;
  const confirmPassword = document.getElementById('confirmPassword').value;

  // Validation
  if (!firstName || !lastName) return showError('Please enter your first and last name.');
  if (password !== confirmPassword) return showError('Passwords do not match.');
  if (password.length < 8) return showError('Password must be at least 8 characters.');

  if (selectedRole === 'student' && !email.endsWith('@tut4life.ac.za')) {
    return showError('Student email must end with @tut4life.ac.za');
  }
  if (selectedRole === 'staff' && !email.endsWith('@tut.ac.za')) {
    return showError('Staff email must end with @tut.ac.za');
  }

  // Build payload
  const payload = {
    role: selectedRole === 'student' ? 'STUDENT' : 'STAFF',
    firstName,
    lastName,
    email,
    phoneNumber,
    password,
  };

  if (selectedRole === 'student') {
    const studentNumber = document.getElementById('studentNumber').value.trim();
    const course = document.getElementById('course').value.trim();
    const yearOfStudy = document.getElementById('yearOfStudy').value;
    const faculty = document.getElementById('facultyStudent').value;
    const campus = document.getElementById('campusStudent').value;

    if (!studentNumber) return showError('Please enter your student number.');
    if (!course) return showError('Please enter your course.');
    if (!yearOfStudy) return showError('Please select your year of study.');
    if (!faculty) return showError('Please select your faculty.');
    if (!campus) return showError('Please select your campus.');

    payload.studentNumber = studentNumber;
    payload.course = course;
    payload.yearOfStudy = parseInt(yearOfStudy, 10);
    payload.faculty = faculty;
    payload.campus = campus;
  } else {
    const staffNumber = document.getElementById('staffNumber').value.trim();
    const department = document.getElementById('department').value.trim();
    const faculty = document.getElementById('facultyStaff').value;

    if (!staffNumber) return showError('Please enter your staff number.');
    if (!department) return showError('Please enter your department.');
    if (!faculty) return showError('Please select your faculty.');

    payload.staffNumber = staffNumber;
    payload.department = department;
    payload.faculty = faculty;
  }

  // POST to backend
  const submitBtn = form.querySelector('button[type="submit"]');
  const originalText = submitBtn.textContent;
  submitBtn.disabled = true;
  submitBtn.textContent = 'Creating account…';

  try {
    const res = await fetch('http://localhost:8080/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message || 'Signup failed');
    }

    if (data.message && data.message.toLowerCase().includes('created')) {
      showSuccess(data.message + ' You can now close this page and wait for approval.');
      form.reset();
      tabs.forEach(t => t.classList.remove('active'));
      tabs[0].classList.add('active');
      selectedRole = 'student';
      studentFields.classList.remove('hidden');
      staffFields.classList.add('hidden');
    } else {
      showError(data.message || 'Signup failed');
    }
  } catch (err) {
    showError(err.message || 'Cannot reach server. Is the backend running?');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = originalText;
  }
});