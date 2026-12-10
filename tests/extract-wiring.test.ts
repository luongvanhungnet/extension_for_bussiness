// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PRESET_SCHEMAS,
  isExtractMessage,
  normalizeRows,
  type ExtractMessage,
  type ExtractResponse,
} from '../src/shared/messages.js';
import { createMessageHandler, createWorkerFetcher } from '../extension/background/index.js';
import type { StorageLike } from '../extension/background/cache.js';
import { TRANSLATIONS } from '../extension/popup/i18n.js';

function memoryStorage(): StorageLike {
  const data: Record<string, unknown> = {};
  return {
    async get(keys) {
      const list = Array.isArray(keys) ? keys : [keys];
      return Object.fromEntries(list.filter((k) => k in data).map((k) => [k, data[k]]));
    },
    async set(items) {
      Object.assign(data, items);
    },
  };
}

const validMessage: ExtractMessage = {
  type: 'EXTRACT',
  url: 'https://example.com/products',
  content: 'Widget $10 Gadget $20',
  preset: 'ecommerce',
};

describe('shared messages', () => {
  it('defines schemas for all presets', () => {
    expect(Object.keys(PRESET_SCHEMAS).sort()).toEqual(['custom', 'ecommerce', 'jobs', 'leads']);
  });

  it('validates extract messages', () => {
    expect(isExtractMessage(validMessage)).toBe(true);
    expect(isExtractMessage({ ...validMessage, content: '  ' })).toBe(false);
    expect(isExtractMessage({ ...validMessage, preset: 'bogus' })).toBe(false);
    expect(isExtractMessage({ type: 'OTHER' })).toBe(false);
    expect(isExtractMessage(null)).toBe(false);
  });

  it('normalizes rows into headers + rows', () => {
    const result = normalizeRows({ rows: [{ name: 'A', price: 1 }, { name: 'B', sku: 'x' }] });
    expect(result.headers).toEqual(['name', 'price', 'sku']);
    expect(result.rows).toHaveLength(2);
  });

  it('returns empty result for malformed data', () => {
    expect(normalizeRows(null)).toEqual({ headers: [], rows: [] });
    expect(normalizeRows({ rows: 'nope' })).toEqual({ headers: [], rows: [] });
    expect(normalizeRows({ rows: [1, null, 'x'] })).toEqual({ headers: [], rows: [] });
  });
});

describe('background message handler', () => {
  it('returns normalized rows on success', async () => {
    const fetcher = vi.fn().mockResolvedValue({ rows: [{ name: 'Widget' }] });
    const handler = createMessageHandler({
      storage: memoryStorage(),
      fetcher,
      isLicensed: async () => false,
    });
    const res = await handler(validMessage);
    expect(res).toEqual({ ok: true, cached: false, result: { headers: ['name'], rows: [{ name: 'Widget' }] } });
    expect(fetcher).toHaveBeenCalledWith(validMessage.content, PRESET_SCHEMAS.ecommerce);
  });

  it('returns error response when fetcher fails', async () => {
    const handler = createMessageHandler({
      storage: memoryStorage(),
      fetcher: vi.fn().mockRejectedValue(new Error('boom')),
      isLicensed: async () => false,
    });
    expect(await handler(validMessage)).toEqual({ ok: false, error: 'boom' });
  });

  it('returns error when quota is exceeded', async () => {
    const handler = createMessageHandler({
      storage: memoryStorage(),
      fetcher: vi.fn().mockResolvedValue({ rows: [] }),
      isLicensed: async () => false,
      dailyLimit: 0,
    });
    const res = await handler(validMessage);
    expect(res.ok).toBe(false);
  });

  it('rejects invalid messages', async () => {
    const handler = createMessageHandler({
      storage: memoryStorage(),
      fetcher: vi.fn(),
      isLicensed: async () => false,
    });
    expect(await handler({ type: 'EXTRACT' })).toEqual({ ok: false, error: 'Invalid extract request' });
  });
});

