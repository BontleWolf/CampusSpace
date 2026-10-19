// ---------- Element refs ----------
const form          = document.getElementById('resetForm');
const newPassword   = document.getElementById('newPassword');
const confirmPw     = document.getElementById('confirmPassword');
const submitBtn     = document.getElementById('submitBtn');
const errorBox      = document.getElementById('errorBox');
const successBox    = document.getElementById('successBox');
const invalidBox    = document.getElementById('invalidTokenBox');
const pwStrength    = document.getElementById('pwStrength');
const pwLabel       = document.getElementById('pwLabel');

// ---------- Read token from URL ----------
// The link in the email looks like:
//   reset-password.html?token=abc123xyz
const params = new URLSearchParams(window.location.search);
const token  = params.get('token');

// ---------- Token presence check (client side only) ----------
// The real validation happens on the backend when the form is submitted.
// Here we just hide the form if there's literally no token in the URL.
if (!token) {
  form.style.display = 'none';
  invalidBox.classList.remove('hidden');
}

// ---------- Password strength meter ----------
function scorePassword(pw) {
  let score = 0;
  if (pw.length >= 8)  score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw))   score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return Math.min(score, 4);
}

function strengthLabel(score) {
  return ['Enter a password', 'Weak', 'Fair', 'Good', 'Strong'][score];
}

newPassword.addEventListener('input', () => {
  const score = scorePassword(newPassword.value);
  if (score === 0) {
    pwStrength.removeAttribute('data-strength');
  } else {
    pwStrength.setAttribute('data-strength', score);
  }
  pwLabel.textContent = strengthLabel(score);
});

// ---------- Submit ----------
form.addEventListener('submit', async (e) => {
  e.preventDefault();

  errorBox.classList.add('hidden');
  successBox.classList.add('hidden');

  const pw1 = newPassword.value;
  const pw2 = confirmPw.value;

  // Local validation
  if (pw1.length < 8) {
    return showError('Password must be at least 8 characters.');
  }
  if (pw1 !== pw2) {
    return showError('Passwords do not match.');
  }

  // ---------- TEMPORARY: simulate success ----------
  submitBtn.disabled = true;
  submitBtn.textContent = 'Resetting…';

  setTimeout(() => {
    successBox.classList.remove('hidden');
    submitBtn.style.display = 'none';
    form.querySelectorAll('.field, .pw-strength').forEach(el => el.style.display = 'none');

    // Redirect after showing success
    setTimeout(() => {
      window.location.href = 'login.html?reset=success';
    }, 2000);
  }, 1200);

  // -----------------------------------------------------------

  /* When backend is ready, replace the block above with:

  submitBtn.disabled = true;
  submitBtn.textContent = 'Resetting…';

  try {
    const res = await fetch('http://localhost:8080/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, newPassword: pw1 })
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      if (res.status === 400 && err.message?.toLowerCase().includes('token')) {
        form.style.display = 'none';
        invalidBox.classList.remove('hidden');
        return;
      }
      throw new Error(err.message || 'Could not reset password.');
    }

    successBox.classList.remove('hidden');
    submitBtn.style.display = 'none';
    form.querySelectorAll('.field, .pw-strength').forEach(el => el.style.display = 'none');

    setTimeout(() => {
      window.location.href = 'login.html?reset=success';
    }, 2000);

  } catch (err) {
    showError(err.message);
    submitBtn.disabled = false;
    submitBtn.textContent = 'Reset Password';
  }

  */
});

function showError(msg) {
  errorBox.textContent = msg;
  errorBox.classList.remove('hidden');
}