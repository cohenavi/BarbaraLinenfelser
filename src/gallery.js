import captionsConfig from '/captions.json';
import { mediaManager } from './mediaManager.js';

// Automatically resolve Main Photo.jfif from project root first, then ./Photos/
const rootHeroModules = import.meta.glob(
  '/Main Photo.{jfif,jpg,jpeg,png,webp,JFIF,JPG,JPEG,PNG,WEBP}',
  { eager: true, import: 'default' }
);

const photosHeroModules = import.meta.glob(
  '/Photos/Main Photo.{jfif,jpg,jpeg,png,webp,JFIF,JPG,JPEG,PNG,WEBP}',
  { eager: true, import: 'default' }
);

// Public gallery: automatically load all images inside ./Photos/ EXCEPT ./Photos/private/
const galleryModules = import.meta.glob(
  [
    '/Photos/**/*.{jpg,jpeg,jfif,png,webp,JPG,JPEG,JFIF,PNG,WEBP}',
    '!/Photos/private/**',
    '!/Photos/Private/**',
  ],
  { eager: true, import: 'default' }
);

// Private gallery: URLs resolved at build time, never rendered or fetched by the browser until unlocked
const privateGalleryModules = import.meta.glob(
  '/Photos/{private,Private}/**/*.{jpg,jpeg,jfif,png,webp,JPG,JPEG,JFIF,PNG,WEBP}',
  { eager: true, import: 'default' }
);

const MAIN_PHOTO_REGEX = /^main photo\.[^.]+$/i;
const PRIVATE_PATH_REGEX = /^\/Photos\/private\//i;
const PRIVATE_SESSION_KEY = 'barbara_linenfelser_private_photos_unlocked_v1';
// SHA-256 hex digest of normalized family password
const PRIVATE_PASSWORD_HASH =
  'd78fef9ecf3cd6aaf462955831259ad525e1c90a74ecc7886a73ea446244d87c';

function getBasename(filePath) {
  const parts = filePath.split('/');
  return parts[parts.length - 1] || '';
}

function getRelativePhotoKey(filePath) {
  return filePath.replace(/^\/Photos\//i, '');
}

function getFolderEra(filePath) {
  const rel = getRelativePhotoKey(filePath);
  const parts = rel.split('/');
  return parts.length > 1 ? parts[0] : '';
}

function resolveHeroPortraitUrl() {
  const rootValues = Object.values(rootHeroModules);
  if (rootValues.length > 0) return rootValues[0];

  const photoValues = Object.values(photosHeroModules);
  if (photoValues.length > 0) return photoValues[0];

  return '';
}

function createPhotoItem(filePath, url, index, idPrefix, isPrivate) {
  const captionMap = (captionsConfig && captionsConfig.photos) || {};
  const filename = getBasename(filePath);
  const relKey = getRelativePhotoKey(filePath);
  const rawMeta = captionMap[relKey] || captionMap[filename] || null;
  const meta = typeof rawMeta === 'string' ? { caption: rawMeta } : rawMeta || {};

  const caption = (meta.caption || '').trim();
  const people = (meta.people || '').trim();
  const year = meta.year != null ? String(meta.year).trim() : '';
  const contributor = (meta.contributor || '').trim();
  const era = isPrivate ? '' : (meta.era || meta.category || getFolderEra(filePath) || '').trim();
  const alt =
    (meta.alt || '').trim() ||
    caption ||
    (people
      ? `Family photograph featuring ${people}`
      : `${isPrivate ? 'Private family photograph' : 'Family photograph'} of Barbara Eileen Linenfelser (${index + 1})`);

  return {
    id: `${idPrefix}-${index + 1}`,
    url,
    caption,
    people,
    year,
    contributor,
    era,
    alt,
  };
}

function buildPublicGalleryItems() {
  return Object.entries(galleryModules)
    .filter(
      ([filePath]) =>
        !MAIN_PHOTO_REGEX.test(getBasename(filePath)) && !PRIVATE_PATH_REGEX.test(filePath)
    )
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }))
    .map(([filePath, url], index) => createPhotoItem(filePath, url, index, 'photo', false));
}

function buildPrivateGalleryItems() {
  return Object.entries(privateGalleryModules)
    .filter(([filePath]) => !MAIN_PHOTO_REGEX.test(getBasename(filePath)))
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }))
    .map(([filePath, url], index) => createPhotoItem(filePath, url, index, 'private-photo', true));
}

/**
 * Editorial mixed-aspect pattern for desktop 6-column CSS grid:
 * Alternates 2-column bands (span 3) and 3-column bands (span 2) every 5 photos.
 */
