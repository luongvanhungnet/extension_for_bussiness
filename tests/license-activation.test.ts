// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  activateLicense,
  createLicenseVerifier,
  isLicensed,
  MAX_LICENSE_KEY_LENGTH,
} from '../extension/background/license.js';
import { createMessageHandler } from '../extension/background/index.js';
import { getRemainingQuota } from '../extension/background/quota.js';
import type { StorageLike } from '../extension/background/cache.js';
import { isActivateLicenseMessage, isGetStatusMessage } from '../src/shared/messages.js';
import { SUPPORTED_LOCALES, TRANSLATIONS } from '../extension/popup/i18n.js';

function memoryStorage(initial: Record<string, unknown> = {}) {
  const data: Record<string, unknown> = { ...initial };
  const storage: StorageLike = {
    async get(keys) {
      const list = Array.isArray(keys) ? keys : [keys];
      return Object.fromEntries(list.filter((k) => k in data).map((k) => [k, data[k]]));
    },
    async set(items) {
      Object.assign(data, items);
    },
  };
  return { storage, data };
}

describe('message guards', () => {
  it('validates license and status messages', () => {
    expect(isActivateLicenseMessage({ type: 'ACTIVATE_LICENSE', licenseKey: 'abc' })).toBe(true);
    expect(isActivateLicenseMessage({ type: 'ACTIVATE_LICENSE', licenseKey: 1 })).toBe(false);
    expect(isGetStatusMessage({ type: 'GET_STATUS' })).toBe(true);
    expect(isGetStatusMessage({ type: 'EXTRACT' })).toBe(false);
  });
});

describe('activateLicense', () => {
  it('stores licensed=true on a valid key', async () => {
    const { storage, data } = memoryStorage();
    const verifier = vi.fn().mockResolvedValue({ valid: true, expiresAt: '2099-01-01T00:00:00Z' });
    const res = await activateLicense(storage, verifier, '  KEY-1  ');
    expect(res).toEqual({ ok: true });
    expect(verifier).toHaveBeenCalledWith('KEY-1');
    expect(data).toMatchObject({ licensed: true, licenseKey: 'KEY-1', licenseExpiresAt: '2099-01-01T00:00:00Z' });
    expect(await isLicensed(storage)).toBe(true);
  });

  it('stays unlicensed on invalid/expired key', async () => {
    const { storage, data } = memoryStorage({ licensed: true });
    const res = await activateLicense(storage, vi.fn().mockResolvedValue({ valid: false }), 'BAD');
    expect(res).toEqual({ ok: false, errorCode: 'invalidLicense' });
    expect(data.licensed).toBe(false);
  });

  it('does not change status on network failure', async () => {
    const { storage, data } = memoryStorage();
    const res = await activateLicense(storage, vi.fn().mockRejectedValue(new Error('net')), 'KEY');
    expect(res).toEqual({ ok: false, errorCode: 'licenseNetworkError' });
    expect(data.licensed).toBeUndefined();
  });

  it('rejects empty or overlong keys without calling the verifier', async () => {
    const { storage } = memoryStorage();
    const verifier = vi.fn();
    expect(await activateLicense(storage, verifier, '   ')).toEqual({ ok: false, errorCode: 'invalidLicense' });
    expect(await activateLicense(storage, verifier, 'x'.repeat(MAX_LICENSE_KEY_LENGTH + 1))).toEqual({
      ok: false,
      errorCode: 'invalidLicense',
    });
    expect(verifier).not.toHaveBeenCalled();
  });

  it('treats an expired stored license as unlicensed', async () => {
    const { storage } = memoryStorage({ licensed: true, licenseExpiresAt: '2020-01-01T00:00:00Z' });
    expect(await isLicensed(storage)).toBe(false);
  });
});

describe('createLicenseVerifier', () => {
  it('POSTs the key to the worker', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(JSON.stringify({ valid: true }), { status: 200 }));
    const result = await createLicenseVerifier('http://w', fetchImpl)('K');
    expect(result.valid).toBe(true);
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://w/api/v1/license/verify');
    expect(JSON.parse(init.body as string)).toEqual({ licenseKey: 'K' });
  });

  it('throws on non-2xx', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response('{}', { status: 500 }));
    await expect(createLicenseVerifier('http://w', fetchImpl)('K')).rejects.toThrow();
  });
});

describe('quota status', () => {
  it('reads remaining quota without consuming it', async () => {
    const now = new Date('2026-12-10T00:00:00Z');
    const { storage } = memoryStorage({ daily_extract_quota: { date: '2026-12-10', count: 3 } });
    expect(await getRemainingQuota(storage, false, 10, now)).toBe(7);
    expect(await getRemainingQuota(storage, false, 10, now)).toBe(7);
    expect(await getRemainingQuota(storage, true, 10, now)).toBe(Number.POSITIVE_INFINITY);
  });
});

