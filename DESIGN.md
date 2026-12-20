# Design System: Memorial & Remembrance Gallery (Runway × Anthropic × ElevenLabs Hybrid)

A drop-in `DESIGN.md` specification for AI coding agents. Drop this file into your project root and instruct your agent to follow it when building a funeral remembrance, celebration-of-life, or family memorial site featuring photo, video, and audio galleries alongside written tributes.

---

## 1. Visual Theme & Atmosphere

This design system blends **Runway's** film-festival editorial pacing with **Anthropic's** warm ivory paper typography and **ElevenLabs'** tactile audio-waveform playback—adapted specifically for a quiet, dignified memorial.

The page alternates between **cinematic dark screening bands** (where portraits, family photo galleries, and tribute films command full attention without visual clutter) and **warm ivory reading bands** (where obituaries, eulogies, captions, service details, and guestbook memories feel like printed keepsake stationery).

The interface itself retreats into the background: zero heavy drop shadows, whisper-thin dividers, and no bright tech gradients. Family photographs, home videos, and recorded voices carry all the color and emotion.

### Key Characteristics
- **Alternating Band Rhythm**: Deep warm-charcoal screening sections for hero portraits, video reels, and full-bleed photo lightboxes, paired with warm ivory paper bands for long-form reading and shared memories.
- **Media as Primary UI**: Full-bleed photography and cleanly framed 16:9 / 4:3 video players replace decorative icons, illustrations, or stock graphics.
- **Editorial Serif + Geometric Sans Pairing**: A restrained geometric sans-serif handles film-title display headers, navigation, and uppercase metadata labels, while a warm literary serif makes obituaries, eulogies, and story captions effortless to read for relatives of all ages.
- **Quiet Audio-Waveform Keepsakes**: Recorded voicemails, spoken eulogies, and favorite songs appear in clean, horizontally aligned waveform cards with speaker attribution, timestamps, and optional expandable transcripts.
- **Reverent Accessibility**: Larger-than-average body copy (`18px` base), generous line-height, high-contrast ink, large tap targets (`44px+`), and zero autoplay with sound.

---

## 2. Color Palette & Roles

Avoid stark `#000000` black or clinical `#FFFFFF` white. Every neutral carries a subtle warm undertone so the site feels like fine archival paper and a quiet screening room rather than a software dashboard.

### Dark Screening Bands (Hero, Video Theater, Lightbox)

| Token | Hex | Functional Role |
| :--- | :--- | :--- |
| `--bg-cinema` | `#121211` | Primary dark band background (hero, tribute video theater, lightbox backdrop) |
| `--bg-cinema-elevated` | `#1C1B1A` | Elevated dark surfaces (video cards, dark audio cards, media controls) |
| `--border-cinema` | `#2E2C29` | Hairline 1px borders and subtle dividers on dark surfaces |
| `--text-on-dark` | `#F5F2EB` | Primary warm-ivory ink on dark backgrounds |
| `--text-on-dark-muted` | `#A8A29A` | Secondary captions, timestamps, and metadata on dark backgrounds |

### Warm Ivory Reading Bands (Obituary, Stories, Service Details, Guestbook)

| Token | Hex | Functional Role |
| :--- | :--- | :--- |
| `--bg-paper` | `#FAF9F5` | Primary warm ivory reading background (Anthropic-inspired stationery tone) |
| `--bg-paper-soft` | `#F2EFE8` | Secondary recessed surfaces (audio cards, quote callouts, service info boxes) |
| `--bg-oat-pill` | `#EAE5DA` | Oat-toned category filter pills, subtle badges, and tag chips |
| `--border-paper` | `#DFD9CE` | Hairline 1px borders and horizontal section rules on light surfaces |
| `--text-ink` | `#1F1E1C` | Primary body ink on light backgrounds (WCAG AAA contrast) |
| `--text-secondary` | `#57534E` | Secondary descriptions, dates, and photo/audio captions |
| `--text-tertiary` | `#7D776F` | Quiet timestamps, form helper text, and footer metadata |

### Restrained Actions & Accents

