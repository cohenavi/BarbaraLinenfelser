import mediaConfig from '/media.json';
import { mediaManager } from './mediaManager.js';

const PLAY_SVG =
  '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6,4 20,12 6,20"/></svg>';
const PAUSE_SVG =
  '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';
const VIDEO_PLAY_SVG =
  '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="7,4 21,12 7,20"/></svg>';

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

/**
 * Generates deterministic, organic-feeling waveform bar heights (0.18..1.0)
 * when precomputed peaks or Web Audio API decoding are unavailable.
 */
function generateFallbackPeaks(seedString, barCount = 56) {
  let hash = 2166136261;
  for (let i = 0; i < seedString.length; i += 1) {
    hash ^= seedString.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const peaks = [];
  for (let i = 0; i < barCount; i += 1) {
    hash = Math.imul(hash ^ (i * 2654435761), 1597334677);
    const rand = ((hash >>> 0) % 1000) / 1000;
    const envelope = Math.sin(((i + 1) / (barCount + 1)) * Math.PI);
    const height = 0.2 + (0.35 + 0.65 * envelope) * (0.3 + 0.7 * rand);
    peaks.push(Math.min(1, Math.max(0.18, height)));
  }
  return peaks;
}

/**
 * Attempts to decode real audio peaks using Web Audio API for genuine waveform visuals.
 */
async function decodeAudioPeaks(src, barCount = 56) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx || !src) return null;
    const response = await fetch(src);
    if (!response.ok) return null;
    const arrayBuffer = await response.arrayBuffer();
    const ctx = new AudioCtx();
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
    const channelData = audioBuffer.getChannelData(0);
    const blockSize = Math.max(1, Math.floor(channelData.length / barCount));
    const rawPeaks = [];

    for (let i = 0; i < barCount; i += 1) {
      const start = i * blockSize;
      let sumSq = 0;
      for (let j = 0; j < blockSize && start + j < channelData.length; j += 1) {
        const val = channelData[start + j];
        sumSq += val * val;
      }
      rawPeaks.push(Math.sqrt(sumSq / blockSize));
    }

    await ctx.close();
    const maxPeak = Math.max(...rawPeaks, 0.001);
    return rawPeaks.map((p) => Math.min(1, Math.max(0.16, p / maxPeak)));
  } catch {
    return null;
  }
}

