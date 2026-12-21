import serviceConfig from '/service.json';
import memoriesConfig from '/memories.json';
import venmoQrUrl from './assets/venmo-qr.jpg';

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
 * Automatically stays hidden if neither events nor memorial support details are configured.
 */
export function initServiceDetails() {
  const section = document.getElementById('services');
  const eyebrowEl = document.getElementById('service-eyebrow');
  const headingEl = document.getElementById('service-heading');
  const eventsEl = document.getElementById('service-events');
  const extrasEl = document.getElementById('service-extras');
  const navItem = document.getElementById('nav-item-services');
  const mobileNavItem = document.getElementById('mobile-nav-item-services');
  const heroSupportCta = document.getElementById('hero-cta-support');

  if (!section || !eventsEl) return;

  const events = normalizeServiceEvents(serviceConfig);
  const donations = serviceConfig?.memorialDonations || {};
  const hasEvents = events.length > 0;
  const hasLivestream = isNonEmpty(serviceConfig?.livestreamUrl);
  const hasNotes = isNonEmpty(serviceConfig?.notes);
  const hasDonations =
    isNonEmpty(donations.text) ||
    isNonEmpty(donations.url) ||
    isNonEmpty(donations.flowersUrl);
  const showSection = hasEvents || hasDonations || hasLivestream || hasNotes;

  section.hidden = !showSection;
  if (navItem) navItem.hidden = !showSection;
  if (mobileNavItem) mobileNavItem.hidden = !showSection;
  if (heroSupportCta) heroSupportCta.hidden = !hasDonations;

  if (!showSection) return;

  if (eyebrowEl && isNonEmpty(serviceConfig?.eyebrow)) {
    eyebrowEl.textContent = serviceConfig.eyebrow.trim();
  }
  if (headingEl && isNonEmpty(serviceConfig?.heading)) {
    headingEl.textContent = serviceConfig.heading.trim();
  }

  eventsEl.hidden = !hasEvents;
  if (hasEvents) {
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
  } else {
    eventsEl.replaceChildren();
  }

  // Optional livestream, gathering notes, or memorial support beneath the event cards
  if (extrasEl) {
    if (!hasLivestream && !hasNotes && !hasDonations) {
      extrasEl.hidden = true;
      extrasEl.replaceChildren();
    } else {
      extrasEl.hidden = false;
      const extrasFrag = document.createDocumentFragment();

      if (hasNotes || hasLivestream) {
        const infoCard = document.createElement('div');
        infoCard.className = 'service-extra-card';

        const label = document.createElement('p');
        label.className = 'service-card__group-label';
        label.textContent = 'Additional Information';
        infoCard.appendChild(label);

        if (hasNotes) {
          const notesP = document.createElement('p');
          notesP.className = 'service-card__detail';
          notesP.textContent = serviceConfig.notes.trim();
          infoCard.appendChild(notesP);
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
          infoCard.appendChild(streamLink);
        }

        extrasFrag.appendChild(infoCard);
      }

      if (hasDonations) {
        const supportCard = document.createElement('article');
        supportCard.className = 'support-card';
        supportCard.id = 'family-support';
        supportCard.setAttribute('aria-labelledby', 'family-support-heading');

        const copyCol = document.createElement('div');
        copyCol.className = 'support-card__copy';

        const eyebrow = document.createElement('p');
        eyebrow.className = 'eyebrow eyebrow--on-light support-card__eyebrow';
        eyebrow.textContent = isNonEmpty(donations.eyebrow)
          ? donations.eyebrow.trim()
          : 'Memorial Support';
        copyCol.appendChild(eyebrow);

        const heading = document.createElement('h3');
        heading.className = 'card-heading support-card__heading';
        heading.id = 'family-support-heading';
        heading.textContent = isNonEmpty(donations.heading)
          ? donations.heading.trim()
          : 'Supporting Barbara’s Family';
        copyCol.appendChild(heading);

        if (isNonEmpty(donations.text)) {
          const textP = document.createElement('p');
          textP.className = 'support-card__text';
          textP.textContent = donations.text.trim();
          copyCol.appendChild(textP);
        }

        if (isNonEmpty(donations.url) || isNonEmpty(donations.flowersUrl)) {
          const actions = document.createElement('div');
          actions.className = 'support-card__actions';

          const buttonsRow = document.createElement('div');
          buttonsRow.className = 'support-card__buttons';

          if (isNonEmpty(donations.url)) {
            const donationBtn = document.createElement('a');
            donationBtn.className = 'btn btn--primary support-card__btn';
            donationBtn.id = 'donation-venmo-btn';
            donationBtn.href = donations.url.trim();
            donationBtn.target = '_blank';
            donationBtn.rel = 'noopener noreferrer';

            const labelSpan = document.createElement('span');
            labelSpan.textContent = isNonEmpty(donations.linkLabel)
              ? donations.linkLabel.trim()
              : 'Offer Support via Venmo';
            donationBtn.appendChild(labelSpan);
            donationBtn.insertAdjacentHTML('beforeend', EXTERNAL_ARROW_SVG);
            buttonsRow.appendChild(donationBtn);
          }

          if (isNonEmpty(donations.flowersUrl)) {
            const flowersBtn = document.createElement('a');
            flowersBtn.className = 'btn btn--oat support-card__btn';
            flowersBtn.id = 'donation-flowers-btn';
            flowersBtn.href = donations.flowersUrl.trim();
            flowersBtn.target = '_blank';
            flowersBtn.rel = 'noopener noreferrer';

            const flowersLabelSpan = document.createElement('span');
            flowersLabelSpan.textContent = isNonEmpty(donations.flowersLabel)
              ? donations.flowersLabel.trim()
              : 'Send Flowers';
            flowersBtn.appendChild(flowersLabelSpan);
            flowersBtn.insertAdjacentHTML('beforeend', EXTERNAL_ARROW_SVG);
            buttonsRow.appendChild(flowersBtn);
          }

          actions.appendChild(buttonsRow);

          if (isNonEmpty(donations.url) && (isNonEmpty(donations.handle) || isNonEmpty(donations.recipient))) {
            const metaP = document.createElement('p');
            metaP.className = 'support-card__meta';
            const parts = ['Venmo'];
            if (isNonEmpty(donations.handle)) parts.push(donations.handle.trim());
            if (isNonEmpty(donations.recipient)) parts.push(donations.recipient.trim());
            metaP.textContent = parts.join(' · ');
            actions.appendChild(metaP);
          }

          copyCol.appendChild(actions);
        }

        supportCard.appendChild(copyCol);

        // Venmo QR Code Frame
        const qrCol = document.createElement('figure');
        qrCol.className = 'support-qr';

        const qrFrame = document.createElement(isNonEmpty(donations.url) ? 'a' : 'div');
        qrFrame.className = 'support-qr__frame';
        if (isNonEmpty(donations.url)) {
          qrFrame.href = donations.url.trim();
          qrFrame.target = '_blank';
          qrFrame.rel = 'noopener noreferrer';
          qrFrame.setAttribute(
            'aria-label',
            `Open Venmo for ${donations.recipient || 'the family'} (${donations.handle || 'Venmo'})`
          );
        }

        const qrImg = document.createElement('img');
        qrImg.className = 'support-qr__img';
        qrImg.src = venmoQrUrl;
        qrImg.width = 430;
        qrImg.height = 605;
        qrImg.loading = 'lazy';
        qrImg.decoding = 'async';
        qrImg.alt = `Venmo QR code for ${donations.recipient || 'Katie Cohen'} (${donations.handle || '@thekatiecohen'})`;
        qrFrame.appendChild(qrImg);
        qrCol.appendChild(qrFrame);

        const qrCaption = document.createElement('figcaption');
        qrCaption.className = 'support-qr__caption';
        qrCaption.textContent = isNonEmpty(donations.qrCaption)
          ? donations.qrCaption.trim()
          : 'Scan with your phone’s camera';
        qrCol.appendChild(qrCaption);

        supportCard.appendChild(qrCol);
        extrasFrag.appendChild(supportCard);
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