describe('background handler routing', () => {
  it('handles GET_STATUS and ACTIVATE_LICENSE', async () => {
    const { storage } = memoryStorage();
    const handler = createMessageHandler({
      storage,
      fetcher: vi.fn(),
      verifier: vi.fn().mockResolvedValue({ valid: true }),
      dailyLimit: 5,
    });
    expect(await handler({ type: 'GET_STATUS' })).toEqual({ ok: true, licensed: false, remaining: 5, dailyLimit: 5 });
    expect(await handler({ type: 'ACTIVATE_LICENSE', licenseKey: 'K' })).toEqual({ ok: true });
    expect(await handler({ type: 'GET_STATUS' })).toMatchObject({ licensed: true, remaining: null });
  });

  it('returns quotaExceeded errorCode when the free quota is used up', async () => {
    const today = new Date().toISOString().slice(0, 10);
    const { storage } = memoryStorage({ daily_extract_quota: { date: today, count: 1 } });
    const handler = createMessageHandler({ storage, fetcher: vi.fn(), verifier: vi.fn(), dailyLimit: 1 });
    const res = await handler({ type: 'EXTRACT', url: 'https://a.com', content: 'x', preset: 'jobs' });
    expect(res).toMatchObject({ ok: false, errorCode: 'quotaExceeded' });
  });
});

describe('i18n', () => {
  const keys = [
    'licenseLabel',
    'licensePlaceholder',
    'activateButton',
    'activatingStatus',
    'licenseActivated',
    'invalidLicense',
    'licenseNetworkError',
    'quotaRemaining',
    'quotaExceeded',
    'upgradeLink',
    'licensedBadge',
  ] as const;
  it('has all new license strings in all 15 locales', () => {
    expect(SUPPORTED_LOCALES).toHaveLength(15);
    for (const locale of SUPPORTED_LOCALES) {
      for (const key of keys) {
        expect(TRANSLATIONS[locale][key], `${locale}.${key}`).toBeTruthy();
      }
      expect(TRANSLATIONS[locale].quotaRemaining).toContain('{n}');
    }
  });
});

describe('popup license UI', () => {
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
  afterEach(() => vi.unstubAllGlobals());

  const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

  async function setup() {
    const mod = await import('../extension/popup/popup.js');
    mod.initPopup();
    await mod.refreshStatus();
    return mod;
  }

  it('shows remaining free quota', async () => {
    sendMessage.mockResolvedValue({ ok: true, licensed: false, remaining: 4, dailyLimit: 10 });
    await setup();
    expect(el('quota-text').textContent).toBe(en.quotaRemaining.replace('{n}', '4').replace('{limit}', '10'));
    expect(el('license-section').hidden).toBe(false);
    expect(el('upgrade-link').hidden).toBe(true);
  });

  it('activates a valid key and hides the license form', async () => {
    sendMessage.mockImplementation(async (msg: { type: string }) =>
      msg.type === 'ACTIVATE_LICENSE' ? { ok: true } : { ok: true, licensed: true, remaining: null, dailyLimit: 10 },
    );
    const mod = await setup();
    el<HTMLInputElement>('license-input').value = ' KEY ';
    await mod.activateLicenseKey();
    expect(sendMessage).toHaveBeenCalledWith({ type: 'ACTIVATE_LICENSE', licenseKey: 'KEY' });
    expect(el('license-status').textContent).toBe(en.licenseActivated);
    expect(el('license-section').hidden).toBe(true);
    expect(el('quota-text').textContent).toBe(en.licensedBadge);
  });

  it('shows a localized error for an invalid key', async () => {
    sendMessage.mockImplementation(async (msg: { type: string }) =>
      msg.type === 'ACTIVATE_LICENSE'
        ? { ok: false, errorCode: 'invalidLicense' }
        : { ok: true, licensed: false, remaining: 10, dailyLimit: 10 },
    );
    const mod = await setup();
    el<HTMLInputElement>('license-input').value = 'BAD';
    await mod.activateLicenseKey();
    expect(el('license-status').textContent).toBe(en.invalidLicense);
    expect(el('license-section').hidden).toBe(false);
  });

  it('shows upgrade prompt when quota is exceeded', async () => {
    sendMessage.mockImplementation(async (msg: { type: string }) =>
      msg.type === 'EXTRACT'
        ? { ok: false, error: 'quota', errorCode: 'quotaExceeded' }
        : { ok: true, licensed: false, remaining: 0, dailyLimit: 10 },
    );
    const mod = await setup();
    await mod.runExtraction();
    expect(el('status-text').textContent).toBe(`${en.errorPrefix} ${en.quotaExceeded}`);
    expect(el('upgrade-link').hidden).toBe(false);
    expect(el<HTMLAnchorElement>('upgrade-link').rel).toContain('noopener');
  });
});
