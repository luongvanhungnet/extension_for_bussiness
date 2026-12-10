import type { StorageLike } from './cache';

export interface QuotaState {
  date: string;
  count: number;
}

export interface QuotaCheckResult {
  allowed: boolean;
  remaining: number;
}

const QUOTA_STORAGE_KEY = 'daily_extract_quota';
const DEFAULT_FREE_DAILY_LIMIT = 10;

function getUtcDateKey(now: Date): string {
  return now.toISOString().slice(0, 10);
}

/**
 * Checks and consumes daily extraction quota for free users; licensed users bypass limits.
 */
export async function checkAndConsumeQuota(
  storage: StorageLike,
  isLicensed: boolean,
  dailyLimit = DEFAULT_FREE_DAILY_LIMIT,
  now = new Date(),
): Promise<QuotaCheckResult> {
  if (isLicensed) {
    return { allowed: true, remaining: Number.POSITIVE_INFINITY };
  }

  const today = getUtcDateKey(now);
  const stored = await storage.get(QUOTA_STORAGE_KEY);
  const current = stored[QUOTA_STORAGE_KEY] as QuotaState | undefined;

  const count = current && current.date === today ? current.count : 0;
  if (count >= dailyLimit) {
    return { allowed: false, remaining: 0 };
  }

  const nextCount = count + 1;
  await storage.set({
    [QUOTA_STORAGE_KEY]: {
      date: today,
      count: nextCount,
    } satisfies QuotaState,
  });

  return {
    allowed: true,
    remaining: Math.max(0, dailyLimit - nextCount),
  };
}