function getCardLayoutClass(index, total) {
  if (total === 1) return 'photo-card photo-card--solo';
  if (total === 2 || total === 4) return 'photo-card photo-card--wide';

  const posInCycle = index % 5;
  if (posInCycle < 2) {
    if (index === total - 1 && posInCycle === 0) {
      return 'photo-card photo-card--solo';
    }
    return 'photo-card photo-card--wide';
  }
  return 'photo-card';
}

function renderPhotoGrid(gridEl, photos, lightbox, triggerIdPrefix) {
  const frag = document.createDocumentFragment();
  photos.forEach((photo, index) => {
    const figure = document.createElement('figure');
    figure.className = getCardLayoutClass(index, photos.length);

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'photo-card__trigger';
    trigger.id = `${triggerIdPrefix}-${index + 1}`;
    trigger.setAttribute(
      'aria-label',
      photo.caption
        ? `View photograph: ${photo.caption}`
        : `View photograph ${index + 1} of ${photos.length}`
    );

    const img = document.createElement('img');
    img.className = 'photo-card__img';
    img.src = photo.url;
    img.alt = photo.alt;
    img.loading = index < 4 ? 'eager' : 'lazy';
    img.decoding = 'async';

    trigger.appendChild(img);
    trigger.addEventListener('click', () => lightbox.open(photos, index, trigger));
    figure.appendChild(trigger);

    // Display clean caption/year ONLY when metadata exists (zero filename clutter)
    if (photo.caption || photo.year) {
      const figcaption = document.createElement('figcaption');
      figcaption.className = 'photo-card__caption';

      const captionText = document.createElement('p');
      captionText.className = 'photo-card__caption-text';
      captionText.textContent = photo.caption;
      figcaption.appendChild(captionText);

      if (photo.year) {
        const yearSpan = document.createElement('span');
        yearSpan.className = 'photo-card__year';
        yearSpan.textContent = photo.year;
        figcaption.appendChild(yearSpan);
      }

      figure.appendChild(figcaption);
    }

    frag.appendChild(figure);
  });

  gridEl.replaceChildren(frag);
}

/**
 * Pure-JS SHA-256 fallback used only if crypto.subtle is unavailable
 * (e.g., plain HTTP on a non-localhost LAN IP).
 */
function sha256Fallback(ascii) {
  const rightRotate = (value, amount) => (value >>> amount) | (value << (32 - amount));
  const maxWord = 2 ** 32;
  let result = '';
  const words = [];
  const asciiBitLength = ascii.length * 8;
  const hash = [];
  const k = [];
  let primeCounter = 0;
  const isComposite = {};

  for (let candidate = 2; primeCounter < 64; candidate += 1) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
      hash[primeCounter] = (candidate ** 0.5 * maxWord) | 0;
      k[primeCounter] = (candidate ** (1 / 3) * maxWord) | 0;
      primeCounter += 1;
    }
  }

  let msg = ascii + '\x80';
  while ((msg.length % 64) - 56) msg += '\x00';
  for (let i = 0; i < msg.length; i += 1) {
    const code = msg.charCodeAt(i);
    words[i >> 2] |= code << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;

  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);
    for (let i = 0; i < 64; i += 1) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];
      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash.unshift((temp1 + temp2) | 0);
      hash[4] = (hash[4] + temp1) | 0;
      hash.pop();
    }
    for (let i = 0; i < 8; i += 1) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }

  for (let i = 0; i < 8; i += 1) {
    for (let j = 3; j + 1; j -= 1) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }
  return result;
}

async function sha256Hex(text) {
  if (window.crypto && window.crypto.subtle && typeof TextEncoder !== 'undefined') {
    try {
      const bytes = new TextEncoder().encode(text);
      const digest = await window.crypto.subtle.digest('SHA-256', bytes);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      // Fall through to pure-JS implementation
    }
  }
  return sha256Fallback(text);
}

async function verifyPrivatePassword(rawInput) {
  const normalized = String(rawInput || '').trim().toLowerCase();
  if (!normalized) return false;
  const hash = await sha256Hex(normalized);
  return hash === PRIVATE_PASSWORD_HASH;
}

