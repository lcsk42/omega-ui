import { appConfig } from '@/config/env';

const PENDING_AUTH_KEY = 'omega-ui:oauth-pending';
const PENDING_AUTH_TTL_MS = 10 * 60 * 1000;

export interface PendingAuthorization {
  codeVerifier: string;
  state: string;
  redirectTo: string;
  createdAt: number;
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  bytes.forEach(byte => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function randomString(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return base64UrlEncode(bytes);
}

export async function createCodeChallenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(verifier),
  );
  return base64UrlEncode(new Uint8Array(digest));
}

export function savePendingAuthorization(pending: PendingAuthorization): void {
  try {
    sessionStorage.setItem(PENDING_AUTH_KEY, JSON.stringify(pending));
  } catch {
    // ignore storage failures
  }
}

export function readPendingAuthorization(): PendingAuthorization | null {
  try {
    const raw = sessionStorage.getItem(PENDING_AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingAuthorization;
    if (
      !parsed.codeVerifier ||
      !parsed.state ||
      Date.now() - parsed.createdAt > PENDING_AUTH_TTL_MS
    ) {
      clearPendingAuthorization();
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearPendingAuthorization(): void {
  try {
    sessionStorage.removeItem(PENDING_AUTH_KEY);
  } catch {
    // ignore storage failures
  }
}

/**
 * Start the OAuth2 Authorization Code + PKCE flow.
 * Performs a full-page navigation to the authorization server.
 */
export async function beginAuthorization(
  redirectTo = '/dashboard',
): Promise<void> {
  const codeVerifier = randomString(64);
  const state = randomString(32);
  const codeChallenge = await createCodeChallenge(codeVerifier);
  const safeRedirect =
    redirectTo.startsWith('/') && !redirectTo.startsWith('//')
      ? redirectTo
      : '/dashboard';

  savePendingAuthorization({
    codeVerifier,
    state,
    redirectTo: safeRedirect,
    createdAt: Date.now(),
  });

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: appConfig.oauth.clientId,
    redirect_uri: appConfig.oauth.redirectUri,
    scope: appConfig.oauth.scope,
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
  });

  const separator = appConfig.oauth.authorizeUrl.includes('?') ? '&' : '?';
  window.location.assign(
    `${appConfig.oauth.authorizeUrl}${separator}${params.toString()}`,
  );
}
