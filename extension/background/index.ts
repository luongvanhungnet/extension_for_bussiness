import { getCachedExtraction, setCachedExtraction, type StorageLike } from './cache';
import { DEFAULT_FREE_DAILY_LIMIT, checkAndConsumeQuota, getRemainingQuota } from './quota';
import { activateLicense, createLicenseVerifier, isLicensed, type LicenseVerifier } from './license';
import { WORKER_BASE_URL, WORKER_TIMEOUT_MS } from './config';
import {
  PRESET_SCHEMAS,
  isActivateLicenseMessage,
  isExtractMessage,
  isGetStatusMessage,
  type ActivateLicenseResponse,
  type StatusResponse,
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

export class QuotaExceededError extends Error {
  constructor() {
    super('Daily free quota exceeded. Please activate a license key.');
    this.name = 'QuotaExceededError';
  }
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
    throw new QuotaExceededError();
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
  verifier?: LicenseVerifier;
  isLicensed?: () => Promise<boolean>;
  dailyLimit?: number;
}

export type BackgroundResponse = ExtractResponse | ActivateLicenseResponse | StatusResponse;

export function isBackgroundMessage(message: unknown): boolean {
  return isExtractMessage(message) || isActivateLicenseMessage(message) || isGetStatusMessage(message);
}

/** Builds the runtime message handler for EXTRACT, ACTIVATE_LICENSE, and GET_STATUS. */
export function createMessageHandler(deps: MessageHandlerDeps) {
  const checkLicensed = deps.isLicensed ?? (() => isLicensed(deps.storage));
  const verifier = deps.verifier ?? createLicenseVerifier();
  const dailyLimit = deps.dailyLimit ?? DEFAULT_FREE_DAILY_LIMIT;

  async function handleExtract(message: unknown): Promise<ExtractResponse> {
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
        isLicensed: await checkLicensed(),
        fetcher: (content) => deps.fetcher(content, schema),
        dailyLimit,
      });
      return { ok: true, cached, result: normalizeRows(data) };
    } catch (error) {
      if (error instanceof QuotaExceededError) {
        return { ok: false, error: error.message, errorCode: 'quotaExceeded' };
      }
      return { ok: false, error: error instanceof Error ? error.message : 'Extraction failed' };
    }
  }

  function handler(message: ActivateLicenseMessageLike): Promise<ActivateLicenseResponse>;
  function handler(message: GetStatusMessageLike): Promise<StatusResponse>;
  function handler(message: unknown): Promise<ExtractResponse>;
  async function handler(message: unknown): Promise<BackgroundResponse> {
    if (isActivateLicenseMessage(message)) {
      return activateLicense(deps.storage, verifier, message.licenseKey);
    }
    if (isGetStatusMessage(message)) {
      const licensed = await checkLicensed();
      const remaining = await getRemainingQuota(deps.storage, licensed, dailyLimit);
      return { ok: true, licensed, remaining: licensed ? null : remaining, dailyLimit };
    }
    return handleExtract(message);
  }
  return handler;
}

type ActivateLicenseMessageLike = { type: 'ACTIVATE_LICENSE'; licenseKey: string };
type GetStatusMessageLike = { type: 'GET_STATUS' };

function registerRuntimeListener(): void {
  if (typeof chrome === 'undefined' || !chrome.runtime?.onMessage) return;
  const storage = chrome.storage.local;
  const handler = createMessageHandler({
    storage,
    fetcher: createWorkerFetcher(),
    verifier: createLicenseVerifier(),
  });
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!isBackgroundMessage(message)) return false;
    void (handler(message) as Promise<BackgroundResponse>).then(sendResponse);
    return true;
  });
}

registerRuntimeListener();
