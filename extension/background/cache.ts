export interface StorageLike {
  get(keys: string | string[]): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
}

export interface CacheEntry<T = unknown> {
  data: T;
  timestamp: number;
}

const DEFAULT_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * Builds a deterministic cache key from a page URL and schema identifier.
 */
export function buildCacheKey(url: string, schemaKey: string): string {
  return `extract_cache::${url}::${schemaKey}`;
}

/**
 * Retrieves a cached extraction result if present and not expired.
 */
export async function getCachedExtraction<T = unknown>(
  storage: StorageLike,
  url: string,
  schemaKey: string,
  ttlMs = DEFAULT_CACHE_TTL_MS,
  now = Date.now(),
): Promise<T | null> {
  const key = buildCacheKey(url, schemaKey);
  const result = await storage.get(key);
  const entry = result[key] as CacheEntry<T> | undefined;

  if (!entry || typeof entry.timestamp !== 'number') {
    return null;
  }

  if (now - entry.timestamp > ttlMs) {
    return null;
  }

  return entry.data;
}

/**
 * Stores an extraction result in storage with the current timestamp.
 */
export async function setCachedExtraction<T = unknown>(
  storage: StorageLike,
  url: string,
  schemaKey: string,
  data: T,
  now = Date.now(),
): Promise<void> {
  const key = buildCacheKey(url, schemaKey);
  const entry: CacheEntry<T> = {
    data,
    timestamp: now,
  };
  await storage.set({ [key]: entry });
}