describe('worker fetcher', () => {
  it('posts content and returns data', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ provider: 'x', data: { rows: [] } }), { status: 200 }),
    );
    const fetcher = createWorkerFetcher('http://w', fetchImpl);
    expect(await fetcher('hello', { a: 'string' })).toEqual({ rows: [] });
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://w/api/v1/extract');
    expect(JSON.parse(init.body as string)).toEqual({ content: 'hello', schema: { a: 'string' } });
  });

  it('throws worker error message on non-2xx', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: 'bad' }), { status: 502 }));
    await expect(createWorkerFetcher('http://w', fetchImpl)('x')).rejects.toThrow('bad');
  });
});

describe('popup extract button', () => {
  const html = readFileSync(resolve(__dirname, '../extension/popup/popup.html'), 'utf8');
  const en = TRANSLATIONS.en;
  let sendMessage: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.resetModules();
    document.documentElement.innerHTML = html.replace(/^<!DOCTYPE html>/i, '');
    sendMessage = vi.fn();
    vi.stubGlobal('chrome', {
      tabs: { query: vi.fn().mockResolvedValue([{ id: 7, url: 'https://example.com' }]) },
      scripting: { executeScript: vi.fn().mockResolvedValue([{ result: 'page text' }]) },
      runtime: { sendMessage },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  async function setup() {
    const mod = await import('../extension/popup/popup.js');
    mod.initPopup();
    return mod;
  }

  const status = () => document.getElementById('status-text')?.textContent;
  const btn = (id: string) => document.getElementById(id) as HTMLButtonElement;

  it('shows loading then renders rows on success', async () => {
    let resolveMsg: (v: ExtractResponse) => void = () => undefined;
    sendMessage.mockReturnValue(new Promise<ExtractResponse>((r) => (resolveMsg = r)));
    const mod = await setup();

    const run = mod.runExtraction();
    await vi.waitFor(() =>
      expect(sendMessage).toHaveBeenCalledWith(expect.objectContaining({ type: 'EXTRACT' })),
    );
    expect(status()).toBe(en.extractingStatus);
    expect(btn('extract-btn').disabled).toBe(true);
    expect(sendMessage).toHaveBeenCalledWith({
      type: 'EXTRACT',
      url: 'https://example.com',
      content: 'page text',
      preset: 'ecommerce',
    });

    resolveMsg({ ok: true, cached: false, result: { headers: ['name'], rows: [{ name: 'W' }] } });
    await run;
    expect(status()).toBe(en.successStatus);
    expect(document.querySelectorAll('#preview-body tr')).toHaveLength(1);
    expect(btn('copy-tsv-btn').disabled).toBe(false);
    expect(btn('download-csv-btn').disabled).toBe(false);
    expect(btn('extract-btn').disabled).toBe(false);
  });

  it('shows error when background fails', async () => {
    sendMessage.mockResolvedValue({ ok: false, error: 'quota' });
    const mod = await setup();
    await mod.runExtraction();
    expect(status()).toBe(`${en.errorPrefix} quota`);
    expect(btn('extract-btn').disabled).toBe(false);
  });

  it('shows error on restricted pages without calling background', async () => {
    (chrome.tabs.query as unknown as ReturnType<typeof vi.fn>).mockResolvedValue([
      { id: 1, url: 'chrome://settings' },
    ]);
    const mod = await setup();
    await mod.runExtraction();
    expect(status()).toBe(`${en.errorPrefix} ${en.restrictedPageError}`);
    expect(sendMessage).not.toHaveBeenCalledWith(expect.objectContaining({ type: 'EXTRACT' }));
  });

  it('shows localized error when page has no readable text', async () => {
    (chrome.scripting.executeScript as unknown as ReturnType<typeof vi.fn>).mockResolvedValue([
      { result: '   ' },
    ]);
    const mod = await setup();
    await mod.runExtraction();
    expect(status()).toBe(`${en.errorPrefix} ${en.noReadableTextError}`);
    expect(sendMessage).not.toHaveBeenCalledWith(expect.objectContaining({ type: 'EXTRACT' }));
  });

  it('wires click on #extract-btn', async () => {
    sendMessage.mockResolvedValue({ ok: true, cached: true, result: { headers: ['a'], rows: [{ a: 1 }] } });
    await setup();
    btn('extract-btn').click();
    await vi.waitFor(() => expect(status()).toBe(en.successStatus));
  });
});
