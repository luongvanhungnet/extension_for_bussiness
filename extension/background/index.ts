import { getCachedExtraction, setCachedExtraction, type StorageLike } from './cache';
import { checkAndConsumeQuota } from './quota';
import { WORKER_BASE_URL, WORKER_TIMEOUT_MS } from './config';
import {
  PRESET_SCHEMAS,
  isExtractMessage,
  normalizeRows,
  type ExtractResponse,
  type ExtractSchema,
} from '../../src/shared/messages';

export interface ExtractRequestOptions<T = unknown> {
  storage: StorageLike;
  url: string;
  schemaKey: string;
  content: string;
  isLicensed: boolean;
  fetcher: (content: string) => Promise<T>;
  ttlMs?: number;
  dailyLimit?: number;
}

export interface ExtractRequestResult<T = unknown> {
  data: T;
  cached: boolean;
}

/**
 * Handles an extraction request: checks cache first, enforces quota on miss, and caches results.
 */
export async function handleExtractRequest<T = unknown>(
  options: ExtractRequestOptions<T>,
): Promise<ExtractRequestResult<T>> {
  const cached = await getCachedExtraction<T>(
    options.storage,
    options.url,
    options.schemaKey,
    options.ttlMs,
  );

  if (cached !== null) {
    return { data: cached, cached: true };
  }

  const quota = await checkAndConsumeQuota(
    options.storage,
    options.isLicensed,
    options.dailyLimit,
  );

  if (!quota.allowed) {
    throw new Error('Daily free quota exceeded. Please activate a license key.');
  }

  const data = await options.fetcher(options.content);
  await setCachedExtraction(options.storage, options.url, options.schemaKey, data);

  return { data, cached: false };
}

export type WorkerFetcher = (content: string, schema?: ExtractSchema) => Promise<unknown>;

/** Creates a fetcher that POSTs cleaned content to the Worker with a timeout. */
export function createWorkerFetcher(
  baseUrl: string = WORKER_BASE_URL,
  fetchImpl: typeof fetch = fetch,
  timeoutMs: number = WORKER_TIMEOUT_MS,
): WorkerFetcher {
  return async (content, schema) => {
    const response = await fetchImpl(`${baseUrl}/api/v1/extract`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content, schema }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    const body = (await response.json().catch(() => ({}))) as { data?: unknown; error?: unknown };
    if (!response.ok) {
      throw new Error(typeof body.error === 'string' ? body.error : `Worker error ${response.status}`);
    }
    return body.data;
  };
}

export interface MessageHandlerDeps {
  storage: StorageLike;
  fetcher: WorkerFetcher;
  isLicensed: () => Promise<boolean>;
  dailyLimit?: number;
}

/** Builds the EXTRACT message handler: validates input, applies cache/quota, normalizes rows. */
export function createMessageHandler(deps: MessageHandlerDeps) {
  return async (message: unknown): Promise<ExtractResponse> => {
    if (!isExtractMessage(message)) {
      return { ok: false, error: 'Invalid extract request' };
    }
    try {
      const schema = PRESET_SCHEMAS[message.preset];
      const { data, cached } = await handleExtractRequest({
        storage: deps.storage,
        url: message.url,
        schemaKey: message.preset,
        content: message.content,
        isLicensed: await deps.isLicensed(),
        fetcher: (content) => deps.fetcher(content, schema),
        dailyLimit: deps.dailyLimit,
      });
      return { ok: true, cached, result: normalizeRows(data) };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : 'Extraction failed' };
    }
  };
}

function registerRuntimeListener(): void {
  if (typeof chrome === 'undefined' || !chrome.runtime?.onMessage) return;
  const storage = chrome.storage.local;
  const handler = createMessageHandler({
    storage,
    fetcher: createWorkerFetcher(),
    isLicensed: async () => (await storage.get('licensed')).licensed === true,
  });
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!isExtractMessage(message)) return false;
    void handler(message).then(sendResponse);
    return true;
  });
}

registerRuntimeListener();