| Token | Hex | Functional Role |
| :--- | :--- | :--- |
| `--action-primary` | `#2C2A27` | Primary button fill on light bands (warm charcoal, softer than pure black) |
| `--action-primary-hover` | `#3F3C37` | Primary button hover state |
| `--action-on-dark` | `#F5F2EB` | Primary button fill on dark bands (warm ivory with `#121211` text) |
| `--accent-sage` | `#5A6B61` | Optional single quiet accent for active waveform progress, focus rings, and key links |
| `--accent-taupe` | `#8C8378` | Muted waveform played state and subtle active indicator (default neutral option) |
| `--waveform-idle` | `#D6D0C4` | Unplayed waveform bars on light surfaces (`#3B3834` on dark surfaces) |

*Note: No background gradients or neon highlights. If a photo requires text overlay in the hero, use a single soft bottom scrim (`linear-gradient(to top, rgba(18, 18, 17, 0.78) 0%, rgba(18, 18, 17, 0) 60%)`) so the portrait remains unobstructed.*

---

## 3. Typography Rules

Pair a clean geometric sans-serif (an open-web counterpart to Runway's `abcNormal`) for structure and cinematic titles with a warm editorial serif (in the spirit of Anthropic's prose) for reading comfort.

### Font Families
- **Display & UI Sans**: `'Plus Jakarta Sans'`, `'Inter'`, or `'DM Sans'`, fallback `system-ui, -apple-system, sans-serif`
- **Editorial Reading Serif**: `'Newsreader'`, `'Lora'`, or `'Source Serif 4'`, fallback `Georgia, serif`
- **Monospace (Timestamps & Durations Only)**: `'JetBrains Mono'` or `'IBM Plex Mono'`, fallback `monospace` (set with `font-variant-numeric: tabular-nums`)

### Type Scale & Hierarchy

| Role | Font Family | Desktop Size | Mobile Size | Weight | Line Height | Letter Spacing | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Hero Name / Title** | Display Sans | `56px` | `36px` | `400`–`500` | `1.04` | `-0.025em` | Full name in cinematic hero; restrained, film-title feel |
| **Life Dates Subtitle** | Editorial Serif | `22px` | `18px` | `400` | `1.4` | `0.01em` | Birth – passing dates beneath name (`1942 – 2026`) |
| **Section Heading (H2)** | Display Sans | `34px` | `26px` | `500` | `1.12` | `-0.02em` | Major bands (Life Story, Photo Gallery, Voices & Music) |
| **Card / Story Heading (H3)** | Editorial Serif | `24px` | `20px` | `500` | `1.25` | `-0.01em` | Eulogy titles, video chapter titles, audio recording titles |
| **Body Prose** | Editorial Serif | `19px` | `17px` | `400` | `1.7` | `0` | Obituary, biography, shared family memories (readable for seniors) |
| **Lead Quote / Pull Quote** | Editorial Serif (Italic) | `26px` | `21px` | `400` | `1.45` | `0` | Favorite sayings, excerpts from eulogies |
| **UI & Captions** | Display Sans | `15px` | `14px` | `400` | `1.5` | `0` | Photo captions, gallery descriptions, guestbook author names |
| **Eyebrow / Nav Label** | Display Sans | `12px` | `11px` | `500` | `1.2` | `0.1em` | Uppercase section eyebrows (`PHOTO ARCHIVE`, `VOICES & RECORDINGS`) |
| **Media Duration / Meta** | Monospace | `13px` | `12px` | `400` | `1.2` | `0.02em` | Audio/video timestamps (`02:14 / 05:40`), archival year tags |

---

## 4. Component Stylings

