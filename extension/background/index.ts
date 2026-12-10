import { getCachedExtraction, setCachedExtraction, type StorageLike } from './cache';
import { checkAndConsumeQuota } from './quota';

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
