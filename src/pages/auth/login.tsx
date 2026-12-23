import { useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import { AlertCircle, LogIn } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { AuthLayout } from '@/layouts/auth-layout';
import { beginAuthorization } from '@/lib/oauth';
import { useAuthStore } from '@/stores/auth-store';

export function LoginPage() {
  const [searchParams] = useSearchParams();
  const session = useAuthStore(state => state.session);
  const [redirecting, setRedirecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nextParam = searchParams.get('next');
  const next =
    nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//')
      ? nextParam
      : '/dashboard';
  const oauthError = searchParams.get('error');
  const registered = searchParams.get('registered') === '1';

  if (session?.accessToken) {
    return <Navigate to={next} replace />;
  }

  const handleLogin = async () => {
    setError(null);
    setRedirecting(true);
    try {
      await beginAuthorization(next);
    } catch (e) {
      setRedirecting(false);
      setError(e instanceof Error ? e.message : '无法启动登录流程');
    }
  };

  return (
    <AuthLayout
      title="Omega 管理控制台"
      description="使用统一身份认证登录系统"
      footer={
        <>
          还没有账号？{' '}
          <Link
            to="/register"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            立即注册
          </Link>
        </>
      }
    >
      <div className="space-y-5">
        {(error || oauthError) && (
          <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{error ?? oauthError}</span>
          </div>
        )}
        {registered && !error && !oauthError && (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-700 dark:text-emerald-400">
            注册成功，请登录以继续。
          </div>
        )}
        <p className="text-sm text-muted-foreground">
          点击下方按钮将跳转至 Omega 授权服务器，完成身份验证后自动返回本应用。
        </p>
        <Button
          className="w-full"
          size="lg"
          disabled={redirecting}
          onClick={handleLogin}
        >
          {redirecting ? <Spinner /> : <LogIn />}
          {redirecting ? '正在跳转…' : '统一认证登录'}
        </Button>
      </div>
    </AuthLayout>
  );
}