### Buttons & Links
- **Primary Button (Light Band)**: Fill `--action-primary` (`#2C2A27`), text `--bg-paper`, border-radius `9999px` (soft pill) or `8px` (subtle rectangle—stay consistent across the site), padding `12px 24px`, min-height `44px`, font `15px` Display Sans weight `500`.
- **Secondary / Oat Pill Button**: Fill `--bg-oat-pill` (`#EAE5DA`), text `--text-ink`, 1px border `--border-paper`, hover shifts fill to `#E0D9CA`. Use for gallery filter tabs (`All`, `Photos`, `Videos`, `Audio`) and secondary actions.
- **Ghost Button (Dark Band)**: Transparent fill, 1px solid `rgba(245, 242, 235, 0.35)`, text `--text-on-dark`, hover fill `rgba(245, 242, 235, 0.1)`.
- **Quiet Text Link**: Underlined with `text-underline-offset: 4px`, 1px decoration in `--accent-taupe`, shifting to `--text-ink` on hover.

### Photo Gallery Grid & Lightbox (Runway Editorial Pattern)
- **Mixed-Aspect Editorial Grid**: Use an asymmetric editorial grid (2-column and 3-column bands alternating with occasional wide featured frames) rather than rigid, uniform square tiles so both vertical portraits and horizontal family snapshots preserve their natural aspect ratio (`object-fit: cover` only when gently cropped; never distort faces).
- **Minimal Framing**: `4px` corner radius, zero drop shadow, `16px`–`24px` generous gutter.
- **Hover State**: Subtle `scale(1.015)` over `400ms ease-out` inside `overflow: hidden`; reveal year/caption cleanly below the frame (never cover faces with opaque text overlays).
- **Full-Screen Lightbox**: Opens over `--bg-cinema` (`#121211`) with keyboard navigation (`←`, `→`, `Esc`), large `48px` hit targets for previous/next arrows, and a clean bottom caption bar showing who is in the photo, approximate year, and contributor name.

### Video Gallery & Tribute Theater (Runway Screening Pattern)
- **Featured Tribute Film**: Full-width container (`max-width: 1120px`) inside a `--bg-cinema` band, `16:9` aspect ratio, subtle `1px solid #2E2C29` border, `6px` radius.
- **Custom Poster Frame**: Display a warm, high-resolution still frame with a centered circular play button (`64px`, translucent warm-charcoal fill with subtle `1px` ivory ring). Never autoplay video with sound.
- **Supporting Video Clips**: 2-column grid beneath the featured film for shorter home videos or recorded family toasts, each showing a crisp duration badge (`01:42`) in monospace at bottom-right and a serif title + speaker line below.

### Audio Waveform Cards (ElevenLabs-Inspired Quiet Pattern)
Designed for recorded eulogies, voicemails, oral-history clips, and favorite songs.
- **Container**: Horizontal card on `--bg-paper-soft` (`#F2EFE8`) with `1px solid #DFD9CE` (or `--bg-cinema-elevated` with `1px solid #2E2C29` in dark bands), `10px` radius, `20px 24px` padding.
- **Layout**:
  1. Left: Circular Play/Pause button (`48px` diameter, `--action-primary` fill, crisp play/pause icon).
  2. Center: Recording title in Editorial Serif (`20px`), speaker/context subtitle in Display Sans (`14px`, muted), and an interactive **horizontal vertical-bar waveform** (`40px` height, `2px`–`3px` rounded bars with `2px` gaps). Played bars render in `--accent-sage` or `--accent-taupe`; unplayed bars render in `--waveform-idle`. Clicking or dragging anywhere on the waveform seeks smoothly.
  3. Right: Monospace current time / total duration (`01:18 / 04:05`) and an optional quiet `Transcript` toggle link.
- **Expandable Transcript**: Clicking `Transcript` smoothly reveals a readable serif transcript drawer directly beneath the waveform inside the card, separated by a `1px` hairline rule—essential for hearing-impaired visitors and for preserving spoken words.
- **Single-Playback Rule**: Starting one audio or video item automatically pauses any other active audio or video player on the page.

### Navigation & Header
- **Minimal Top Bar**: Single row (`64px` height), sticky with subtle backdrop blur (`backdrop-filter: blur(12px)`), translucent background matching the current band.
- **Navigation Links**: Maximum 5 quiet links (`Life Story`, `Photos`, `Videos`, `Audio`, `Memories & Service`), Display Sans `13px` uppercase or `14px` sentence case, generous spacing (`28px` gap).

