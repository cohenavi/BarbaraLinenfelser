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

// Switch automatically from compact editorial grid to Carousel viewer above this count
const CAROUSEL_THRESHOLD = 6;
const SLIDESHOW_INTERVAL_MS = 5000;

const CHEVRON_LEFT_SVG =
  '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>';
const CHEVRON_RIGHT_SVG =
  '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>';
const PLAY_ICON_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6,4 20,12 6,20"/></svg>';
const PAUSE_ICON_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';
const EXPAND_ICON_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>';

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
 * Editorial mixed-aspect pattern for compact galleries (<= 6 photos):
 * Alternates 2-column bands (span 3) and 3-column bands (span 2).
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

function renderCompactGrid(containerEl, photos, lightbox, triggerIdPrefix) {
  containerEl.className = 'photo-grid';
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

  containerEl.replaceChildren(frag);
}

/**
 * Renders a compact, windowed Carousel / Filmstrip carousel for large photo archives
 * so 200+ photos stay effortless to browse in a single screen without endless vertical scrolling
 * or loading every image on page load.
 */
function renderCarousel(containerEl, photos, lightbox, idPrefix) {
  if (typeof containerEl._cleanupCarousel === 'function') {
    containerEl._cleanupCarousel();
    containerEl._cleanupCarousel = null;
  }

  containerEl.className = 'photo-carousel-wrap';

  let currentIndex = 0;
  let slideshowTimer = null;
  let touchStartX = null;
  const preloadedUrls = new Set();

  const root = document.createElement('div');
  root.className = 'carousel';
  root.id = `${idPrefix}-carousel`;
  root.setAttribute('role', 'region');
  root.setAttribute('aria-roledescription', 'carousel');
  root.setAttribute('aria-label', 'Family photograph archive');
  root.tabIndex = 0;

  // Stage: Prev Arrow | Left Peek | Main Active Photo | Right Peek | Next Arrow
  const stage = document.createElement('div');
  stage.className = 'carousel__stage';

  const prevArrow = document.createElement('button');
  prevArrow.type = 'button';
  prevArrow.className = 'carousel__arrow carousel__arrow--prev';
  prevArrow.id = `${idPrefix}-prev`;
  prevArrow.setAttribute('aria-label', 'Previous photograph');
  prevArrow.innerHTML = CHEVRON_LEFT_SVG;

  const track = document.createElement('div');
  track.className = 'carousel__track';

  const prevPeekBtn = document.createElement('button');
  prevPeekBtn.type = 'button';
  prevPeekBtn.className = 'carousel__peek carousel__peek--prev';
  prevPeekBtn.setAttribute('aria-label', 'View previous photograph');
  const prevPeekImg = document.createElement('img');
  prevPeekImg.className = 'carousel__peek-img';
  prevPeekImg.alt = '';
  prevPeekImg.decoding = 'async';
  prevPeekBtn.appendChild(prevPeekImg);

  const mainBtn = document.createElement('button');
  mainBtn.type = 'button';
  mainBtn.className = 'carousel__main';
  mainBtn.id = `${idPrefix}-active-trigger`;
  const mainImg = document.createElement('img');
  mainImg.className = 'carousel__main-img';
  mainImg.decoding = 'async';
  mainBtn.appendChild(mainImg);

  const nextPeekBtn = document.createElement('button');
  nextPeekBtn.type = 'button';
  nextPeekBtn.className = 'carousel__peek carousel__peek--next';
  nextPeekBtn.setAttribute('aria-label', 'View next photograph');
  const nextPeekImg = document.createElement('img');
  nextPeekImg.className = 'carousel__peek-img';
  nextPeekImg.alt = '';
  nextPeekImg.decoding = 'async';
  nextPeekBtn.appendChild(nextPeekImg);

  track.append(prevPeekBtn, mainBtn, nextPeekBtn);

  const nextArrow = document.createElement('button');
  nextArrow.type = 'button';
  nextArrow.className = 'carousel__arrow carousel__arrow--next';
  nextArrow.id = `${idPrefix}-next`;
  nextArrow.setAttribute('aria-label', 'Next photograph');
  nextArrow.innerHTML = CHEVRON_RIGHT_SVG;

  stage.append(prevArrow, track, nextArrow);

  // Caption, Counter & Controls Bar
  const bar = document.createElement('div');
  bar.className = 'carousel__bar';

  const captionWrap = document.createElement('div');
  captionWrap.className = 'carousel__caption-wrap';

  const captionText = document.createElement('p');
  captionText.className = 'carousel__caption';
  captionText.hidden = true;

  const captionHint = document.createElement('p');
  captionHint.className = 'carousel__hint';
  captionHint.textContent = 'Click photograph to view full screen';

  captionWrap.append(captionText, captionHint);

  const controls = document.createElement('div');
  controls.className = 'carousel__controls';

  const counterEl = document.createElement('span');
  counterEl.className = 'carousel__counter';
  counterEl.id = `${idPrefix}-counter`;
  counterEl.setAttribute('aria-live', 'polite');

  const slideshowBtn = document.createElement('button');
  slideshowBtn.type = 'button';
  slideshowBtn.className = 'carousel__ctrl-btn';
  slideshowBtn.id = `${idPrefix}-slideshow`;
  slideshowBtn.setAttribute('aria-pressed', 'false');
  slideshowBtn.innerHTML = `${PLAY_ICON_SVG}<span>Slideshow</span>`;

  const fullscreenBtn = document.createElement('button');
  fullscreenBtn.type = 'button';
  fullscreenBtn.className = 'carousel__ctrl-btn';
  fullscreenBtn.id = `${idPrefix}-fullscreen`;
  fullscreenBtn.innerHTML = `${EXPAND_ICON_SVG}<span>Full Screen</span>`;

  controls.append(counterEl, slideshowBtn, fullscreenBtn);
  bar.append(captionWrap, controls);

  // Windowed Filmstrip (renders only nearby thumbnails so 200+ photos never flood memory/network)
  const filmstrip = document.createElement('div');
  filmstrip.className = 'carousel__filmstrip';
  filmstrip.id = `${idPrefix}-filmstrip`;
  filmstrip.setAttribute('role', 'group');
  filmstrip.setAttribute('aria-label', 'Nearby photographs');

  // Range Scrubber for effortless jumping across large archives
  const scrubber = document.createElement('div');
  scrubber.className = 'carousel__scrubber';

  const rangeLabel = document.createElement('label');
  rangeLabel.className = 'sr-only';
  rangeLabel.htmlFor = `${idPrefix}-range`;
  rangeLabel.textContent = 'Jump to photograph number';

  const minBound = document.createElement('span');
  minBound.className = 'carousel__scrubber-bound';
  minBound.textContent = '1';

  const rangeInput = document.createElement('input');
  rangeInput.type = 'range';
  rangeInput.className = 'carousel__range';
  rangeInput.id = `${idPrefix}-range`;
  rangeInput.min = '1';
  rangeInput.max = String(photos.length);
  rangeInput.value = '1';

  const maxBound = document.createElement('span');
  maxBound.className = 'carousel__scrubber-bound';
  maxBound.textContent = String(photos.length);

  scrubber.append(rangeLabel, minBound, rangeInput, maxBound);

  root.append(stage, bar, filmstrip, scrubber);
  containerEl.replaceChildren(root);

  function wrapIndex(idx) {
    return (idx + photos.length) % photos.length;
  }

  function preloadNeighbor(idx) {
    const url = photos[wrapIndex(idx)]?.url;
    if (!url || preloadedUrls.has(url)) return;
    preloadedUrls.add(url);
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
  }

  function getWindowSize() {
    if (window.innerWidth < 768) return 5;
    if (window.innerWidth < 1024) return 7;
    return 9;
  }

  function stopSlideshow() {
    if (slideshowTimer !== null) {
      window.clearInterval(slideshowTimer);
      slideshowTimer = null;
    }
    slideshowBtn.setAttribute('aria-pressed', 'false');
    slideshowBtn.innerHTML = `${PLAY_ICON_SVG}<span>Slideshow</span>`;
  }

  function startSlideshow() {
    if (slideshowTimer !== null || photos.length <= 1) return;
    slideshowBtn.setAttribute('aria-pressed', 'true');
    slideshowBtn.innerHTML = `${PAUSE_ICON_SVG}<span>Pause</span>`;
    slideshowTimer = window.setInterval(() => {
      goTo(currentIndex + 1, { keepSlideshow: true });
    }, SLIDESHOW_INTERVAL_MS);
  }

  function renderFilmstrip() {
    const windowSize = Math.min(getWindowSize(), photos.length);
    const half = Math.floor(windowSize / 2);
    let start = currentIndex - half;
    if (start < 0) start = 0;
    if (start + windowSize > photos.length) {
      start = Math.max(0, photos.length - windowSize);
    }

    const frag = document.createDocumentFragment();
    for (let i = start; i < start + windowSize; i += 1) {
      const item = photos[i];
      const thumbBtn = document.createElement('button');
      thumbBtn.type = 'button';
      thumbBtn.className = 'carousel__thumb';
      if (i === currentIndex) {
        thumbBtn.classList.add('is-active');
        thumbBtn.setAttribute('aria-current', 'true');
      }
      thumbBtn.setAttribute('aria-label', `Jump to photograph ${i + 1} of ${photos.length}`);

      const thumbImg = document.createElement('img');
      thumbImg.className = 'carousel__thumb-img';
      thumbImg.src = item.url;
      thumbImg.alt = '';
      thumbImg.loading = 'lazy';
      thumbImg.decoding = 'async';

      thumbBtn.appendChild(thumbImg);
      const targetIdx = i;
      thumbBtn.addEventListener('click', () => goTo(targetIdx));
      frag.appendChild(thumbBtn);
    }

    filmstrip.replaceChildren(frag);
  }

  function goTo(index, { keepSlideshow = false } = {}) {
    if (!keepSlideshow) stopSlideshow();
    currentIndex = wrapIndex(index);

    const active = photos[currentIndex];
    const prev = photos[wrapIndex(currentIndex - 1)];
    const next = photos[wrapIndex(currentIndex + 1)];

    mainImg.src = active.url;
    mainImg.alt = active.alt;
    mainBtn.setAttribute(
      'aria-label',
      active.caption
        ? `View photograph full screen: ${active.caption}`
        : `View photograph ${currentIndex + 1} of ${photos.length} full screen`
    );

    prevPeekImg.src = prev.url;
    nextPeekImg.src = next.url;

    const captionParts = [active.caption, active.year].filter(Boolean);
    if (captionParts.length > 0) {
      captionText.textContent = captionParts.join(' · ');
      captionText.hidden = false;
      captionHint.hidden = true;
    } else {
      captionText.textContent = '';
      captionText.hidden = true;
      captionHint.hidden = false;
    }

    counterEl.textContent = `${currentIndex + 1} / ${photos.length}`;
    rangeInput.value = String(currentIndex + 1);
    rangeInput.setAttribute('aria-valuetext', `Photograph ${currentIndex + 1} of ${photos.length}`);

    renderFilmstrip();

    // Warm adjacent cache entries quietly for instant carousel turns
    preloadNeighbor(currentIndex + 1);
    preloadNeighbor(currentIndex + 2);
    preloadNeighbor(currentIndex - 1);
  }

  function openCurrentInLightbox(triggerEl) {
    stopSlideshow();
    lightbox.open(photos, currentIndex, triggerEl, (newIdx) => {
      goTo(newIdx);
    });
  }

  prevArrow.addEventListener('click', () => goTo(currentIndex - 1));
  nextArrow.addEventListener('click', () => goTo(currentIndex + 1));
  prevPeekBtn.addEventListener('click', () => goTo(currentIndex - 1));
  nextPeekBtn.addEventListener('click', () => goTo(currentIndex + 1));
  mainBtn.addEventListener('click', () => openCurrentInLightbox(mainBtn));
  fullscreenBtn.addEventListener('click', () => openCurrentInLightbox(fullscreenBtn));

  slideshowBtn.addEventListener('click', () => {
    if (slideshowTimer !== null) {
      stopSlideshow();
    } else {
      startSlideshow();
    }
  });

  rangeInput.addEventListener('input', () => {
    const val = Number(rangeInput.value) - 1;
    if (Number.isFinite(val)) goTo(val);
  });

  root.addEventListener('keydown', (event) => {
    if (event.target === rangeInput) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goTo(currentIndex - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      goTo(currentIndex + 1);
    }
  });

  stage.addEventListener(
    'touchstart',
    (event) => {
      if (event.touches.length === 1) {
        touchStartX = event.touches[0].clientX;
      }
    },
    { passive: true }
  );

  stage.addEventListener(
    'touchend',
    (event) => {
      if (touchStartX === null || event.changedTouches.length !== 1) return;
      const dx = event.changedTouches[0].clientX - touchStartX;
      touchStartX = null;
      if (Math.abs(dx) > 44) {
        goTo(dx > 0 ? currentIndex - 1 : currentIndex + 1);
      }
    },
    { passive: true }
  );

  let lastWindowSize = getWindowSize();
  const onResize = () => {
    const nextSize = getWindowSize();
    if (nextSize !== lastWindowSize) {
      lastWindowSize = nextSize;
      renderFilmstrip();
    }
  };
  window.addEventListener('resize', onResize, { passive: true });

  containerEl._cleanupCarousel = () => {
    stopSlideshow();
    window.removeEventListener('resize', onResize);
  };

  goTo(0);
}

