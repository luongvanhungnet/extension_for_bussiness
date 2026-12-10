---
name: project-standards
description: Core development standards, AI API fallback order, i18n locale requirements, and clean code principles for this global Chrome Extension project.
---

# Project Development Standards

Follow these rules for all development, refactoring, and feature work in this repository:

## 1. AI API Priority & Fallback
- Always prioritize the AI APIs configured in the project's `.env` file.
- Use **DeepSeek API** strictly as the **final fallback** when primary APIs fail, hit rate limits, or are unavailable.
- Never hardcode API keys in source files; always load them via environment variables or secure proxy workers.

## 2. Development Language & Global Scope
- Write all code, comments, commit messages, documentation, and internal identifiers in **English** to serve a global audience.
- Keep all user-facing text externalized for internationalization (i18n) rather than hardcoding strings in UI components.

## 3. Supported User Languages (i18n)
The extension must support user selection for the following 15 locales:
- English (`en`)
- Spanish (`es`)
- German (`de`)
- French (`fr`)
- Japanese (`ja`)
- Portuguese - Brazil (`pt_BR`)
- Chinese Simplified (`zh_CN`)
- Korean (`ko`)
- Italian (`it`)
- Russian (`ru`)
- Chinese Traditional (`zh_TW`)
- Hindi (`hi`)
- Arabic (`ar`)
- Indonesian (`id`)
- Vietnamese (`vi`)

## 4. Clean Code & Optimization
- **Clean & Maintainable:** Write small, single-purpose functions with shallow nesting and clear naming so future updates are effortless.
- **Optimize Early:** Minimize token usage (clean DOM before sending to AI), keep bundle size small, and design for low/zero-cost serverless execution.
- **Lean Repository:** Keep the directory structure clean and organized. Remove unused imports, dead code, and temporary files immediately.

## 5. Extract Message Contract
- Shared types live in `src/shared/messages.ts` (`ExtractMessage`, `ExtractResponse`, `PRESET_SCHEMAS`, `normalizeRows`).
- Flow: popup injects `cleanDomText` via `chrome.scripting.executeScript` -> `chrome.runtime.sendMessage({ type: 'EXTRACT', url, content, preset })` -> background (`createMessageHandler`: cache + quota) -> Worker `POST /api/v1/extract`.
- Functions injected with `executeScript({ func })` must be self-contained (no module-scope references).
- Worker URL is configured in `extension/background/config.ts` (`WORKER_BASE_URL`); never put API keys in the extension.
