# System Architecture & Contract: AI Web-to-Sheet

This document defines the module boundaries, data flow, API schemas, and storage schemas for the **AI Web-to-Sheet** Chrome Extension (Manifest V3) and its serverless proxy.

---

## 1. Module Boundaries

| Module | Responsibility | Forbidden |
| :--- | :--- | :--- |
| `extension/content` | Extracts DOM, strips noise (`<script>`, `<style>`, `<nav>`, `<footer>`), normalizes to clean text/Markdown, truncates to token guard limit. | Direct network calls to AI APIs; storing secrets. |
| `extension/popup` | Renders UI, manages 15-locale i18n (`en`, `es`, `de`, `fr`, `ja`, `pt_BR`, `zh_CN`, `ko`, `it`, `ru`, `zh_TW`, `hi`, `ar`, `id`, `vi`), preset selection, CSV/TSV export. | Direct DOM scraping; holding AI API keys. |
| `extension/background` | Service worker managing `chrome.storage.local` cache, `chrome.identity` OAuth2 (Google Sheets), and proxy communication. | Heavy UI rendering. |
| `worker/` (Cloudflare Worker) | Stateless proxy: validates License Key & quota, enforces rate limits, executes AI fallback chain (`GEMINI` $\rightarrow$ `GROQ` $\rightarrow$ `OPENROUTER` $\rightarrow$ `MISTRAL` $\rightarrow$ `DEEPSEEK` final fallback). | Persisting user-scraped page content. |

---

## 2. Data Flow

```mermaid
sequenceDiagram
    actor User
    participant Popup as extension/popup
    participant Content as extension/content
    participant Bg as extension/background
    participant Worker as worker/ (CF Proxy)
    participant AI as AI Provider Chain

    User->>Popup: Click "Extract" (with Preset)
    Popup->>Content: Request cleaned page text
    Content-->>Popup: Return cleanedText (<= 20k chars)
    Popup->>Bg: Request extraction (url, cleanedText, schema)
    Bg->>Bg: Check extractionCache
    alt Cache Hit
        Bg-->>Popup: Return cached JSON
    else Cache Miss
        Bg->>Worker: POST /api/v1/extract
        Worker->>Worker: Verify License / Quota / Rate Limit
        Worker->>AI: Call Primary (.env) -> Fallback -> DeepSeek
        AI-->>Worker: Structured JSON
        Worker-->>Bg: Return data + remainingQuota
        Bg->>Bg: Save to extractionCache
        Bg-->>Popup: Return JSON
    end
    Popup->>User: Render table / Export CSV, TSV, or Google Sheets
```

---

## 3. API Schema (`Extension <-> Cloudflare Worker`)

### `POST /api/v1/extract`
Extracts structured rows from cleaned page text.

**Request:**
```json
{
  "url": "https://example.com/product/123",
  "cleanedText": "Product Name: Ergonomic Chair...",
  "schemaColumns": [
    { "key": "name", "label": "Product Name", "description": "Title of the product" },
    { "key": "price", "label": "Price", "description": "Numeric price with currency" }
  ],
  "locale": "en",
  "licenseKey": "opt_lemonsqueezy_key",
  "deviceId": "uuid-v4"
}
```

**Response (`200 OK`):**
```json
{
  "data": [
    { "name": "Ergonomic Chair", "price": "$299.00" }
  ],
  "providerUsed": "gemini",
  "tokensUsed": 1420,
  "remainingQuota": 19
}
```

### `POST /api/v1/license/verify`
Validates a user's Lemon Squeezy / Polar license key.

**Request:**
```json
{
  "licenseKey": "lemonsqueezy_key",
  "deviceId": "uuid-v4"
}
```

**Response (`200 OK`):**
```json
{
  "valid": true,
  "tier": "pro",
  "expiresAt": "2027-01-09T00:00:00Z"
}
```

---

## 4. Storage Schema

### Client-Side (`chrome.storage.local`)
- `settings`: `{ locale: string, licenseKey: string | null, deviceId: string }`
- `presets`: `Array<{ id: string, name: string, columns: Array<{ key: string, label: string, description: string }> }>`
- `extractionCache`: `Record<urlHash, { timestamp: number, schemaHash: string, data: Array<Record<string, string>> }>`

### Server-Side (`Cloudflare Worker KV`)
- `quota:<deviceId|licenseKey>`: `{ count: number, resetAt: number }`
- `license_cache:<licenseKey>`: `{ valid: boolean, tier: string, cachedAt: number }`
