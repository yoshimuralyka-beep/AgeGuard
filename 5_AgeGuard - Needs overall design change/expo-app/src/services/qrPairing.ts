import {
  ActivePairingToken,
  ChildId,
  PairingTokenPayload,
  PairingValidationResult,
} from '../types';

export const PAIRING_TOKEN_TTL_MS = 10 * 60 * 1000; // 10 minutes
export const PAIRING_URI_PREFIX = 'ageguard://pair';

const BASE64_CHARS =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function utf8ToBytes(str: string): number[] {
  const encoded = encodeURIComponent(str);
  const bytes: number[] = [];
  for (let i = 0; i < encoded.length; i += 1) {
    if (encoded[i] === '%') {
      const hex = encoded.slice(i + 1, i + 3);
      bytes.push(parseInt(hex, 16));
      i += 2;
    } else {
      bytes.push(encoded.charCodeAt(i));
    }
  }
  return bytes;
}

function bytesToUtf8(bytes: number[]): string {
  let pct = '';
  for (let i = 0; i < bytes.length; i += 1) {
    const b = bytes[i];
    pct += '%' + (b < 16 ? '0' : '') + b.toString(16);
  }
  return decodeURIComponent(pct);
}

function base64UrlEncode(input: string): string {
  const bytes = utf8ToBytes(input);
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const has1 = i + 1 < bytes.length;
    const has2 = i + 2 < bytes.length;
    const b1 = has1 ? bytes[i + 1] : 0;
    const b2 = has2 ? bytes[i + 2] : 0;

    const c0 = b0 >> 2;
    const c1 = ((b0 & 0x03) << 4) | (b1 >> 4);
    const c2 = ((b1 & 0x0f) << 2) | (b2 >> 6);
    const c3 = b2 & 0x3f;

    out += BASE64_CHARS[c0] + BASE64_CHARS[c1];
    out += has1 ? BASE64_CHARS[c2] : '';
    out += has2 ? BASE64_CHARS[c3] : '';
  }
  return out.replace(/\+/g, '-').replace(/\//g, '_');
}

function base64UrlDecode(b64url: string): string | null {
  try {
    const clean = b64url.trim().replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '');
    if (!clean || !/^[A-Za-z0-9+/]+$/.test(clean)) return null;
    const bytes: number[] = [];
    for (let i = 0; i < clean.length; i += 4) {
      const c0 = BASE64_CHARS.indexOf(clean[i]);
      const c1 = BASE64_CHARS.indexOf(clean[i + 1] || '');
      const c2 = i + 2 < clean.length ? BASE64_CHARS.indexOf(clean[i + 2]) : -1;
      const c3 = i + 3 < clean.length ? BASE64_CHARS.indexOf(clean[i + 3]) : -1;
      if (c0 < 0 || c1 < 0) return null;

      bytes.push((c0 << 2) | (c1 >> 4));
      if (c2 >= 0) {
        bytes.push(((c1 & 0x0f) << 4) | (c2 >> 2));
      }
      if (c3 >= 0) {
        bytes.push(((c2 & 0x03) << 6) | c3);
      }
    }
    return bytesToUtf8(bytes);
  } catch {
    return null;
  }
}

export function getRecommendedTierForAge(age: number): string {
  if (age <= 9) return 'Junior Guard (6–9 yrs)';
  if (age <= 11) return 'Pre-Teen Guard (10–11 yrs)';
  if (age <= 14) return 'Teen Guard (12–14 yrs)';
  return 'Youth Guard (15–17 yrs)';
}

function generateShortCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'AG-';
  for (let i = 0; i < 4; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function encodePairingPayloadToQr(payload: PairingTokenPayload): string {
  const encoded = base64UrlEncode(JSON.stringify(payload));
  return `${PAIRING_URI_PREFIX}?v=1&token=${encoded}`;
}

export function createSimulatedPairingToken(input: {
  childId: ChildId;
  childName: string;
  childAge: number;
  childTier: string;
  parentName: string;
  ttlMs?: number;
  nowMs?: number;
}): ActivePairingToken {
  const now = input.nowMs ?? Date.now();
  const ttl = input.ttlMs ?? PAIRING_TOKEN_TTL_MS;
  const randomSuffix = Math.random().toString(36).slice(2, 8);
  const payload: PairingTokenPayload = {
    app: 'ageguard',
    v: 1,
    tokenId: `ag_tok_${now.toString(36)}_${randomSuffix}`,
    shortCode: generateShortCode(),
    childId: input.childId,
    childName: input.childName,
    childAge: input.childAge,
    childTier: input.childTier,
    parentName: input.parentName,
    issuedAt: now,
    expiresAt: now + ttl,
    mode: 'local-simulation',
  };

  return {
    payload,
    qrValue: encodePairingPayloadToQr(payload),
  };
}

export function createSampleTestQrPayload(type: 'expired' | 'invalid'): string {
  if (type === 'invalid') {
    return 'https://example.com/not-an-ageguard-pairing-code';
  }
  const expiredIssued = Date.now() - 20 * 60 * 1000;
  const expiredPayload: PairingTokenPayload = {
    app: 'ageguard',
    v: 1,
    tokenId: `ag_tok_expired_${expiredIssued.toString(36)}`,
    shortCode: 'AG-EXP1',
    childId: 'Leo',
    childName: 'Leo Jenkins',
    childAge: 12,
    childTier: 'Teen Guard (12–14 yrs)',
    parentName: 'Sarah Jenkins',
    issuedAt: expiredIssued,
    expiresAt: expiredIssued + 10 * 60 * 1000,
    mode: 'local-simulation',
  };
  return encodePairingPayloadToQr(expiredPayload);
}

function isValidPairingPayloadShape(rawObj: unknown): rawObj is PairingTokenPayload {
  if (!rawObj || typeof rawObj !== 'object') return false;
  const p = rawObj as Record<string, unknown>;
  return (
    p.app === 'ageguard' &&
    p.v === 1 &&
    typeof p.tokenId === 'string' &&
    p.tokenId.trim().length > 0 &&
    typeof p.shortCode === 'string' &&
    p.shortCode.trim().length > 0 &&
    typeof p.childId === 'string' &&
    p.childId.trim().length > 0 &&
    typeof p.childName === 'string' &&
    p.childName.trim().length > 0 &&
    typeof p.childAge === 'number' &&
    typeof p.childTier === 'string' &&
    typeof p.parentName === 'string' &&
    typeof p.issuedAt === 'number' &&
    typeof p.expiresAt === 'number' &&
    p.mode === 'local-simulation'
  );
}

export function parsePairingInput(raw: string): PairingTokenPayload | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Support AgeGuard pairing URI
  if (trimmed.startsWith(PAIRING_URI_PREFIX)) {
    const queryStart = trimmed.indexOf('?');
    if (queryStart === -1) return null;
    const query = trimmed.slice(queryStart + 1);
    const params = query.split('&');
    let tokenParam = '';
    for (const part of params) {
      const [k, v] = part.split('=');
      if (k === 'token' && v) {
        tokenParam = decodeURIComponent(v);
        break;
      }
    }
    if (!tokenParam) return null;
    const jsonStr = base64UrlDecode(tokenParam);
    if (!jsonStr) return null;
    try {
      const parsed = JSON.parse(jsonStr);
      return isValidPairingPayloadShape(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  // Also support raw JSON payload if pasted directly
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      return isValidPairingPayloadShape(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  return null;
}

export function validateScannedPairingPayload(
  rawInput: string,
  options?: {
    usedTokenIds?: string[];
    activeTokens?: Record<ChildId, ActivePairingToken>;
    nowMs?: number;
  }
): PairingValidationResult {
  const nowMs = options?.nowMs ?? Date.now();
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      ok: false,
      status: 'invalid',
      title: 'No Code Detected',
      message:
        'Please scan an AgeGuard QR code or paste a pairing link from your parent’s phone.',
    };
  }

  let payload = parsePairingInput(trimmed);

  // Support short code matching against locally generated simulated tokens
  if (!payload && /^AG-[A-Z0-9]{4}$/i.test(trimmed) && options?.activeTokens) {
    const upper = trimmed.toUpperCase();
    const matched = Object.values(options.activeTokens).find(
      (entry) => entry.payload.shortCode.toUpperCase() === upper
    );
    if (matched) {
      payload = matched.payload;
    } else {
      return {
        ok: false,
        status: 'invalid',
        title: 'Pairing Code Not Found Locally',
        message:
          'No active simulated pairing code matching that short code was found on this device. Scan the parent’s QR code or paste the full pairing link.',
      };
    }
  }

  if (!payload) {
    return {
      ok: false,
      status: 'invalid',
      title: 'Invalid QR Code',
      message:
        'This QR code is not a valid AgeGuard pairing code. Ask your parent to open Child Settings and tap "Pair Device (QR Code)".',
    };
  }

  if (options?.usedTokenIds?.includes(payload.tokenId)) {
    return {
      ok: false,
      status: 'already-used',
      payload,
      title: 'QR Code Already Used',
      message:
        'This temporary pairing code has already been used. Ask your parent to generate a fresh QR code.',
    };
  }

  if (payload.issuedAt > payload.expiresAt || payload.expiresAt <= nowMs) {
    return {
      ok: false,
      status: 'expired',
      payload,
      title: 'QR Code Expired',
      message:
        'This temporary pairing code expired after 10 minutes. Ask your parent to tap "Generate New QR Code" and scan again.',
    };
  }

  return {
    ok: true,
    status: 'valid',
    payload,
    title: 'Device Paired (Local Simulation)',
    message: `Connected this device to ${payload.childName}’s profile (${payload.childTier}) in local simulation mode.`,
  };
}

export function formatCountdownMs(remainingMs: number): string {
  const clamped = Math.max(0, Math.floor(remainingMs / 1000));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
