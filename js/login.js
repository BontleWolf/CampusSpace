// ============================================================
//  Login — posts to real backend, stores JWT, redirects by role :)
// ============================================================

const tabs = document.querySelectorAll('.tab');
const emailInput = document.querySelector('#email');
const form = document.getElementById('loginForm');
const errorBox = document.getElementById('errorBox');

let selectedRole = 'student';

// ---------- Tab switcher ----------
tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    tabs.forEach((item) => item.classList.remove('active'));
    tab.classList.add('active');
    selectedRole = tab.dataset.role;

    emailInput.placeholder = selectedRole === 'student'
      ? 'you@tut4life.ac.za'
      : 'you@tut.ac.za';

    if (errorBox) errorBox.classList.add('hidden');
  });
});

// ---------- Submit handler ----------
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (errorBox) errorBox.classList.add('hidden');

  const email = emailInput.value.trim().toLowerCase();
  const password = document.getElementById('password').value;

  if (!email || !password) {
    return showError('Please enter your email and password.');
  }

  const submitBtn = form.querySelector('button[type="submit"]');
  const originalText = submitBtn.textContent;
  submitBtn.disabled = true;
  submitBtn.textContent = 'Logging in…';

  try {
    const res = await fetch('http://localhost:8080/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();

    // Backend returns 200 even on failed login, with a message but no token
    if (!data.token) {
      throw new Error(data.message || 'Invalid email or password');
    }

    // Save token + user info
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify({
      userId: data.userId,
      email: data.email,
      firstName: data.firstName,
      lastName: data.lastName,
      role: data.role,
    }));

    // Redirect by role
    if (data.role === 'STUDENT') {
      window.location.href = 'student_dashboard.html';
    } else if (data.role === 'STAFF' || data.role === 'LECTURER') {
      window.location.href = 'staff_dashboard.html';
    } else if (data.role === 'ADMIN') {
      window.location.href = 'admin_dashboard.html';
    } else {
      window.location.href = 'student_dashboard.html';
    }
  } catch (err) {
    showError(err.message || 'Cannot reach server. Is the backend running?');
    submitBtn.disabled = false;
    submitBtn.textContent = originalText;
  }
});

function showError(msg) {
  if (!errorBox) {
    alert(msg);
    return;
  }
  errorBox.textContent = msg;
  errorBox.classList.remove('hidden');
}