function renderGalleryCollection(containerEl, photos, lightbox, idPrefix) {
  if (photos.length > CAROUSEL_THRESHOLD) {
    renderCarousel(containerEl, photos, lightbox, idPrefix);
  } else {
    if (typeof containerEl._cleanupCarousel === 'function') {
      containerEl._cleanupCarousel();
      containerEl._cleanupCarousel = null;
    }
    renderCompactGrid(containerEl, photos, lightbox, `${idPrefix}-trigger`);
  }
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
      renderGalleryCollection(privateGrid, privatePhotos, lightbox, 'private-gallery');
    }
  }

  function lockPrivatePhotos() {
    try {
      window.sessionStorage.removeItem(PRIVATE_SESSION_KEY);
    } catch {
      // Ignore sessionStorage restrictions
    }
    if (typeof privateGrid._cleanupCarousel === 'function') {
      privateGrid._cleanupCarousel();
      privateGrid._cleanupCarousel = null;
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

    revealPrivatePhotos();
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
              renderGalleryCollection(gridEl, visiblePhotos, lightbox, 'gallery');
            });
            frag.appendChild(btn);
          });
          filtersEl.replaceChildren(frag);
        };

        renderFilters();
      }

      renderGalleryCollection(gridEl, visiblePhotos, lightbox, 'gallery');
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
  let onIndexChangeCb = null;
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

    if (typeof onIndexChangeCb === 'function') {
      onIndexChangeCb(currentIndex);
    }
  }

  function open(photos, index, triggerEl, onIndexChange = null) {
    if (!modal || !Array.isArray(photos) || photos.length === 0) return;
    mediaManager.pauseAll();
    activePhotos = photos;
    lastFocusedEl = triggerEl || document.activeElement;
    onIndexChangeCb = onIndexChange;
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
    onIndexChangeCb = null;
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
