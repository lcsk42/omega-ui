import { create } from 'zustand';
import { hasPermission } from '@/lib/permissions';

export interface AuthProfile {
  userId?: number;
  username: string;
  email?: string;
  authorities: string[];
}

export interface AuthSession {
  accessToken: string;
  refreshToken?: string;
  idToken?: string;
  tokenType: string;
  scope?: string;
  expiresAt: number;
  profile: AuthProfile;
}

const SESSION_KEY = 'omega-ui:auth';

function readSession(): AuthSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === 'object' &&
      'accessToken' in parsed &&
      typeof (parsed as AuthSession).accessToken === 'string'
    ) {
      return parsed as AuthSession;
    }
    return null;
  } catch {
    return null;
  }
}

function writeSession(session: AuthSession | null): void {
  try {
    if (session) {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } else {
      sessionStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // Storage may be unavailable (private mode); fall back to in-memory state.
  }
}

interface AuthState {
  session: AuthSession | null;
  setSession: (session: AuthSession) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>(set => ({
  session: readSession(),
  setSession: session => {
    writeSession(session);
    set({ session });
  },
  clearSession: () => {
    writeSession(null);
    set({ session: null });
  },
}));

export function getSession(): AuthSession | null {
  return useAuthStore.getState().session;
}

export function getAccessToken(): string | null {
  return useAuthStore.getState().session?.accessToken ?? null;
}

export function hasAuthority(authority: string): boolean {
  const authorities = useAuthStore.getState().session?.profile.authorities;
  return hasPermission(authorities, authority);
}
