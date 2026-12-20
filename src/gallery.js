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

// Automatically load every image inside ./Photos/ (including optional era subfolders)
const galleryModules = import.meta.glob(
  '/Photos/**/*.{jpg,jpeg,jfif,png,webp,JPG,JPEG,JFIF,PNG,WEBP}',
  { eager: true, import: 'default' }
);

const MAIN_PHOTO_REGEX = /^main photo\.[^.]+$/i;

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

function buildGalleryItems() {
  const captionMap = (captionsConfig && captionsConfig.photos) || {};

  return Object.entries(galleryModules)
    .filter(([filePath]) => !MAIN_PHOTO_REGEX.test(getBasename(filePath)))
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }))
    .map(([filePath, url], index) => {
      const filename = getBasename(filePath);
      const relKey = getRelativePhotoKey(filePath);
      const rawMeta = captionMap[relKey] || captionMap[filename] || null;
      const meta = typeof rawMeta === 'string' ? { caption: rawMeta } : rawMeta || {};

      const caption = (meta.caption || '').trim();
      const people = (meta.people || '').trim();
      const year = meta.year != null ? String(meta.year).trim() : '';
      const contributor = (meta.contributor || '').trim();
      const era = (meta.era || meta.category || getFolderEra(filePath) || '').trim();
      const alt =
        (meta.alt || '').trim() ||
        caption ||
        (people ? `Family photograph featuring ${people}` : `Family photograph of Barbara Eileen Linenfelser (${index + 1})`);

      return {
        id: `photo-${index + 1}`,
        url,
        caption,
        people,
        year,
        contributor,
        era,
        alt,
      };
    });
}

/**
 * Editorial mixed-aspect pattern for desktop 6-column CSS grid:
 * Alternates 2-column bands (span 3) and 3-column bands (span 2) every 5 photos.
 */
function getCardLayoutClass(index, total) {
  if (total === 1) return 'photo-card photo-card--solo';
  if (total === 2 || total === 4) return 'photo-card photo-card--wide';

  const posInCycle = index % 5;
  // First 2 of every 5-item group form a 2-column band; next 3 form a 3-column band.
  // If the very last item would sit alone on a 2-col row, keep it centered as wide.
  if (posInCycle < 2) {
    if (index === total - 1 && posInCycle === 0) {
      return 'photo-card photo-card--solo';
    }
    return 'photo-card photo-card--wide';
  }
  return 'photo-card';
}

export function initHeroAndGallery() {
  const heroImg = document.getElementById('hero-portrait');
  const heroUrl = resolveHeroPortraitUrl();
  if (heroImg && heroUrl) {
    heroImg.src = heroUrl;
  }

  const allPhotos = buildGalleryItems();
  const gridEl = document.getElementById('photo-grid');
  const filtersEl = document.getElementById('gallery-filters');
  const emptyNoteEl = document.getElementById('gallery-empty-note');

  if (!gridEl) return;

  if (allPhotos.length === 0) {
    gridEl.hidden = true;
    if (filtersEl) filtersEl.hidden = true;
    if (emptyNoteEl) emptyNoteEl.hidden = false;
    return;
  }

  if (emptyNoteEl) emptyNoteEl.hidden = true;
  gridEl.hidden = false;

  let activeEra = 'All';
  let visiblePhotos = [...allPhotos];
  const lightbox = createLightbox(() => visiblePhotos);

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
          renderGrid();
        });
        frag.appendChild(btn);
      });
      filtersEl.replaceChildren(frag);
    };

    renderFilters();
  }

  function renderGrid() {
    const frag = document.createDocumentFragment();
    visiblePhotos.forEach((photo, index) => {
      const figure = document.createElement('figure');
      figure.className = getCardLayoutClass(index, visiblePhotos.length);

      const trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = 'photo-card__trigger';
      trigger.id = `gallery-trigger-${index + 1}`;
      trigger.setAttribute(
        'aria-label',
        photo.caption
          ? `View photograph: ${photo.caption}`
          : `View photograph ${index + 1} of ${visiblePhotos.length}`
      );

      const img = document.createElement('img');
      img.className = 'photo-card__img';
      img.src = photo.url;
      img.alt = photo.alt;
      img.loading = index < 4 ? 'eager' : 'lazy';
      img.decoding = 'async';

      trigger.appendChild(img);
      trigger.addEventListener('click', () => lightbox.open(index, trigger));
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

  renderGrid();
}

function createLightbox(getPhotos) {
  const modal = document.getElementById('photo-lightbox');
  const imgEl = document.getElementById('lightbox-image');
  const counterEl = document.getElementById('lightbox-counter');
  const captionBar = document.getElementById('lightbox-caption-bar');
  const captionTextEl = document.getElementById('lightbox-caption-text');
  const captionMetaEl = document.getElementById('lightbox-caption-meta');
  const closeBtn = document.getElementById('lightbox-close');
  const prevBtn = document.getElementById('lightbox-prev');
  const nextBtn = document.getElementById('lightbox-next');

  let currentIndex = 0;
  let lastFocusedEl = null;
  let touchStartX = null;

  function renderSlide() {
    const photos = getPhotos();
    if (!photos.length) return;

    currentIndex = (currentIndex + photos.length) % photos.length;
    const item = photos[currentIndex];

    imgEl.src = item.url;
    imgEl.alt = item.alt;

    if (counterEl) {
      counterEl.textContent = `${currentIndex + 1} / ${photos.length}`;
    }

    const showNav = photos.length > 1;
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

  function open(index, triggerEl) {
    if (!modal) return;
    mediaManager.pauseAll();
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
      if (event.target === modal || event.target.classList.contains('lightbox__stage') || event.target.classList.contains('lightbox__figure')) {
        close();
      }
    });

    modal.addEventListener('touchstart', (event) => {
      if (event.touches.length === 1) {
        touchStartX = event.touches[0].clientX;
      }
    }, { passive: true });

    modal.addEventListener('touchend', (event) => {
      if (touchStartX === null || event.changedTouches.length !== 1) return;
      const dx = event.changedTouches[0].clientX - touchStartX;
      touchStartX = null;
      if (Math.abs(dx) > 48) {
        step(dx > 0 ? -1 : 1);
      }
    }, { passive: true });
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