function initPrivateArchive(lightbox) {
  const triggerRow = document.getElementById('private-archive-trigger-row');
  const toggleBtn = document.getElementById('private-photos-toggle');
  const panel = document.getElementById('private-photos-panel');
  const form = document.getElementById('private-photos-form');
  const input = document.getElementById('private-photos-input');
  const cancelBtn = document.getElementById('private-photos-cancel');
  const errorEl = document.getElementById('private-photos-error');
  const revealedSection = document.getElementById('private-photos-section');
  const privateGrid = document.getElementById('private-photo-grid');
  const emptyNote = document.getElementById('private-gallery-empty-note');
  const lockBtn = document.getElementById('private-photos-lock');

  if (!toggleBtn || !panel || !form || !revealedSection || !privateGrid) return;

  function setError(message) {
    if (!errorEl) return;
    if (message) {
      errorEl.textContent = message;
      errorEl.hidden = false;
    } else {
      errorEl.textContent = '';
      errorEl.hidden = true;
    }
  }

  function closePrompt(restoreFocus = false) {
    panel.hidden = true;
    toggleBtn.setAttribute('aria-expanded', 'false');
    setError('');
    form.reset();
    if (restoreFocus) toggleBtn.focus();
  }

  function revealPrivatePhotos() {
    if (triggerRow) triggerRow.hidden = true;
    panel.hidden = true;
    toggleBtn.setAttribute('aria-expanded', 'false');
    setError('');
    form.reset();

    const privatePhotos = buildPrivateGalleryItems();
    revealedSection.hidden = false;

    if (privatePhotos.length === 0) {
      privateGrid.hidden = true;
      privateGrid.replaceChildren();
      if (emptyNote) emptyNote.hidden = false;
    } else {
      if (emptyNote) emptyNote.hidden = true;
      privateGrid.hidden = false;
      renderPhotoGrid(privateGrid, privatePhotos, lightbox, 'private-gallery-trigger');
    }
  }

  function lockPrivatePhotos() {
    try {
      window.sessionStorage.removeItem(PRIVATE_SESSION_KEY);
    } catch {
      // Ignore sessionStorage restrictions
    }
    lightbox.close();
    revealedSection.hidden = true;
    privateGrid.replaceChildren();
    if (triggerRow) triggerRow.hidden = false;
    toggleBtn.focus();
  }

  toggleBtn.addEventListener('click', () => {
    const isOpening = panel.hidden;
    panel.hidden = !isOpening;
    toggleBtn.setAttribute('aria-expanded', String(isOpening));
    setError('');
    if (isOpening && input) {
      input.focus();
    }
  });

  if (cancelBtn) {
    cancelBtn.addEventListener('click', () => closePrompt(true));
  }

  panel.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closePrompt(true);
    }
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const candidate = input ? input.value : '';
    const isValid = await verifyPrivatePassword(candidate);

    if (!isValid) {
      setError("That password didn't match. Please try again.");
      if (input) {
        input.select();
        input.focus();
      }
      return;
    }

    try {
      window.sessionStorage.setItem(PRIVATE_SESSION_KEY, '1');
    } catch {
      // Ignore sessionStorage restrictions
    }

    await revealPrivatePhotos();
  });

  if (lockBtn) {
    lockBtn.addEventListener('click', lockPrivatePhotos);
  }

  // Restore unlocked state cleanly within the current tab session
  try {
    if (window.sessionStorage.getItem(PRIVATE_SESSION_KEY) === '1') {
      revealPrivatePhotos();
    }
  } catch {
    // Ignore sessionStorage restrictions
  }
}

export function initHeroAndGallery() {
  const heroImg = document.getElementById('hero-portrait');
  const heroUrl = resolveHeroPortraitUrl();
  if (heroImg && heroUrl) {
    heroImg.src = heroUrl;
  }

  const allPhotos = buildPublicGalleryItems();
  const gridEl = document.getElementById('photo-grid');
  const filtersEl = document.getElementById('gallery-filters');
  const emptyNoteEl = document.getElementById('gallery-empty-note');
  const lightbox = createLightbox();

  if (gridEl) {
    if (allPhotos.length === 0) {
      gridEl.hidden = true;
      if (filtersEl) filtersEl.hidden = true;
      if (emptyNoteEl) emptyNoteEl.hidden = false;
    } else {
      if (emptyNoteEl) emptyNoteEl.hidden = true;
      gridEl.hidden = false;

      let activeEra = 'All';
      let visiblePhotos = [...allPhotos];

      // Build optional era/chapter oat pills only if eras exist in captions.json or subfolders
      const uniqueEras = Array.from(new Set(allPhotos.map((p) => p.era).filter(Boolean)));
      if (filtersEl && uniqueEras.length > 0) {
        const categories = ['All', ...uniqueEras];
        filtersEl.hidden = false;

        const renderFilters = () => {
          const frag = document.createDocumentFragment();
          categories.forEach((cat) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'btn btn--oat';
            btn.textContent = cat;
            btn.setAttribute('aria-pressed', String(cat === activeEra));
            btn.addEventListener('click', () => {
              activeEra = cat;
              visiblePhotos =
                cat === 'All' ? [...allPhotos] : allPhotos.filter((p) => p.era === cat);
              renderFilters();
              renderPhotoGrid(gridEl, visiblePhotos, lightbox, 'gallery-trigger');
            });
            frag.appendChild(btn);
          });
          filtersEl.replaceChildren(frag);
        };

        renderFilters();
      }

      renderPhotoGrid(gridEl, visiblePhotos, lightbox, 'gallery-trigger');
    }
  }

  initPrivateArchive(lightbox);
}