function buildAudioCard(item, index) {
  const playerId = `audio-${index + 1}`;
  const card = document.createElement('article');
  card.className = 'audio-card';
  card.id = `audio-card-${index + 1}`;

  const mainRow = document.createElement('div');
  mainRow.className = 'audio-card__main';

  // Play / Pause Button (48px)
  const playBtn = document.createElement('button');
  playBtn.type = 'button';
  playBtn.className = 'audio-card__play';
  playBtn.id = `audio-play-${index + 1}`;
  playBtn.setAttribute('aria-label', `Play ${item.title || 'audio recording'}`);
  playBtn.innerHTML = PLAY_SVG;

  // Center: Title, Subtitle, Interactive Waveform
  const center = document.createElement('div');
  center.className = 'audio-card__center';

  const meta = document.createElement('div');
  meta.className = 'audio-card__meta';

  const titleEl = document.createElement('h3');
  titleEl.className = 'audio-card__title';
  titleEl.textContent = item.title || 'Audio Keepsake';
  meta.appendChild(titleEl);

  const subtitleParts = [item.speaker, item.context].filter(Boolean);
  if (subtitleParts.length > 0) {
    const subEl = document.createElement('p');
    subEl.className = 'audio-card__subtitle';
    subEl.textContent = subtitleParts.join(' · ');
    meta.appendChild(subEl);
  }

  const waveformEl = document.createElement('div');
  waveformEl.className = 'waveform';
  waveformEl.setAttribute('role', 'slider');
  waveformEl.setAttribute('tabindex', '0');
  waveformEl.setAttribute('aria-label', `Seek ${item.title || 'audio recording'}`);
  waveformEl.setAttribute('aria-valuemin', '0');
  waveformEl.setAttribute('aria-valuemax', '100');
  waveformEl.setAttribute('aria-valuenow', '0');

  const initialPeaks =
    Array.isArray(item.peaks) && item.peaks.length > 8
      ? item.peaks
      : generateFallbackPeaks(`${item.title || ''}-${item.src || index}`);

  const barEls = [];
  function renderBars(peaks) {
    barEls.length = 0;
    const frag = document.createDocumentFragment();
    peaks.forEach((amp) => {
      const bar = document.createElement('span');
      bar.className = 'waveform__bar';
      bar.style.height = `${Math.round(Math.min(1, Math.max(0.16, amp)) * 38)}px`;
      barEls.push(bar);
      frag.appendChild(bar);
    });
    waveformEl.replaceChildren(frag);
  }
  renderBars(initialPeaks);

  center.append(meta, waveformEl);

  // Right: Monospace Duration + Optional Transcript Toggle
  const right = document.createElement('div');
  right.className = 'audio-card__right';

  const totalLabel = item.duration || '00:00';
  const timeEl = document.createElement('span');
  timeEl.className = 'audio-card__time';
  timeEl.textContent = `00:00 / ${totalLabel}`;
  right.appendChild(timeEl);

  let transcriptEl = null;
  if (item.transcript && String(item.transcript).trim()) {
    const transcriptBtn = document.createElement('button');
    transcriptBtn.type = 'button';
    transcriptBtn.className = 'audio-card__transcript-btn';
    transcriptBtn.id = `audio-transcript-btn-${index + 1}`;
    transcriptBtn.setAttribute('aria-expanded', 'false');
    transcriptBtn.setAttribute('aria-controls', `audio-transcript-${index + 1}`);
    transcriptBtn.textContent = 'Transcript';

    transcriptEl = document.createElement('div');
    transcriptEl.className = 'audio-card__transcript';
    transcriptEl.id = `audio-transcript-${index + 1}`;
    transcriptEl.hidden = true;

    String(item.transcript)
      .split(/\n{2,}/)
      .map((t) => t.trim())
      .filter(Boolean)
      .forEach((para) => {
        const p = document.createElement('p');
        p.textContent = para;
        transcriptEl.appendChild(p);
      });

    transcriptBtn.addEventListener('click', () => {
      const nextOpen = transcriptEl.hidden;
      transcriptEl.hidden = !nextOpen;
      transcriptBtn.setAttribute('aria-expanded', String(nextOpen));
    });

    right.appendChild(transcriptBtn);
  }

  mainRow.append(playBtn, center, right);
  card.appendChild(mainRow);
  if (transcriptEl) card.appendChild(transcriptEl);

  // Native HTMLAudioElement (never autoplays)
  const audio = new Audio();
  audio.preload = 'metadata';
  if (item.src) {
    audio.src = item.src;
  }

  let isDragging = false;
  let realPeaksDecoded = false;

  function updateProgressUI(ratioOverride = null) {
    const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
    const ratio =
      ratioOverride !== null
        ? Math.min(1, Math.max(0, ratioOverride))
        : duration > 0
          ? Math.min(1, Math.max(0, audio.currentTime / duration))
          : 0;

    const playedCount = Math.round(ratio * barEls.length);
    barEls.forEach((bar, i) => {
      bar.classList.toggle('is-played', i < playedCount);
    });

    const formattedCurrent = formatTime(ratioOverride !== null && duration > 0 ? ratio * duration : audio.currentTime);
    const formattedTotal = duration > 0 ? formatTime(duration) : totalLabel;
    timeEl.textContent = `${formattedCurrent} / ${formattedTotal}`;

    waveformEl.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
    waveformEl.setAttribute('aria-valuetext', `${formattedCurrent} of ${formattedTotal}`);
  }

  function setPlayingState(playing) {
    playBtn.innerHTML = playing ? PAUSE_SVG : PLAY_SVG;
    playBtn.setAttribute(
      'aria-label',
      `${playing ? 'Pause' : 'Play'} ${item.title || 'audio recording'}`
    );
  }

  function pausePlayer() {
    if (!audio.paused) {
      audio.pause();
    }
    setPlayingState(false);
  }

  mediaManager.register(playerId, pausePlayer);

  playBtn.addEventListener('click', async () => {
    if (!item.src) return;

    if (audio.paused) {
      mediaManager.claim(playerId);
      try {
        await audio.play();
        setPlayingState(true);
        // Lazily decode real waveform peaks on first play if not supplied in media.json
        if (!realPeaksDecoded && !Array.isArray(item.peaks)) {
          realPeaksDecoded = true;
          decodeAudioPeaks(item.src).then((peaks) => {
            if (peaks) {
              renderBars(peaks);
              updateProgressUI();
            }
          });
        }
      } catch {
        setPlayingState(false);
      }
    } else {
      pausePlayer();
    }
  });

  function seekFromPointer(clientX) {
    const rect = waveformEl.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      audio.currentTime = ratio * audio.duration;
    }
    updateProgressUI(ratio);
  }

  waveformEl.addEventListener('pointerdown', (event) => {
    isDragging = true;
    waveformEl.setPointerCapture(event.pointerId);
    seekFromPointer(event.clientX);
  });

  waveformEl.addEventListener('pointermove', (event) => {
    if (!isDragging) return;
    seekFromPointer(event.clientX);
  });

  waveformEl.addEventListener('pointerup', (event) => {
    if (!isDragging) return;
    isDragging = false;
    waveformEl.releasePointerCapture(event.pointerId);
  });

  waveformEl.addEventListener('keydown', (event) => {
    if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
    const stepSeconds = 5;
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      event.preventDefault();
      audio.currentTime = Math.min(audio.duration, audio.currentTime + stepSeconds);
      updateProgressUI();
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      event.preventDefault();
      audio.currentTime = Math.max(0, audio.currentTime - stepSeconds);
      updateProgressUI();
    } else if (event.key === 'Home') {
      event.preventDefault();
      audio.currentTime = 0;
      updateProgressUI();
    } else if (event.key === 'End') {
      event.preventDefault();
      audio.currentTime = audio.duration;
      updateProgressUI();
    }
  });

  audio.addEventListener('loadedmetadata', () => updateProgressUI());
  audio.addEventListener('timeupdate', () => {
    if (!isDragging) updateProgressUI();
  });
  audio.addEventListener('ended', () => {
    setPlayingState(false);
    updateProgressUI(0);
  });
  audio.addEventListener('pause', () => setPlayingState(false));

  return card;
}