### Guestbook / Share a Memory Form
- **Surface**: `--bg-paper-soft` card with `1px solid #DFD9CE`, `12px` radius, `32px` padding.
- **Inputs**: `--bg-paper` fill, `1px solid #CFC8BC` border, `8px` radius, `16px` font size (prevents mobile iOS zoom), clear visible labels above every field (never rely solely on placeholder text).
- **Focus State**: `2px solid --accent-sage` with `2px` offset.

---

## 5. Layout Principles

### Page Rhythm (Alternating Light & Dark Bands)
Structure the remembrance site as a calm, unhurried vertical narrative:
1. **Band 1 — Cinematic Hero (`--bg-cinema`)**: Full-bleed or softly framed portrait, full name, life dates, and a single short tribute line.
2. **Band 2 — Life Story & Obituary (`--bg-paper`)**: Narrow reading column (`max-width: 68ch` / `720px`) for effortless reading, accented by an optional pull quote.
3. **Band 3 — Tribute Film & Video Clips (`--bg-cinema`)**: Featured memorial video + 2-column grid of home videos and recorded family toasts.
4. **Band 4 — Voices, Eulogies & Favorite Songs (`--bg-paper`)**: Stacked or 2-column grid of quiet audio-waveform cards with expandable transcripts.
5. **Band 5 — Photo Archive (`--bg-cinema` or `--bg-paper-soft`)**: Filterable by era or chapter (e.g., `Early Years`, `Family`, `Travels`) using oat-toned pills, opening into a dark full-screen lightbox.
6. **Band 6 — Shared Memories & Service Details (`--bg-paper`)**: Clean 2-column service logistics card (date, venue, address link, memorial donation info) followed by the guestbook feed and "Share a Memory" form.

### Spacing & Grid Tokens
- **Container Max Width**: `1200px` for galleries and media bands; `720px` (`68ch`) for reading bands.
- **Section Vertical Padding**: `96px` desktop / `56px` mobile (generous breathing room prevents crowding).
- **Grid Gutters**: `24px` desktop / `16px` mobile.
- **Base Spacing Scale**: `4px`, `8px`, `12px`, `16px`, `24px`, `32px`, `48px`, `64px`, `96px`.

---

## 6. Depth & Elevation

Follow Runway's "invisible interface" rule: create hierarchy through **band contrast, generous whitespace, and 1px hairline borders** rather than drop shadows.

- **Level 0 (Page Canvas)**: Flat `--bg-cinema` or `--bg-paper`.
- **Level 1 (Cards & Audio Players)**: Surface tone shift (`--bg-paper-soft` or `--bg-cinema-elevated`) + `1px` hairline border. Zero box-shadow.
- **Level 2 (Sticky Header & Floating Controls)**: Translucent surface + `backdrop-filter: blur(12px)` + bottom `1px` hairline border.
- **Level 3 (Photo Lightbox / Video Modal)**: Full-viewport `--bg-cinema` (`rgba(18, 18, 17, 0.96)`) overlay with subtle fade-in (`250ms ease`).

---

## 7. Do's and Don'ts

### Do
- Keep body prose at `18px`–`19px` in a warm serif so older family members can read comfortably without zooming.
- Preserve original photo orientations and frame portraits thoughtfully so faces are never awkwardly cropped.
- Pause all other media automatically when a visitor plays a video or audio clip.
- Provide transcripts or captions for audio recordings and videos wherever available.
- Respect `prefers-reduced-motion: reduce` by disabling hover zooms and cross-fades.

### Don't
- Never autoplay audio or video with sound on page load.
- Never use harsh pure black (`#000000`) with pure white (`#FFFFFF`) glaring contrast, neon accents, glowing SaaS gradients, or playful/bouncy animations.
- Never crowd photos with overlaid badges, like-counters, or social share clutter—keep interactions quiet and optional.
- Never hide critical service dates, addresses, or obituary text behind accordions or carousels.
- Never use placeholder icons or stock illustrations where a real photograph or clean typography belongs.

---

## 8. Responsive Behavior

