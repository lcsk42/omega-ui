export interface JwtClaims {
  sub?: string;
  iss?: string;
  exp?: number;
  iat?: number;
  uid?: number;
  username?: string;
  orgId?: number;
  email?: string;
  preferred_username?: string;
  name?: string;
  authorities?: string[] | string;
  scope?: string;
  [key: string]: unknown;
}

function base64UrlDecode(input: string): string {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(
    normalized.length + ((4 - (normalized.length % 4)) % 4),
    '=',
  );
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/** Decode (without verifying) the payload of a JWT access or ID token. */
export function decodeJwt(token: string | undefined): JwtClaims | null {
  if (!token) return null;
  const segments = token.split('.');
  if (segments.length < 2) return null;
  try {
    const parsed: unknown = JSON.parse(base64UrlDecode(segments[1]));
    if (parsed && typeof parsed === 'object') {
      return parsed as JwtClaims;
    }
    return null;
  } catch {
    return null;
  }
}
