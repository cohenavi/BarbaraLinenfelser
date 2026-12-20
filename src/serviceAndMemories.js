import serviceConfig from '/service.json';
import memoriesConfig from '/memories.json';

const LOCAL_STORAGE_KEY = 'barbara_linenfelser_shared_memories_v1';

function isNonEmpty(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

/**
 * Renders the optional Service Details card from service.json.
 * Automatically stays hidden if both date and venue are blank.
 */
export function initServiceDetails() {
  const section = document.getElementById('service-section');
  const headingEl = document.getElementById('service-heading');
  const cardEl = document.getElementById('service-card');
  if (!section || !cardEl) return;

  const hasDate = isNonEmpty(serviceConfig?.date);
  const hasVenue = isNonEmpty(serviceConfig?.venue);

  if (!hasDate && !hasVenue) {
    section.hidden = true;
    return;
  }

  section.hidden = false;

  if (headingEl && isNonEmpty(serviceConfig.heading)) {
    headingEl.textContent = serviceConfig.heading.trim();
  }

  // Update header nav text cleanly when service details are published
  const navMemories = document.getElementById('nav-link-memories');
  if (navMemories) navMemories.textContent = 'Memories & Service';

  const frag = document.createDocumentFragment();

  // Left Column: Date, Time, Venue & Address
  const logisticsCol = document.createElement('div');

  const whenLabel = document.createElement('p');
  whenLabel.className = 'service-card__group-label';
  whenLabel.textContent = 'When & Where';
  logisticsCol.appendChild(whenLabel);

  if (hasDate) {
    const dateP = document.createElement('p');
    dateP.className = 'service-card__primary';
    dateP.textContent = isNonEmpty(serviceConfig.time)
      ? `${serviceConfig.date.trim()} · ${serviceConfig.time.trim()}`
      : serviceConfig.date.trim();
    logisticsCol.appendChild(dateP);
  }

  if (hasVenue) {
    const venueP = document.createElement('p');
    venueP.className = 'service-card__detail';
    venueP.textContent = serviceConfig.venue.trim();
    logisticsCol.appendChild(venueP);
  }

  if (isNonEmpty(serviceConfig.address)) {
    const addressP = document.createElement('p');
    addressP.className = 'service-card__detail';
    addressP.textContent = serviceConfig.address.trim();
    logisticsCol.appendChild(addressP);
  }

  const actionsDiv = document.createElement('div');
  actionsDiv.className = 'service-card__actions';

  if (isNonEmpty(serviceConfig.mapUrl)) {
    const mapLink = document.createElement('a');
    mapLink.className = 'quiet-link service-card__link';
    mapLink.href = serviceConfig.mapUrl.trim();
    mapLink.target = '_blank';
    mapLink.rel = 'noopener noreferrer';
    mapLink.textContent = 'View Directions';
    actionsDiv.appendChild(mapLink);
  }

  if (isNonEmpty(serviceConfig.livestreamUrl)) {
    const streamLink = document.createElement('a');
    streamLink.className = 'quiet-link service-card__link';
    streamLink.href = serviceConfig.livestreamUrl.trim();
    streamLink.target = '_blank';
    streamLink.rel = 'noopener noreferrer';
    streamLink.textContent = isNonEmpty(serviceConfig.livestreamLabel)
      ? serviceConfig.livestreamLabel.trim()
      : 'Join via Livestream';
    actionsDiv.appendChild(streamLink);
  }

  if (actionsDiv.childElementCount > 0) {
    logisticsCol.appendChild(actionsDiv);
  }

  frag.appendChild(logisticsCol);

  // Right Column: Notes & Memorial Donations
  const notesCol = document.createElement('div');
  const donations = serviceConfig.memorialDonations || {};
  const hasNotes = isNonEmpty(serviceConfig.notes);
  const hasDonations = isNonEmpty(donations.text);

  if (hasDonations || hasNotes) {
    if (hasNotes) {
      const notesLabel = document.createElement('p');
      notesLabel.className = 'service-card__group-label';
      notesLabel.textContent = 'Gathering Notes';
      notesCol.appendChild(notesLabel);

      const notesP = document.createElement('p');
      notesP.className = 'service-card__detail';
      notesP.textContent = serviceConfig.notes.trim();
      notesCol.appendChild(notesP);
    }

    if (hasDonations) {
      const donationLabel = document.createElement('p');
      donationLabel.className = 'service-card__group-label';
      donationLabel.textContent = isNonEmpty(donations.heading)
        ? donations.heading.trim()
        : 'In Lieu of Flowers';
      notesCol.appendChild(donationLabel);

      const donationP = document.createElement('p');
      donationP.className = 'service-card__detail';
      donationP.textContent = donations.text.trim();
      notesCol.appendChild(donationP);

      if (isNonEmpty(donations.url)) {
        const donationLink = document.createElement('a');
        donationLink.className = 'quiet-link service-card__link';
        donationLink.href = donations.url.trim();
        donationLink.target = '_blank';
        donationLink.rel = 'noopener noreferrer';
        donationLink.textContent = isNonEmpty(donations.linkLabel)
          ? donations.linkLabel.trim()
          : 'Make a Memorial Gift';
        notesCol.appendChild(donationLink);
      }
    }

    frag.appendChild(notesCol);
  }

  cardEl.replaceChildren(frag);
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
