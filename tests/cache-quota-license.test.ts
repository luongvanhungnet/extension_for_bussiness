import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildCacheKey,
  getCachedExtraction,
  setCachedExtraction,
  type StorageLike,
} from '../extension/background/cache';
import { checkAndConsumeQuota } from '../extension/background/quota';
import { handleExtractRequest } from '../extension/background/index';
import worker from '../worker/index';
import type { WorkerEnv } from '../worker/ai-proxy';

function createMemoryStorage(): StorageLike {
  const store: Record<string, unknown> = {};
  return {
    async get(keys: string | string[]) {
      const keyList = Array.isArray(keys) ? keys : [keys];
      const result: Record<string, unknown> = {};
      for (const k of keyList) {
        if (k in store) result[k] = store[k];
      }
      return result;
    },
    async set(items: Record<string, unknown>) {
      Object.assign(store, items);
    },
  };
}

describe('Slice 5: Caching, Quota & License Verification', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('URL+Schema Cache', () => {
    it('returns cached data on cache hit and skips API call', async () => {
      const storage = createMemoryStorage();
      const apiFetcher = vi.fn().mockResolvedValue({ rows: [{ name: 'From API' }] });

      // First call: cache miss -> calls API and caches result
      const first = await handleExtractRequest({
        storage,
        url: 'https://example.com/products',
        schemaKey: 'products',
        content: 'Sample content',
        isLicensed: true,
        fetcher: apiFetcher,
      });

      expect(first.cached).toBe(false);
      expect(first.data).toEqual({ rows: [{ name: 'From API' }] });
      expect(apiFetcher).toHaveBeenCalledTimes(1);

      // Second call: cache hit -> skips API call
      const second = await handleExtractRequest({
        storage,
        url: 'https://example.com/products',
        schemaKey: 'products',
        content: 'Sample content',
        isLicensed: true,
        fetcher: apiFetcher,
      });

      expect(second.cached).toBe(true);
      expect(second.data).toEqual({ rows: [{ name: 'From API' }] });
      expect(apiFetcher).toHaveBeenCalledTimes(1);
    });

    it('treats expired cache entries as cache miss', async () => {
      const storage = createMemoryStorage();
      const now = 1_700_000_000_000;
      await setCachedExtraction(storage, 'https://example.com', 'default', { ok: true }, now);

      const hit = await getCachedExtraction(storage, 'https://example.com', 'default', 60_000, now + 10_000);
      expect(hit).toEqual({ ok: true });

      const miss = await getCachedExtraction(storage, 'https://example.com', 'default', 60_000, now + 120_000);
      expect(miss).toBeNull();
      expect(buildCacheKey('https://example.com', 'default')).toContain('default');
    });
  });

  describe('Quota', () => {
    it('enforces daily limit for free users and bypasses for licensed users', async () => {
      const storage = createMemoryStorage();
      const now = new Date('2026-12-10T10:00:00Z');

      const r1 = await checkAndConsumeQuota(storage, false, 2, now);
      const r2 = await checkAndConsumeQuota(storage, false, 2, now);
      const r3 = await checkAndConsumeQuota(storage, false, 2, now);

      expect(r1.allowed).toBe(true);
      expect(r2.allowed).toBe(true);
      expect(r3.allowed).toBe(false);

      const licensed = await checkAndConsumeQuota(storage, true, 2, now);
      expect(licensed.allowed).toBe(true);
    });
  });

  describe('POST /api/v1/license/verify', () => {
    it('returns valid: false for empty or invalid license keys', async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ valid: false, error: 'license_key not found' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
      vi.stubGlobal('fetch', fetchMock);

      const req = new Request('https://worker.example.com/api/v1/license/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ licenseKey: 'INVALID-KEY' }),
      });

      const res = await worker.fetch(req, {} as WorkerEnv);
      expect(res.status).toBe(200);
      const body = (await res.json()) as { valid: boolean };
      expect(body.valid).toBe(false);
    });

    it('returns valid: false for expired license keys', async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            valid: true,
            license_key: {
              status: 'expired',
              expires_at: '2020-01-01T00:00:00Z',
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );
      vi.stubGlobal('fetch', fetchMock);

      const req = new Request('https://worker.example.com/api/v1/license/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ licenseKey: 'EXPIRED-KEY' }),
      });

      const res = await worker.fetch(req, {} as WorkerEnv);
      expect(res.status).toBe(200);
      const body = (await res.json()) as { valid: boolean; reason?: string };
      expect(body.valid).toBe(false);
      expect(body.reason).toBe('expired');
    });

    it('returns valid: true for active non-expired license keys', async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            valid: true,
            license_key: {
              status: 'active',
              expires_at: '2099-01-01T00:00:00Z',
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );
      vi.stubGlobal('fetch', fetchMock);

      const req = new Request('https://worker.example.com/api/v1/license/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ licenseKey: 'VALID-KEY-123' }),
      });

      const res = await worker.fetch(req, {} as WorkerEnv);
      expect(res.status).toBe(200);
      const body = (await res.json()) as { valid: boolean; expiresAt?: string };
      expect(body.valid).toBe(true);
      expect(body.expiresAt).toBe('2099-01-01T00:00:00Z');
    });
  });
});
