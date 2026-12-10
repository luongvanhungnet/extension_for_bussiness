export const DEFAULT_MAX_CHARS = 20_000;

/**
 * Extracts main readable text from a Document, stripping noise elements
 * (<script>, <style>, <nav>, <footer>), normalizing whitespace, and
 * truncating to `maxChars` to guard token budgets.
 *
 * Self-contained (no module-scope references) so it can be injected via
 * `chrome.scripting.executeScript({ func: cleanDomText })`; `doc` then defaults to the page document.
 */
export function cleanDomText(doc: Document = document, maxChars = 20_000): string {
  const NOISE_SELECTOR = 'script, style, nav, footer';
  if (!doc.body) {
    return '';
  }

  const clonedBody = doc.body.cloneNode(true) as HTMLElement;
  const noiseElements = clonedBody.querySelectorAll(NOISE_SELECTOR);
  for (const el of noiseElements) {
    el.remove();
  }

  const rawText = clonedBody.textContent ?? '';
  const normalized = rawText.replace(/\s+/g, ' ').trim();

  if (maxChars <= 0) {
    return '';
  }

  return normalized.slice(0, maxChars);
}
