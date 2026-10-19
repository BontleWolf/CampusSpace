const form = document.getElementById('forgotForm');
const emailInput = document.getElementById('email');
const submitBtn = document.getElementById('submitBtn');
const errorBox = document.getElementById('errorBox');
const successBox = document.getElementById('successBox');
const successMessage = document.getElementById('successMessage');

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  errorBox.classList.add('hidden');
  successBox.classList.add('hidden');

  const email = emailInput.value.trim().toLowerCase();

  if (!email) {
    return showError('Please enter your email address.');
  }

  // ---------- TEMPORARY: simulate success until backend is wired ----------
  submitBtn.disabled = true;
  submitBtn.textContent = 'Sending…';

  setTimeout(() => {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Send Reset Link';
    successMessage.textContent =
      `If an account exists for ${email}, a reset link has been sent. Check your inbox (and spam folder).`;
    successBox.classList.remove('hidden');
    form.reset();
  }, 1200);

  // -----------------------------------------------------------

  /* When backend is ready, replace the block above with:

  submitBtn.disabled = true;
  submitBtn.textContent = 'Sending…';

  try {
    const res = await fetch('http://localhost:8080/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });

    // Always show success — do not reveal whether the email exists (security best practice)
    successMessage.textContent =
      `If an account exists for ${email}, a reset link has been sent. Check your inbox (and spam folder).`;
    successBox.classList.remove('hidden');
    form.reset();
  } catch (err) {
    showError('Something went wrong. Please try again.');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Send Reset Link';
  }

  */
});

function showError(msg) {
  errorBox.textContent = msg;
  errorBox.classList.remove('hidden');
  successBox.classList.add('hidden');
}