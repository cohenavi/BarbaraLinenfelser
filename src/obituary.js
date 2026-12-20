import obituaryRaw from '/OBITUARY.md?raw';

/**
 * Renders the exact family wording from OBITUARY.md without rewriting or abridging.
 */
export function initObituary() {
  const headingEl = document.getElementById('story-heading');
  const containerEl = document.getElementById('obituary-content');
  if (!containerEl) return;

  const blocks = obituaryRaw
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  if (blocks.length === 0) return;

  // The first line of OBITUARY.md is the title ("In Loving Memory of Barbara E. Linenfelser")
  const [titleLine, ...paragraphs] = blocks;

  if (headingEl && titleLine) {
    headingEl.textContent = titleLine;
  }

  const fragment = document.createDocumentFragment();
  for (const paragraph of paragraphs) {
    const p = document.createElement('p');
    p.textContent = paragraph;
    fragment.appendChild(p);
  }

  containerEl.replaceChildren(fragment);
}