function createLightbox() {
  const modal = document.getElementById('photo-lightbox');
  const imgEl = document.getElementById('lightbox-image');
  const counterEl = document.getElementById('lightbox-counter');
  const captionBar = document.getElementById('lightbox-caption-bar');
  const captionTextEl = document.getElementById('lightbox-caption-text');
  const captionMetaEl = document.getElementById('lightbox-caption-meta');
  const closeBtn = document.getElementById('lightbox-close');
  const prevBtn = document.getElementById('lightbox-prev');
  const nextBtn = document.getElementById('lightbox-next');

  let activePhotos = [];
  let currentIndex = 0;
  let lastFocusedEl = null;
  let touchStartX = null;

  function renderSlide() {
    if (!activePhotos.length) return;

    currentIndex = (currentIndex + activePhotos.length) % activePhotos.length;
    const item = activePhotos[currentIndex];

    imgEl.src = item.url;
    imgEl.alt = item.alt;

    if (counterEl) {
      counterEl.textContent = `${currentIndex + 1} / ${activePhotos.length}`;
    }

    const showNav = activePhotos.length > 1;
    if (prevBtn) prevBtn.hidden = !showNav;
    if (nextBtn) nextBtn.hidden = !showNav;

    const metaParts = [];
    if (item.people) metaParts.push(item.people);
    if (item.year) metaParts.push(item.year);
    if (item.contributor) metaParts.push(`Shared by ${item.contributor}`);

    const hasCaptionContent = Boolean(item.caption || metaParts.length > 0);
    if (captionBar) {
      captionBar.hidden = !hasCaptionContent;
      if (hasCaptionContent) {
        captionTextEl.textContent = item.caption || '';
        captionTextEl.hidden = !item.caption;
        captionMetaEl.textContent = metaParts.join(' · ');
        captionMetaEl.hidden = metaParts.length === 0;
      }
    }
  }

  function open(photos, index, triggerEl) {
    if (!modal || !Array.isArray(photos) || photos.length === 0) return;
    mediaManager.pauseAll();
    activePhotos = photos;
    lastFocusedEl = triggerEl || document.activeElement;
    currentIndex = index;
    renderSlide();

    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => {
      modal.classList.add('is-open');
    });
    if (closeBtn) closeBtn.focus();
  }

  function close() {
    if (!modal || modal.hidden) return;
    modal.classList.remove('is-open');
    modal.hidden = true;
    document.body.style.overflow = '';
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
    }
  }

  function step(delta) {
    currentIndex += delta;
    renderSlide();
  }

  if (closeBtn) closeBtn.addEventListener('click', close);
  if (prevBtn) prevBtn.addEventListener('click', () => step(-1));
  if (nextBtn) nextBtn.addEventListener('click', () => step(1));

  if (modal) {
    modal.addEventListener('click', (event) => {
      if (
        event.target === modal ||
        event.target.classList.contains('lightbox__stage') ||
        event.target.classList.contains('lightbox__figure')
      ) {
        close();
      }
    });

    modal.addEventListener(
      'touchstart',
      (event) => {
        if (event.touches.length === 1) {
          touchStartX = event.touches[0].clientX;
        }
      },
      { passive: true }
    );

    modal.addEventListener(
      'touchend',
      (event) => {
        if (touchStartX === null || event.changedTouches.length !== 1) return;
        const dx = event.changedTouches[0].clientX - touchStartX;
        touchStartX = null;
        if (Math.abs(dx) > 48) {
          step(dx > 0 ? -1 : 1);
        }
      },
      { passive: true }
    );
  }

  document.addEventListener('keydown', (event) => {
    if (!modal || modal.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      step(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      step(1);
    }
  });

  return { open, close };
}