function buildVideoPlayer(item, idPrefix, isFeatured) {
  const playerId = `video-${idPrefix}`;
  const article = document.createElement('article');
  article.className = isFeatured ? 'featured-video' : 'video-clip';

  const stage = document.createElement('div');
  stage.className = 'video-stage';

  function mountPosterOverlay() {
    stage.replaceChildren();

    if (item.poster) {
      const posterImg = document.createElement('img');
      posterImg.className = 'video-stage__poster';
      posterImg.src = item.poster;
      posterImg.alt = item.title ? `Still frame from ${item.title}` : 'Tribute video preview';
      posterImg.loading = isFeatured ? 'eager' : 'lazy';
      stage.appendChild(posterImg);
    }

    const scrim = document.createElement('div');
    scrim.className = 'video-stage__scrim';
    stage.appendChild(scrim);

    const playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.className = 'video-stage__play-btn';
    playBtn.id = `play-${playerId}`;
    playBtn.setAttribute('aria-label', `Play video: ${item.title || 'Tribute video'}`);

    const circle = document.createElement('span');
    circle.className = 'video-stage__play-circle';
    circle.innerHTML = VIDEO_PLAY_SVG;
    playBtn.appendChild(circle);

    playBtn.addEventListener('click', () => startPlayback());
    stage.appendChild(playBtn);

    if (item.duration) {
      const badge = document.createElement('span');
      badge.className = 'video-stage__duration';
      badge.textContent = item.duration;
      stage.appendChild(badge);
    }
  }

  let activeVideoEl = null;

  function pausePlayer() {
    if (activeVideoEl && !activeVideoEl.paused) {
      activeVideoEl.pause();
    } else if (item.embedUrl && !activeVideoEl) {
      // Restore poster state to halt embedded iframe playback cleanly
      mountPosterOverlay();
    }
  }

  mediaManager.register(playerId, pausePlayer);

  function startPlayback() {
    mediaManager.claim(playerId);
    stage.replaceChildren();

    if (item.embedUrl) {
      const iframe = document.createElement('iframe');
      iframe.className = 'video-stage__player';
      iframe.src = item.embedUrl;
      iframe.title = item.title || 'Tribute video';
      iframe.allow = 'fullscreen; picture-in-picture';
      iframe.allowFullscreen = true;
      stage.appendChild(iframe);
      return;
    }

    if (item.src) {
      const video = document.createElement('video');
      video.className = 'video-stage__player';
      video.controls = true;
      video.playsInline = true;
      if (item.poster) video.poster = item.poster;
      video.src = item.src;

      video.addEventListener('play', () => mediaManager.claim(playerId));
      activeVideoEl = video;
      stage.appendChild(video);
      video.play().catch(() => {
        // Controls remain visible if browser blocks programmatic start
      });
    }
  }

  mountPosterOverlay();
  article.appendChild(stage);

  if (item.title || item.speaker) {
    const meta = document.createElement('div');
    meta.className = 'video-meta';

    if (item.title) {
      const title = document.createElement('h3');
      title.className = 'video-meta__title';
      title.textContent = item.title;
      meta.appendChild(title);
    }

    if (item.speaker) {
      const speaker = document.createElement('p');
      speaker.className = 'video-meta__speaker';
      speaker.textContent = item.speaker;
      meta.appendChild(speaker);
    }

    article.appendChild(meta);
  }

  return article;
}

