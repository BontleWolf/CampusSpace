const tabs = document.querySelectorAll('.tab');
const emailInput = document.querySelector('#email');

tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    tabs.forEach((item) => item.classList.remove('active'));
    tab.classList.add('active');

    emailInput.placeholder = tab.dataset.role === 'student'
      ? 'you@tut4life.ac.za'
      : 'you@tut.ac.za';
  });
});