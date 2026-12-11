declare const process:
  | { env?: Record<string, string | undefined> }
  | undefined;

export interface PhoneValidationResult {
  valid: boolean;
  normalized: string;
  error?: string;
}

export interface SendOtpResponse {
  ok: boolean;
  mode?: 'local-simulation' | 'backend';
  demoCode?: string;
  expiresAt?: number;
  backendMissing?: boolean;
  cooldownSeconds?: number;
  error?: string;
}

export interface VerifyOtpResponse {
  ok: boolean;
  verified: boolean;
  mode?: 'local-simulation' | 'backend';
  backendMissing?: boolean;
  expired?: boolean;
  incomplete?: boolean;
  error?: string;
}

interface SimulatedOtpRecord {
  code: string;
  phone: string;
  issuedAt: number;
  expiresAt: number;
  attempts: number;
}

export const OTP_RESEND_COOLDOWN_SECONDS = 60;
export const SIMULATED_OTP_TTL_MS = 2 * 60 * 1000;

const simulatedOtpStore = new Map<string, SimulatedOtpRecord>();

const getApiBaseUrl = (): string => {
  const envUrl =
    typeof process !== 'undefined' && process.env
      ? process.env.EXPO_PUBLIC_API_URL
      : undefined;
  return (envUrl || '').trim().replace(/\/+$/, '');
};

export function isSmsBackendConfigured(): boolean {
  return Boolean(getApiBaseUrl());
}

export function normalizePhoneNumber(raw: string): string {
  const trimmed = raw.trim();
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';
  return hasPlus ? `+${digits}` : digits;
}

export function validatePhoneNumber(raw: string): PhoneValidationResult {
  const normalized = normalizePhoneNumber(raw);
  const digitsOnly = normalized.replace(/\D/g, '');
  if (!digitsOnly) {
    return {
      valid: false,
      normalized: '',
      error: 'Please enter a mobile phone number.',
    };
  }
  if (digitsOnly.length < 10 || digitsOnly.length > 15) {
    return {
      valid: false,
      normalized,
      error: 'Please enter a valid 10 to 15 digit phone number (include country code if outside the US).',
    };
  }
  return {
    valid: true,
    normalized,
  };
}

export function maskPhoneNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 4) return raw;
  const lastFour = digits.slice(-4);
  return `••• ••• ${lastFour}`;
}

function generateSixDigitOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function clearSimulatedPhoneOtp(phone: string): void {
  const normalized = normalizePhoneNumber(phone);
  if (normalized) {
    simulatedOtpStore.delete(normalized);
  }
}

export function expireSimulatedPhoneOtpForTesting(phone: string): {
  ok: boolean;
  expiresAt?: number;
} {
  const check = validatePhoneNumber(phone);
  if (!check.valid) return { ok: false };
  const record = simulatedOtpStore.get(check.normalized);
  if (!record) return { ok: false };
  const past = Date.now() - 1000;
  record.expiresAt = past;
  simulatedOtpStore.set(check.normalized, record);
  return { ok: true, expiresAt: past };
}

export async function requestPhoneOtp(phone: string): Promise<SendOtpResponse> {
  const check = validatePhoneNumber(phone);
  if (!check.valid) {
    return { ok: false, error: check.error };
  }

  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    const code = generateSixDigitOtp();
    const now = Date.now();
    const expiresAt = now + SIMULATED_OTP_TTL_MS;
    simulatedOtpStore.set(check.normalized, {
      code,
      phone: check.normalized,
      issuedAt: now,
      expiresAt,
      attempts: 0,
    });
    return {
      ok: true,
      mode: 'local-simulation',
      demoCode: code,
      expiresAt,
      cooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
    };
  }

  try {
    const response = await fetch(`${baseUrl}/api/auth/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: check.normalized }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return {
        ok: false,
        mode: 'backend',
        cooldownSeconds: typeof data.retryAfter === 'number' ? data.retryAfter : undefined,
        error:
          data.error ||
          (response.status === 429
            ? 'Too many code requests. Please wait before trying again.'
            : 'We could not send a verification code right now. Please try again.'),
      };
    }
    return {
      ok: true,
      mode: 'backend',
      cooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
    };
  } catch {
    return {
      ok: false,
      mode: 'backend',
      error: 'Could not reach the verification server. Please check your internet connection.',
    };
  }
}

export async function verifyPhoneOtp(
  phone: string,
  code: string
): Promise<VerifyOtpResponse> {
  const check = validatePhoneNumber(phone);
  if (!check.valid) {
    return { ok: false, verified: false, error: check.error };
  }

  const cleanCode = code.replace(/\D/g, '').trim();
  if (!cleanCode) {
    return {
      ok: false,
      verified: false,
      incomplete: true,
      error: 'Please enter the 6-digit verification code before tapping Verify.',
    };
  }
  if (!/^\d{6}$/.test(cleanCode)) {
    return {
      ok: false,
      verified: false,
      incomplete: true,
      error: `That code is incomplete (${cleanCode.length} of 6 digits). Please enter all 6 digits.`,
    };
  }

  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    const record = simulatedOtpStore.get(check.normalized);
    if (!record) {
      return {
        ok: false,
        verified: false,
        mode: 'local-simulation',
        error: 'No active code was generated for this number. Tap "Send Code" first.',
      };
    }

    if (Date.now() >= record.expiresAt) {
      return {
        ok: false,
        verified: false,
        expired: true,
        mode: 'local-simulation',
        error:
          'This simulated verification code has expired. Tap "Resend" once the countdown finishes to generate a new 6-digit code.',
      };
    }

    if (cleanCode !== record.code) {
      record.attempts += 1;
      simulatedOtpStore.set(check.normalized, record);
      return {
        ok: false,
        verified: false,
        mode: 'local-simulation',
        error:
          'That 6-digit code does not match the simulated code shown above. Please check the digits and try again.',
      };
    }

    simulatedOtpStore.delete(check.normalized);
    return {
      ok: true,
      verified: true,
      mode: 'local-simulation',
    };
  }

  try {
    const response = await fetch(`${baseUrl}/api/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: check.normalized, code: cleanCode }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.verified) {
      return {
        ok: false,
        verified: false,
        mode: 'backend',
        expired: Boolean(data.expired),
        error:
          data.error ||
          (data.expired
            ? 'This verification code has expired. Please request a new code.'
            : 'That verification code is incorrect. Please check the message and try again.'),
      };
    }
    return { ok: true, verified: true, mode: 'backend' };
  } catch {
    return {
      ok: false,
      verified: false,
      mode: 'backend',
      error: 'Could not reach the verification server. Please check your connection and try again.',
    };
  }
}