export function initMediaSections() {
  const audioItems = Array.isArray(mediaConfig?.audio)
    ? mediaConfig.audio.filter((item) => item && (item.src || item.title))
    : [];

  const featuredVideo =
    mediaConfig?.featuredVideo && (mediaConfig.featuredVideo.src || mediaConfig.featuredVideo.embedUrl)
      ? mediaConfig.featuredVideo
      : null;

  const clipVideos = Array.isArray(mediaConfig?.videos)
    ? mediaConfig.videos.filter((item) => item && (item.src || item.embedUrl))
    : [];

  const hasVideos = Boolean(featuredVideo || clipVideos.length > 0);
  const hasAudio = audioItems.length > 0;

  // Audio Section
  const audioSection = document.getElementById('audio');
  const audioListEl = document.getElementById('audio-list');
  const navAudio = document.getElementById('nav-item-audio');
  const mobileNavAudio = document.getElementById('mobile-nav-item-audio');

  if (audioSection && audioListEl) {
    audioSection.hidden = !hasAudio;
    if (navAudio) navAudio.hidden = !hasAudio;
    if (mobileNavAudio) mobileNavAudio.hidden = !hasAudio;

    if (hasAudio) {
      const frag = document.createDocumentFragment();
      audioItems.forEach((item, index) => {
        frag.appendChild(buildAudioCard(item, index));
      });
      audioListEl.replaceChildren(frag);
    }
  }

  // Video Section
  const videoSection = document.getElementById('videos');
  const featuredWrap = document.getElementById('featured-video-wrap');
  const videoGridEl = document.getElementById('video-grid');
  const navVideos = document.getElementById('nav-item-videos');
  const mobileNavVideos = document.getElementById('mobile-nav-item-videos');

  if (videoSection && featuredWrap && videoGridEl) {
    videoSection.hidden = !hasVideos;
    if (navVideos) navVideos.hidden = !hasVideos;
    if (mobileNavVideos) mobileNavVideos.hidden = !hasVideos;

    if (featuredVideo) {
      featuredWrap.hidden = false;
      featuredWrap.replaceChildren(buildVideoPlayer(featuredVideo, 'featured', true));
    } else {
      featuredWrap.hidden = true;
    }

    if (clipVideos.length > 0) {
      videoGridEl.hidden = false;
      const frag = document.createDocumentFragment();
      clipVideos.forEach((clip, index) => {
        frag.appendChild(buildVideoPlayer(clip, `clip-${index + 1}`, false));
      });
      videoGridEl.replaceChildren(frag);
    } else {
      videoGridEl.hidden = true;
    }
  }
}
