import axios from 'axios';
import { appConfig, withBasePath } from '@/config/env';
import { decodeJwt } from '@/lib/jwt';
import type { AuthProfile, AuthSession } from '@/stores/auth-store';
import type { TokenResponse } from '@/types/api';

interface OAuthError {
  error?: string;
  error_description?: string;
}

function tokenRequestError(data: unknown, status?: number): Error {
  if (data && typeof data === 'object') {
    const oauth = data as OAuthError;
    if (oauth.error_description) return new Error(oauth.error_description);
    if (oauth.error) return new Error(oauth.error);
  }
  return new Error(
    status === 400 ? '授权请求无效，请重新登录' : '认证服务暂不可用，请稍后重试',
  );
}

async function postToken(body: URLSearchParams): Promise<TokenResponse> {
  try {
    const { data } = await axios.post<TokenResponse>(
      appConfig.oauth.tokenUrl,
      body,
      {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      },
    );
    return data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw tokenRequestError(error.response?.data, error.response?.status);
    }
    throw error;
  }
}

function extractAuthorities(
  tokenAuthorities: string[] | string | undefined,
  idAuthorities: string[] | string | undefined,
): string[] {
  const source = tokenAuthorities ?? idAuthorities;
  if (Array.isArray(source)) return source.filter(Boolean);
  if (typeof source === 'string' && source.trim()) {
    return source.split(' ').filter(Boolean);
  }
  return [];
}

export function buildSession(
  tokens: TokenResponse,
  previous?: AuthProfile,
): AuthSession {
  const accessClaims = decodeJwt(tokens.access_token);
  const idClaims = decodeJwt(tokens.id_token);

  const username =
    idClaims?.preferred_username ||
    idClaims?.name ||
    accessClaims?.username ||
    idClaims?.sub ||
    accessClaims?.sub ||
    previous?.username ||
    '用户';

  const authorities = extractAuthorities(
    accessClaims?.authorities,
    idClaims?.authorities,
  );

  const profile: AuthProfile = {
    userId:
      typeof accessClaims?.uid === 'number'
        ? accessClaims.uid
        : previous?.userId,
    username,
    email:
      typeof idClaims?.email === 'string'
        ? idClaims.email
        : typeof accessClaims?.email === 'string'
          ? accessClaims.email
          : previous?.email,
    authorities: authorities.length > 0 ? authorities : (previous?.authorities ?? []),
  };

  return {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token ?? undefined,
    idToken: tokens.id_token ?? undefined,
    tokenType: tokens.token_type,
    scope: tokens.scope,
    expiresAt: Date.now() + (tokens.expires_in ?? 0) * 1000,
    profile,
  };
}

export async function exchangeAuthorizationCode(
  code: string,
  codeVerifier: string,
): Promise<AuthSession> {
  const tokens = await postToken(
    new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: appConfig.oauth.redirectUri,
      client_id: appConfig.oauth.clientId,
      code_verifier: codeVerifier,
    }),
  );
  return buildSession(tokens);
}

export async function refreshAccessToken(
  refreshToken: string,
  previous?: AuthProfile,
): Promise<AuthSession> {
  const tokens = await postToken(
    new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: appConfig.oauth.clientId,
    }),
  );
  return buildSession(
    {
      ...tokens,
      refresh_token: tokens.refresh_token ?? refreshToken,
    },
    previous,
  );
}

export function buildLogoutUrl(idToken?: string): string | null {
  if (!idToken) return null;
  const params = new URLSearchParams({
    id_token_hint: idToken,
    post_logout_redirect_uri: `${window.location.origin}${withBasePath('/')}`,
  });
  const separator = appConfig.oauth.logoutUrl.includes('?') ? '&' : '?';
  return `${appConfig.oauth.logoutUrl}${separator}${params.toString()}`;
}
