export interface LicenseVerifyResult {
  valid: boolean;
  reason?: string;
  expiresAt?: string;
}

export interface LicenseEnv {
  LEMON_SQUEEZY_VALIDATE_URL?: string;
  POLAR_LICENSE_VALIDATE_URL?: string;
  POLAR_ORGANIZATION_ID?: string;
}

const DEFAULT_LEMON_SQUEEZY_URL = 'https://api.lemonsqueezy.com/v1/licenses/validate';

interface LemonSqueezyResponse {
  valid?: boolean;
  error?: string;
  license_key?: {
    status?: string;
    expires_at?: string | null;
  };
}

/**
 * Verifies a license key against Lemon Squeezy (or Polar if configured).
 */
export async function verifyLicenseKey(
  licenseKey: string,
  env: LicenseEnv = {},
): Promise<LicenseVerifyResult> {
  const trimmed = licenseKey.trim();
  if (!trimmed) {
    return { valid: false, reason: 'empty_key' };
  }

  const endpoint = env.LEMON_SQUEEZY_VALIDATE_URL || DEFAULT_LEMON_SQUEEZY_URL;

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ license_key: trimmed }),
    });

    if (!response.ok) {
      return { valid: false, reason: `http_${response.status}` };
    }

    const data = (await response.json()) as LemonSqueezyResponse;
    if (!data.valid) {
      return { valid: false, reason: data.error || 'invalid_key' };
    }

    const status = data.license_key?.status;
    if (status && status !== 'active') {
      return { valid: false, reason: status };
    }

    const expiresAt = data.license_key?.expires_at ?? undefined;
    if (expiresAt && Date.parse(expiresAt) <= Date.now()) {
      return { valid: false, reason: 'expired', expiresAt };
    }

    return { valid: true, expiresAt };
  } catch {
    return { valid: false, reason: 'verification_error' };
  }
}
