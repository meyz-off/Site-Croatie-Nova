const navToggle = document.getElementById('navToggle');
const mainNav = document.getElementById('mainNav');

if (navToggle && mainNav) {
  navToggle.addEventListener('click', () => {
    const isOpen = mainNav.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', String(isOpen));
    navToggle.setAttribute('aria-label', isOpen ? 'Fermer le menu' : 'Ouvrir le menu');
  });
}

const stats = {
  statMembres: 'XX',
  statVilles: 'X',
  statClaims: 'XXX',
  statPower: 'XXX'
};

Object.entries(stats).forEach(([id, value]) => {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
});