| Breakpoint | Layout Adjustments |
| :--- | :--- |
| **Desktop (`>= 1024px`)** | 3-column editorial photo grid, 2-column supporting video grid, full horizontal audio waveform cards with inline duration + transcript toggle, sticky 5-link top nav. |
| **Tablet (`768px – 1023px`)** | 2-column photo and video grids, `72px` section padding, horizontal audio cards with slightly compressed waveform width. |
| **Mobile (`< 768px`)** | Single-column flow for prose, video, and audio cards; 1- or 2-column photo gallery with `12px` gutter; stacked audio card header above full-width interactive waveform; compact mobile menu drawer with `48px` tap targets; `56px` section padding. |

---

## 9. Agent Prompt Guide

When instructing your AI coding agent with this file in your project root, use a prompt like:

> Build a funeral remembrance and memorial website following `DESIGN.md`. Alternate between deep warm-charcoal (`#121211`) screening bands for the hero, tribute video theater, and photo lightbox, and warm ivory paper (`#FAF9F5`) reading bands for the life story, service details, and guestbook. Pair Plus Jakarta Sans for headings/labels with Newsreader serif (`19px` body) for all written stories and captions. Include a unified media experience: an editorial mixed-aspect photo gallery with a keyboard-accessible dark lightbox, a featured 16:9 tribute video section with supporting clips, and quiet horizontal audio-waveform player cards (inspired by ElevenLabs, styled in muted taupe/sage) with single-playback coordination and expandable transcripts. Keep all UI chrome restrained, accessible for older relatives, and free of autoplay audio or flashy animations.

---

## 10. Implementation & Configuration Notes

The live site is built with **Vite + Vanilla HTML/CSS/JS** (`base: './'`, `.jfif` asset support) and deployed statically to GitHub Pages via `.github/workflows/deploy-pages.yml` on every push to `main`.

### Config-Driven & Auto-Discovered Content
- **Luminous Outdoor Hero (`src/assets/hero-sanctuary.jpg`)**: Uses a serene, lighter-toned outdoor Catholic monastery garden sanctuary (limestone archway, white lilies, morning sunbeams, and distant stone cross) softly veiled in warm ivory (`--bg-paper`) with warm-charcoal ink (`--text-ink`), `--action-primary` / `--bg-oat-pill` buttons, and a light translucent sticky header at the top of the page.
- **Verbatim Obituary (`OBITUARY.md`)**: Imported directly at build time so the family's exact wording is rendered without alteration.
- **Photo Archive (`./Photos/` & `captions.json`)**: Images (`.jpg`, `.jpeg`, `.jfif`, `.png`, `.webp`) in `./Photos/` are auto-loaded via `import.meta.glob`, excluding `Main Photo.*` and `/Photos/private/`. Optional captions, years, people, contributors, and era filter pills are configured in `captions.json` (photos without entries display cleanly with no filename clutter). Solo cards are constrained to `max-width: 520px` and centered.
- **Discreet Private Photos Gate (`/Photos/private/`)**: A subtle `Private Photos` button (`44px` tap target) sits below a `1px` hairline divider at the bottom of the Photo Archive band. Clicking it opens an inline `#1C1B1A` password panel (`16px` input, visible `Family Password` label, `Unlock`/`Cancel`, `Escape` to dismiss). Passwords are verified client-side against a SHA-256 hash (`wyandotte`, case-insensitive), persisted for the current tab via `sessionStorage`, and can be re-locked at any time with `Hide Private Photos`.
- **Modular Media (`media.json`) & Service Details (`service.json`)**: The Tribute Video Theater, Audio Waveform Cards, their corresponding header links, and the Service Details card remain hidden until populated.
- **Adaptive Sticky Header**: The `64px` translucent header dynamically switches `data-theme="dark"` / `"light"` to match the band beneath it, with a `48px` mobile hamburger drawer.
- **Guestbook Anti-Bot & Fallback (`memories.json`)**: Supports any static `formEndpoint` (or falls back to `localStorage` when blank) and includes a hidden `_gotcha` honeypot field plus a **10-second minimum time-to-submit timer** (`MIN_SUBMIT_MS = 10000`) to silently drop automated bot submissions.

