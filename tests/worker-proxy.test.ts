import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import worker from '../worker/index';
import type { WorkerEnv } from '../worker/ai-proxy';

describe('Cloudflare Worker Proxy & AI Fallback', () => {
  const baseEnv: WorkerEnv = {
    OPENAI_API_KEY: 'test-openai-key',
    DEEPSEEK_API_KEY: 'test-deepseek-key',
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns structured JSON from primary provider when it succeeds', async () => {
    const mockFetch = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  rows: [{ title: 'Item 1', price: '$10' }],
                }),
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', mockFetch);

    const request = new Request('https://worker.example.com/api/v1/extract', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: '<table><tr><td>Item 1</td><td>$10</td></tr></table>',
        schema: { title: 'string', price: 'string' },
      }),
    });

    const response = await worker.fetch(request, baseEnv);
    expect(response.status).toBe(200);

    const json = (await response.json()) as {
      provider: string;
      data: { rows: Array<{ title: string; price: string }> };
    };
    expect(json.provider).toBe('openai');
    expect(json.data.rows).toEqual([{ title: 'Item 1', price: '$10' }]);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('falls back to DeepSeek when primary provider fails and returns valid JSON', async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: 'Rate limit exceeded' }), {
          status: 429,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    rows: [{ title: 'Fallback Item', price: '$25' }],
                  }),
                },
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );
    vi.stubGlobal('fetch', mockFetch);

    const request = new Request('https://worker.example.com/api/v1/extract', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: '<div>Fallback Item - $25</div>',
        schema: { title: 'string', price: 'string' },
      }),
    });

    const response = await worker.fetch(request, baseEnv);
    expect(response.status).toBe(200);

    const json = (await response.json()) as {
      provider: string;
      data: { rows: Array<{ title: string; price: string }> };
    };
    expect(json.provider).toBe('deepseek');
    expect(json.data.rows).toEqual([{ title: 'Fallback Item', price: '$25' }]);
    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(mockFetch.mock.calls[1]?.[0]).toContain('deepseek.com');
  });

  it('returns 405 for non-POST requests and 400 for missing content', async () => {
    const getReq = new Request('https://worker.example.com/api/v1/extract', {
      method: 'GET',
    });
    const getRes = await worker.fetch(getReq, baseEnv);
    expect(getRes.status).toBe(405);

    const badReq = new Request('https://worker.example.com/api/v1/extract', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    const badRes = await worker.fetch(badReq, baseEnv);
    expect(badRes.status).toBe(400);
  });
});
