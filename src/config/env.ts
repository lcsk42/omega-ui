const env = import.meta.env;

const rawBaseUrl = env.BASE_URL || '/';
const basePath = rawBaseUrl === '/' ? '' : rawBaseUrl.replace(/\/+$/, '');

export function withBasePath(path = '/'): string {
  if (!basePath) return path;
  if (path === '/') return `${basePath}/`;
  return `${basePath}${path.startsWith('/') ? path : `/${path}`}`;
}

export const appConfig = {
  basePath,
  apiBaseUrl: env.VITE_API_BASE_URL || '/api',
  oauth: {
    clientId: env.VITE_OAUTH_CLIENT_ID || 'omega-web',
    redirectUri:
      env.VITE_OAUTH_REDIRECT_URI ||
      `${window.location.origin}${withBasePath('/callback')}`,
    scope: env.VITE_OAUTH_SCOPE || 'openid profile email read write',
    authorizeUrl: env.VITE_OAUTH_AUTHORIZE_URL || '/oauth2/authorize',
    tokenUrl: env.VITE_OAUTH_TOKEN_URL || '/oauth2/token',
    logoutUrl: env.VITE_OAUTH_LOGOUT_URL || '/connect/logout',
  },
} as const;
