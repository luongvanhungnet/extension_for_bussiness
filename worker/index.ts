import { extractWithFallback, type ExtractPayload, type WorkerEnv } from './ai-proxy';
import { verifyLicenseKey, type LicenseEnv } from './license';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...CORS_HEADERS,
    },
  });
}

export default {
  async fetch(request: Request, env: WorkerEnv & LicenseEnv): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    if (url.pathname === '/api/v1/license/verify') {
      if (request.method !== 'POST') {
        return jsonResponse({ error: 'Method Not Allowed' }, 405);
      }
      let body: { licenseKey?: unknown };
      try {
        body = (await request.json()) as { licenseKey?: unknown };
      } catch {
        return jsonResponse({ error: 'Invalid JSON body' }, 400);
      }
      const key = typeof body.licenseKey === 'string' ? body.licenseKey : '';
      const result = await verifyLicenseKey(key, env);
      return jsonResponse(result, 200);
    }

    if (url.pathname !== '/api/v1/extract') {
      return jsonResponse({ error: 'Not Found' }, 404);
    }

    if (request.method !== 'POST') {
      return jsonResponse({ error: 'Method Not Allowed' }, 405);
    }

    let payload: Partial<ExtractPayload>;
    try {
      payload = (await request.json()) as Partial<ExtractPayload>;
    } catch {
      return jsonResponse({ error: 'Invalid JSON body' }, 400);
    }

    if (!payload.content || typeof payload.content !== 'string' || !payload.content.trim()) {
      return jsonResponse({ error: 'Missing or empty "content" field' }, 400);
    }

    try {
      const result = await extractWithFallback(
        {
          content: payload.content,
          schema: payload.schema,
          prompt: payload.prompt,
        },
        env,
      );
      return jsonResponse(result, 200);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Extraction failed';
      return jsonResponse({ error: message }, 502);
    }
  },
};
