const navToggle = document.getElementById('navToggle');
const mainNav = document.getElementById('mainNav');

function setNavOpen(open) {
  if (!mainNav) return;
  mainNav.classList.toggle('open', open);
  if (navToggle) {
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
  }
}

function closeNav() {
  setNavOpen(false);
}

if (navToggle && mainNav) {
  navToggle.addEventListener('click', e => {
    e.stopPropagation();
    setNavOpen(!mainNav.classList.contains('open'));
  });

  mainNav.addEventListener('click', e => {
    if (e.target.closest('a')) closeNav();
  });

  document.addEventListener('click', e => {
    if (mainNav.classList.contains('open') && !e.target.closest('.site-header')) closeNav();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeNav();
  });
}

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

const toTop = document.createElement('button');
toTop.type = 'button';
toTop.className = 'to-top';
toTop.setAttribute('aria-label', 'Retour en haut de page');
toTop.textContent = '↑';
document.body.appendChild(toTop);

const updateToTop = () => {
  toTop.classList.toggle('visible', window.scrollY > 600);
};

window.addEventListener('scroll', updateToTop, { passive: true });
updateToTop();

toTop.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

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
