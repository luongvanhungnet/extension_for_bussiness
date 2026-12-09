# Vertical Slices: AI Web-to-Sheet MVP

Each slice is an independent, testable vertical unit from UI/trigger to output.

## Slice 1: Project Scaffolding & Guardrails
- **Scope:** Initialize `package.json`, TypeScript (`strict: true`), ESLint, Vitest, and Manifest V3 skeleton.
- **Acceptance Criteria:**
  - `npm run typecheck`, `npm run lint`, and `npm test` run and pass on a sample test.

## Slice 2: DOM Cleaner (`extension/content`)
- **Scope:** Extract main page text, strip `<script>`, `<style>`, `<nav>`, `<footer>`, and truncate to 20,000 chars.
- **Acceptance Criteria:**
  - Unit tests verify HTML noise removal and token-guard truncation.

## Slice 3: Cloudflare Worker Proxy & AI Fallback (`worker/`)
- **Scope:** `POST /api/v1/extract` with `.env` provider priority and **DeepSeek** as final fallback.
- **Acceptance Criteria:**
  - Integration tests mock primary provider failure and verify fallback to DeepSeek returns valid structured JSON.

## Slice 4: Popup UI, 15-Locale i18n & CSV/TSV Export (`extension/popup`)
- **Scope:** Preset selector, 15-language switcher, table preview, and UTF-8 BOM CSV / TSV clipboard export.
- **Acceptance Criteria:**
  - Unit tests verify all 15 locale keys exist and CSV/TSV formatting handles special characters/Unicode.

## Slice 5: Caching, Quota & License Verification (`extension/background` + `worker/`)
- **Scope:** `chrome.storage.local` URL+schema cache and `POST /api/v1/license/verify` (Lemon Squeezy/Polar).
- **Acceptance Criteria:**
  - Tests verify cache hit skips API call and expired/invalid license keys return `valid: false`.
