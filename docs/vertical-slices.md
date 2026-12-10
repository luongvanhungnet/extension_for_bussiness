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

## Slice 6: Extension Build & Bundle Pipeline (`scripts/build-extension.mjs`)
- **Scope:** Bundle TypeScript entry points (`background`, `content`, `popup`) with `esbuild` and copy static assets (`manifest.json`, HTML/CSS, icons) into `dist/extension/`.
- **Acceptance Criteria:**
  - `npm run build` succeeds and outputs a loadable Chrome Extension in `dist/extension/`.

## Slice 7: Complete Chrome Extension `manifest.json` & Wiring (`extension/`)
- **Scope:** Add `action.default_popup`, `background.service_worker`, `icons` (16/48/128px), and `host_permissions` to `manifest.json`, and ensure popup/background/content entry points align with built paths.
- **Acceptance Criteria:**
  - Unit tests validate `manifest.json` required fields and asset/script paths.

## Slice 8: Cloudflare Worker Deployment Config (`wrangler.toml`)
- **Scope:** Add `wrangler.toml` targeting `worker/index.ts`, plus `dev:worker` and `deploy:worker` scripts in `package.json`.
- **Acceptance Criteria:**
  - `wrangler.toml` is valid and `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` all pass.

## Slice 9: End-to-End Extract Data Wiring
- **Scope:** Connect `#extract-btn` in `extension/popup/popup.ts` to query the active tab, run the DOM cleaner (`extension/content/dom-cleaner.ts`), send the cleaned DOM + selected preset to the background/worker (`extension/background/index.ts` -> `worker/index.ts`), and render the returned rows via `setExtractionResult()` with loading and error states.
- **Acceptance Criteria:**
  - Clicking `#extract-btn` triggers extraction on the active tab, updates `#status-text` during loading/success/error, and populates `#preview-table` (enabling Copy TSV and Download CSV).
  - Unit tests cover `#extract-btn` click handling, loading/error states, and message passing.
  - `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` all pass.

## Slice 10: License Activation UI (`extension/popup` + `extension/background`)
- **Scope:** Add a license key input + "Activate" button to the popup, send the key to the background which calls `POST /api/v1/license/verify`, persist license status in `chrome.storage.local`, and pass `isLicensed` into `handleExtractRequest()`. Show remaining free quota and an upgrade link when the quota is exceeded.
- **Acceptance Criteria:**
  - Valid key stores `licensed: true` and removes the quota limit; invalid/expired key shows a localized error and stays unlicensed.
  - Quota-exceeded state shows a localized upgrade prompt; all new strings exist in all 15 locales.
  - Unit tests cover activation success/failure, persistence, and quota display.
  - `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` all pass.

## Slice 11: Custom Preset Column Input (`extension/popup` + `src/shared`)
- **Scope:** When "Custom Table" is selected, reveal a text input for comma-separated column names (or a short description), convert it into an extraction schema/prompt, and include it in the extract message. Persist the last custom columns in `chrome.storage.local`.
- **Acceptance Criteria:**
  - Input is visible only for the custom preset; empty or invalid input blocks extraction with a localized validation message.
  - Column input is sanitized (trimmed, deduplicated, max 20 columns, max length per name) before being sent.
  - Cache key includes the custom schema so different columns don't return stale results.
  - Unit tests cover schema building, validation, and persistence; all checks (`typecheck`, `lint`, `test`, `build`) pass.

## Slice 12: Worker Hardening (`worker/`)
- **Scope:** Restrict CORS to the extension origin (`chrome-extension://<id>` via env var), add per-client rate limiting (Cloudflare KV or Durable Object / rate-limit binding), enforce max request body size, and validate `schema`/`prompt` fields. Document `wrangler secret put` for all API keys.
- **Acceptance Criteria:**
  - Requests from non-allowed origins are rejected with 403; allowed origin succeeds.
  - Exceeding the rate limit returns 429 with `Retry-After`; oversized bodies return 413; malformed `schema` returns 400.
  - No API keys in source or `wrangler.toml`; README documents secret setup.
  - Integration tests cover CORS, rate limit, size limit, and validation; all checks (`typecheck`, `lint`, `test`, `build`) pass.
