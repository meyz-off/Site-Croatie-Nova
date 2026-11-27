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

const copyBtn = document.getElementById('copyIpBtn');
const ipText = document.getElementById('serverIp');

if (copyBtn && ipText) {
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(ipText.textContent.trim());
      copyBtn.textContent = 'Copié !';
      setTimeout(() => {
        copyBtn.textContent = 'Copier';
      }, 1800);
    } catch {
      copyBtn.textContent = 'Copier';
    }
  });
}

const revealEls = document.querySelectorAll('.reveal');

if ('IntersectionObserver' in window && revealEls.length > 0) {
  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  revealEls.forEach(el => observer.observe(el));
} else {
  revealEls.forEach(el => el.classList.add('visible'));
}
