import { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Spinner } from '@/components/ui/spinner';
import { exchangeAuthorizationCode } from '@/api/auth';
import {
  clearPendingAuthorization,
  readPendingAuthorization,
} from '@/lib/oauth';
import { useAuthStore } from '@/stores/auth-store';

export function OAuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const setSession = useAuthStore(state => state.setSession);
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const error = searchParams.get('error');
    const errorDescription = searchParams.get('error_description');

    const fail = (message: string) => {
      clearPendingAuthorization();
      navigate(`/login?error=${encodeURIComponent(message)}`, {
        replace: true,
      });
    };

    if (error) {
      fail(errorDescription || `登录失败：${error}`);
      return;
    }

    const pending = readPendingAuthorization();
    if (!pending) {
      fail('登录会话已过期，请重新登录');
      return;
    }
    if (!code || !state || state !== pending.state) {
      fail('登录回调参数无效，请重新登录');
      return;
    }

    exchangeAuthorizationCode(code, pending.codeVerifier)
      .then(session => {
        clearPendingAuthorization();
        setSession(session);
        navigate(pending.redirectTo || '/dashboard', { replace: true });
      })
      .catch(e => {
        fail(e instanceof Error ? e.message : '登录失败，请重新登录');
      });
  }, [navigate, searchParams, setSession]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
      <Spinner className="size-6" />
      <p>正在完成登录，请稍候…</p>
    </div>
  );
}
