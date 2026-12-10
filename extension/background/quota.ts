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
export const DEFAULT_FREE_DAILY_LIMIT = 10;

function getUtcDateKey(now: Date): string {
  return now.toISOString().slice(0, 10);
}

async function getUsedToday(storage: StorageLike, now: Date): Promise<number> {
  const stored = await storage.get(QUOTA_STORAGE_KEY);
  const current = stored[QUOTA_STORAGE_KEY] as QuotaState | undefined;
  return current && current.date === getUtcDateKey(now) ? current.count : 0;
}

/** Returns remaining free extractions today without consuming any (Infinity when licensed). */
export async function getRemainingQuota(
  storage: StorageLike,
  isLicensed: boolean,
  dailyLimit = DEFAULT_FREE_DAILY_LIMIT,
  now = new Date(),
): Promise<number> {
  if (isLicensed) return Number.POSITIVE_INFINITY;
  return Math.max(0, dailyLimit - (await getUsedToday(storage, now)));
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
  const count = await getUsedToday(storage, now);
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
