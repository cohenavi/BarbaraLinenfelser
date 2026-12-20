import { initObituary } from './obituary.js';
import { initHeroAndGallery } from './gallery.js';
import { initMediaSections } from './mediaSections.js';
import { initServiceDetails, initGuestbook } from './serviceAndMemories.js';

/**
 * Adapts the sticky 64px header's translucent theme ("dark" or "light")
 * to seamlessly match whichever band is currently beneath it.
 */
function initAdaptiveHeader() {
  const header = document.getElementById('site-header');
  if (!header) return;

  const bands = Array.from(document.querySelectorAll('[data-band-theme]'));
  const navLinks = Array.from(document.querySelectorAll('.site-nav__link'));

  function syncHeaderTheme() {
    const probeY = header.offsetHeight + 8;
    let activeBand = null;

    for (const band of bands) {
      if (band.hidden) continue;
      const rect = band.getBoundingClientRect();
      if (rect.top <= probeY && rect.bottom > probeY) {
        activeBand = band;
        break;
      }
    }

    if (activeBand) {
      const theme = activeBand.getAttribute('data-band-theme') || 'dark';
      header.setAttribute('data-theme', theme);

      const activeId = activeBand.id;
      navLinks.forEach((link) => {
        const targetId = link.getAttribute('href')?.replace(/^#/, '');
        link.setAttribute('aria-current', String(Boolean(activeId && targetId === activeId)));
      });
    }
  }

  let ticking = false;
  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(() => {
        syncHeaderTheme();
        ticking = false;
      });
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  syncHeaderTheme();
}

function initMobileMenu() {
  const toggleBtn = document.getElementById('mobile-menu-toggle');
  const drawer = document.getElementById('mobile-menu-drawer');
  if (!toggleBtn || !drawer) return;

  function setOpen(open) {
    drawer.hidden = !open;
    toggleBtn.setAttribute('aria-expanded', String(open));
    toggleBtn.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
  }

  toggleBtn.addEventListener('click', () => {
    const isOpen = toggleBtn.getAttribute('aria-expanded') === 'true';
    setOpen(!isOpen);
  });

  drawer.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setOpen(false));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && toggleBtn.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      toggleBtn.focus();
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth >= 768 && !drawer.hidden) {
      setOpen(false);
    }
  });
}

function boot() {
  initObituary();
  initHeroAndGallery();
  initMediaSections();
  initServiceDetails();
  initGuestbook();
  initMobileMenu();
  initAdaptiveHeader();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
