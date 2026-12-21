import serviceConfig from '/service.json';
import memoriesConfig from '/memories.json';

const LOCAL_STORAGE_KEY = 'barbara_linenfelser_shared_memories_v1';

function isNonEmpty(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

const EXTERNAL_ARROW_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>';

function normalizeServiceEvents(config) {
  if (Array.isArray(config?.events) && config.events.length > 0) {
    return config.events.filter(
      (ev) => ev && (isNonEmpty(ev.name) || isNonEmpty(ev.date) || isNonEmpty(ev.venue))
    );
  }

  // Backward compatibility for single-event service.json shape
  if (isNonEmpty(config?.date) || isNonEmpty(config?.venue)) {
    return [
      {
        name: isNonEmpty(config.heading) ? config.heading.trim() : 'Service',
        date: config.date || '',
        time: config.time || '',
        venue: config.venue || '',
        addressLines: isNonEmpty(config.address) ? [config.address.trim()] : [],
        mapUrl: config.mapUrl || '',
      },
    ];
  }

  return [];
}

/**
 * Renders the Services & Gathering band from service.json directly after the Obituary.
 * Automatically stays hidden if no events are configured.
 */
export function initServiceDetails() {
  const section = document.getElementById('services');
  const eyebrowEl = document.getElementById('service-eyebrow');
  const headingEl = document.getElementById('service-heading');
  const eventsEl = document.getElementById('service-events');
  const extrasEl = document.getElementById('service-extras');
  const navItem = document.getElementById('nav-item-services');
  const mobileNavItem = document.getElementById('mobile-nav-item-services');

  if (!section || !eventsEl) return;

  const events = normalizeServiceEvents(serviceConfig);
  const hasEvents = events.length > 0;

  section.hidden = !hasEvents;
  if (navItem) navItem.hidden = !hasEvents;
  if (mobileNavItem) mobileNavItem.hidden = !hasEvents;

  if (!hasEvents) return;

  if (eyebrowEl && isNonEmpty(serviceConfig?.eyebrow)) {
    eyebrowEl.textContent = serviceConfig.eyebrow.trim();
  }
  if (headingEl && isNonEmpty(serviceConfig?.heading)) {
    headingEl.textContent = serviceConfig.heading.trim();
  }

  const eventsFrag = document.createDocumentFragment();

  events.forEach((ev, index) => {
    const card = document.createElement('article');
    card.className = 'service-event-card';
    card.id = `service-event-${index + 1}`;

    const title = document.createElement('h3');
    title.className = 'service-event-card__title';
    title.textContent = isNonEmpty(ev.name) ? ev.name.trim() : 'Service';
    card.appendChild(title);

    const hasTime = isNonEmpty(ev.time);
    const hasDate = isNonEmpty(ev.date);
    if (hasTime || hasDate) {
      const schedule = document.createElement('div');
      schedule.className = 'service-event-card__schedule';

      if (hasTime) {
        const timeP = document.createElement('p');
        timeP.className = 'service-event-card__time';
        timeP.textContent = ev.time.trim();
        schedule.appendChild(timeP);
      }

      if (hasDate) {
        const dateP = document.createElement('p');
        dateP.className = 'service-event-card__date';
        dateP.textContent = ev.date.trim();
        schedule.appendChild(dateP);
      }

      card.appendChild(schedule);
    }

    const divider = document.createElement('hr');
    divider.className = 'hairline hairline--light service-event-card__divider';
    card.appendChild(divider);

    const location = document.createElement('div');
    location.className = 'service-event-card__location';

    if (isNonEmpty(ev.venue)) {
      const venueP = document.createElement('p');
      venueP.className = 'service-event-card__venue';
      venueP.textContent = ev.venue.trim();
      location.appendChild(venueP);
    }

    const lines = Array.isArray(ev.addressLines)
      ? ev.addressLines.filter(isNonEmpty)
      : isNonEmpty(ev.address)
        ? [ev.address.trim()]
        : [];

    if (lines.length > 0) {
      const address = document.createElement('address');
      address.className = 'service-event-card__address';
      lines.forEach((line, lineIdx) => {
        if (lineIdx > 0) address.appendChild(document.createElement('br'));
        address.appendChild(document.createTextNode(line.trim()));
      });
      location.appendChild(address);
    }

    card.appendChild(location);

    if (isNonEmpty(ev.mapUrl)) {
      const footer = document.createElement('div');
      footer.className = 'service-event-card__footer';

      const mapLink = document.createElement('a');
      mapLink.className = 'quiet-link service-event-card__map-link';
      mapLink.href = ev.mapUrl.trim();
      mapLink.target = '_blank';
      mapLink.rel = 'noopener noreferrer';
      mapLink.setAttribute(
        'aria-label',
        `View map and directions for ${ev.name || 'service'} at ${ev.venue || 'venue'}`
      );
      mapLink.innerHTML = `<span>View Map &amp; Directions</span>${EXTERNAL_ARROW_SVG}`;

      footer.appendChild(mapLink);
      card.appendChild(footer);
    }

    eventsFrag.appendChild(card);
  });

  eventsEl.replaceChildren(eventsFrag);

  // Optional livestream, gathering notes, or memorial donations beneath the event cards
  if (extrasEl) {
    const donations = serviceConfig?.memorialDonations || {};
    const hasLivestream = isNonEmpty(serviceConfig?.livestreamUrl);
    const hasNotes = isNonEmpty(serviceConfig?.notes);
    const hasDonations = isNonEmpty(donations.text);

    if (!hasLivestream && !hasNotes && !hasDonations) {
      extrasEl.hidden = true;
      extrasEl.replaceChildren();
    } else {
      extrasEl.hidden = false;
      const extrasFrag = document.createDocumentFragment();

      if (hasNotes || hasLivestream) {
        const block = document.createElement('div');
        const label = document.createElement('p');
        label.className = 'service-card__group-label';
        label.textContent = 'Additional Information';
        block.appendChild(label);

        if (hasNotes) {
          const notesP = document.createElement('p');
          notesP.className = 'service-card__detail';
          notesP.textContent = serviceConfig.notes.trim();
          block.appendChild(notesP);
        }

        if (hasLivestream) {
          const streamLink = document.createElement('a');
          streamLink.className = 'quiet-link service-card__link';
          streamLink.href = serviceConfig.livestreamUrl.trim();
          streamLink.target = '_blank';
          streamLink.rel = 'noopener noreferrer';
          streamLink.textContent = isNonEmpty(serviceConfig.livestreamLabel)
            ? serviceConfig.livestreamLabel.trim()
            : 'Join via Livestream';
          block.appendChild(streamLink);
        }

        extrasFrag.appendChild(block);
      }

      if (hasDonations) {
        const block = document.createElement('div');
        const label = document.createElement('p');
        label.className = 'service-card__group-label';
        label.textContent = isNonEmpty(donations.heading)
          ? donations.heading.trim()
          : 'In Lieu of Flowers';
        block.appendChild(label);

        const textP = document.createElement('p');
        textP.className = 'service-card__detail';
        textP.textContent = donations.text.trim();
        block.appendChild(textP);

        if (isNonEmpty(donations.url)) {
          const donationLink = document.createElement('a');
          donationLink.className = 'quiet-link service-card__link';
          donationLink.href = donations.url.trim();
          donationLink.target = '_blank';
          donationLink.rel = 'noopener noreferrer';
          donationLink.textContent = isNonEmpty(donations.linkLabel)
            ? donations.linkLabel.trim()
            : 'Make a Memorial Gift';
          block.appendChild(donationLink);
        }

        extrasFrag.appendChild(block);
      }

      extrasEl.replaceChildren(extrasFrag);
    }
  }
}

function readLocalMemories() {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalMemories(entries) {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota or private-browsing errors
  }
}

function formatDisplayDate(dateStr) {
  if (!dateStr) return '';
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr).trim());
  const date = isoMatch
    ? new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]))
    : new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Guestbook & Share a Memory section.
 *
 * Integration hook:
 *   Set "formEndpoint" inside /memories.json to any static form endpoint
 *   (e.g., Formspree https://formspree.io/f/xxxx, Basin, Web3Forms, or your own JSON API).
 *   When left blank, submitted memories are saved locally in the visitor's browser
 *   and displayed immediately alongside any curated entries in /memories.json.
 */
export function initGuestbook() {
  const form = document.getElementById('guestbook-form');
  const feedEl = document.getElementById('memories-feed');
  const statusEl = document.getElementById('guestbook-status');
  const submitBtn = document.getElementById('guestbook-submit');
  if (!form || !feedEl) return;

  const formEndpoint = isNonEmpty(memoriesConfig?.formEndpoint)
    ? memoriesConfig.formEndpoint.trim()
    : '';

  const curatedEntries = Array.isArray(memoriesConfig?.entries)
    ? memoriesConfig.entries.filter((e) => e && isNonEmpty(e.name) && isNonEmpty(e.message))
    : [];

  let localEntries = readLocalMemories();

  function renderFeed() {
    const combined = [...localEntries, ...curatedEntries];
    if (combined.length === 0) {
      const emptyBox = document.createElement('div');
      emptyBox.className = 'memories-empty';
      const p = document.createElement('p');
      p.className = 'memories-empty__text';
      p.textContent =
        'Be the first to leave a remembrance for Barbara. Shared stories, cherished laughs, and kind words will appear here.';
      emptyBox.appendChild(p);
      feedEl.replaceChildren(emptyBox);
      return;
    }

    const frag = document.createDocumentFragment();
    combined.forEach((entry) => {
      const article = document.createElement('article');
      article.className = 'memory-entry';

      const body = document.createElement('p');
      body.className = 'memory-entry__text';
      body.textContent = entry.message;

      const footer = document.createElement('footer');
      footer.className = 'memory-entry__footer';

      const authorWrap = document.createElement('span');
      authorWrap.className = 'memory-entry__author';
      authorWrap.textContent = entry.name;

      if (isNonEmpty(entry.relationship)) {
        const relSpan = document.createElement('span');
        relSpan.className = 'memory-entry__relation';
        relSpan.textContent = ` · ${entry.relationship.trim()}`;
        authorWrap.appendChild(relSpan);
      }

      footer.appendChild(authorWrap);

      if (entry.date) {
        const dateEl = document.createElement('time');
        dateEl.className = 'memory-entry__date';
        dateEl.dateTime = entry.date;
        dateEl.textContent = formatDisplayDate(entry.date);
        footer.appendChild(dateEl);
      }

      article.append(body, footer);
      frag.appendChild(article);
    });

    feedEl.replaceChildren(frag);
  }

  function showStatus(message, isError = false) {
    if (!statusEl) return;
    statusEl.hidden = false;
    statusEl.textContent = message;
    statusEl.classList.toggle('form-status--error', isError);
  }

  const formLoadedAt = Date.now();
  const MIN_SUBMIT_MS = 10000;

  renderFeed();

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const nameInput = document.getElementById('memory-name');
    const relationInput = document.getElementById('memory-relationship');
    const messageInput = document.getElementById('memory-message');
    const honeypotInput = document.getElementById('memory-website');

    if (honeypotInput && honeypotInput.value.trim()) {
      return;
    }

    if (Date.now() - formLoadedAt < MIN_SUBMIT_MS) {
      return;
    }

    const name = nameInput ? nameInput.value.trim() : '';
    const relationship = relationInput ? relationInput.value.trim() : '';
    const message = messageInput ? messageInput.value.trim() : '';

    if (!name) {
      showStatus('Please enter your name before sharing your memory.', true);
      if (nameInput) nameInput.focus();
      return;
    }

    if (!message) {
      showStatus('Please write a short memory or tribute before submitting.', true);
      if (messageInput) messageInput.focus();
      return;
    }

    const now = new Date();
    const localIsoDate = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0'),
    ].join('-');

    const newEntry = {
      name,
      relationship,
      message,
      date: localIsoDate,
    };

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Sharing...';
    }

    try {
      if (formEndpoint) {
        const response = await fetch(formEndpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(newEntry),
        });

        if (!response.ok) {
          throw new Error('Submission failed');
        }

        localEntries = [newEntry, ...localEntries];
        saveLocalMemories(localEntries);
        renderFeed();
        form.reset();
        showStatus('Thank you for sharing your memory of Barbara. Your tribute has been received.');
      } else {
        // Local guestbook fallback when memories.json formEndpoint is not yet configured
        localEntries = [newEntry, ...localEntries];
        saveLocalMemories(localEntries);
        renderFeed();
        form.reset();
        showStatus(
          'Thank you for sharing your memory of Barbara. Your note has been saved in this browser and added to the remembrances below.'
        );
      }
    } catch {
      showStatus(
        'We could not send your tribute right now. Please try again in a moment.',
        true
      );
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Post Memory';
      }
    }
  });
}
