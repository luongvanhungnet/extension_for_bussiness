import { describe, expect, it } from 'vitest';
import { cleanDomText, DEFAULT_MAX_CHARS } from '../extension/content/dom-cleaner.js';

interface MockNode {
  tagName: string;
  textContent: string | null;
  children: MockNode[];
  remove: () => void;
}

function createMockElement(tagName: string, textContent: string, children: MockNode[] = []): MockNode {
  const node: MockNode = {
    tagName: tagName.toUpperCase(),
    textContent,
    children,
    remove: () => {
      // No-op for detached node; parent filtering handles removal in mock
    },
  };
  return node;
}

function createMockDocument(bodyNodes: MockNode[] | null): Document {
  if (bodyNodes === null) {
    return { body: null } as unknown as Document;
  }

  const currentNodes = [...bodyNodes];

  const mockBody = {
    cloneNode: () => {
      const clonedNodes = currentNodes.map((n) => ({ ...n }));
      const clonedRoot = {
        querySelectorAll: (selector: string) => {
          const tags = new Set(
            selector
              .split(',')
              .map((s) => s.trim().toUpperCase())
              .filter(Boolean),
          );
          return clonedNodes
            .filter((n) => tags.has(n.tagName))
            .map((n) => ({
              remove: () => {
                const idx = clonedNodes.indexOf(n);
                if (idx !== -1) clonedNodes.splice(idx, 1);
              },
            }));
        },
        get textContent() {
          return clonedNodes.map((n) => n.textContent ?? '').join(' ');
        },
      };
      return clonedRoot;
    },
  };

  return { body: mockBody } as unknown as Document;
}

describe('cleanDomText', () => {
  it('strips script, style, nav, and footer elements while keeping main content', () => {
    const doc = createMockDocument([
      createMockElement('nav', 'Home About Contact'),
      createMockElement('style', '.header { color: red; }'),
      createMockElement('main', '  Product   Price  $19.99  '),
      createMockElement('script', 'console.log("tracking");'),
      createMockElement('footer', 'Copyright 2026'),
    ]);

    const result = cleanDomText(doc);
    expect(result).toBe('Product Price $19.99');
  });

  it('truncates output to DEFAULT_MAX_CHARS (20,000) by default', () => {
    const longText = 'a'.repeat(25_000);
    const doc = createMockDocument([createMockElement('article', longText)]);

    const result = cleanDomText(doc);
    expect(DEFAULT_MAX_CHARS).toBe(20_000);
    expect(result.length).toBe(20_000);
  });

  it('respects a custom maxChars limit', () => {
    const doc = createMockDocument([createMockElement('p', 'Hello world from AI Web-to-Sheet')]);

    const result = cleanDomText(doc, 11);
    expect(result).toBe('Hello world');
  });

  it('returns empty string when document.body is null', () => {
    const doc = createMockDocument(null);
    expect(cleanDomText(doc)).toBe('');
  });
});
