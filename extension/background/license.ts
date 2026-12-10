import type { StorageLike } from './cache';
import { WORKER_BASE_URL, WORKER_TIMEOUT_MS } from './config';
import type { ActivateLicenseResponse } from '../../src/shared/messages';

export const MAX_LICENSE_KEY_LENGTH = 256;

export interface LicenseVerifyResult {
  valid: boolean;
  expiresAt?: string;
}

export type LicenseVerifier = (licenseKey: string) => Promise<LicenseVerifyResult>;

/** Creates a verifier that POSTs the key to the Worker's `/api/v1/license/verify` with a timeout. */
export function createLicenseVerifier(
  baseUrl: string = WORKER_BASE_URL,
  fetchImpl: typeof fetch = fetch,
  timeoutMs: number = WORKER_TIMEOUT_MS,
): LicenseVerifier {
  return async (licenseKey) => {
    const response = await fetchImpl(`${baseUrl}/api/v1/license/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ licenseKey }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) throw new Error(`License verify error ${response.status}`);
    const body = (await response.json()) as { valid?: unknown; expiresAt?: unknown };
    return {
      valid: body.valid === true,
      expiresAt: typeof body.expiresAt === 'string' ? body.expiresAt : undefined,
    };
  };
}

/** Single source of truth for license status: stored flag + optional expiry. */
export async function isLicensed(storage: StorageLike, now = new Date()): Promise<boolean> {
  const stored = await storage.get(['licensed', 'licenseExpiresAt']);
  if (stored.licensed !== true) return false;
  const expiresAt = stored.licenseExpiresAt;
  if (typeof expiresAt === 'string') {
    const ts = Date.parse(expiresAt);
    if (!Number.isNaN(ts) && ts <= now.getTime()) return false;
  }
  return true;
}

/** Validates, verifies, and persists a license key. Network failures leave stored status unchanged. */
export async function activateLicense(
  storage: StorageLike,
  verifier: LicenseVerifier,
  rawKey: string,
): Promise<ActivateLicenseResponse> {
  const key = rawKey.trim();
  if (!key || key.length > MAX_LICENSE_KEY_LENGTH) {
    return { ok: false, errorCode: 'invalidLicense' };
  }

  let result: LicenseVerifyResult;
  try {
    result = await verifier(key);
  } catch {
    return { ok: false, errorCode: 'licenseNetworkError' };
  }

  if (!result.valid) {
    await storage.set({ licensed: false });
    return { ok: false, errorCode: 'invalidLicense' };
  }

  await storage.set({ licensed: true, licenseKey: key, licenseExpiresAt: result.expiresAt ?? null });
  return { ok: true };
}
