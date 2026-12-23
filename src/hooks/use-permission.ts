import { useMemo } from 'react';
import { hasPermission } from '@/lib/permissions';
import { useAuthStore } from '@/stores/auth-store';

/**
 * 响应式权限判断 hook：当会话中的 authorities 变化（登录/刷新令牌/登出）时自动更新。
 *
 * 注意：前端按钮权限仅用于界面展示控制，真正的访问控制必须由后端接口校验。
 */
export function usePermission() {
  const authorities = useAuthStore(state => state.session?.profile.authorities);

  return useMemo(
    () => ({
      authorities: authorities ?? [],
      can: (required?: string | readonly string[]) =>
        hasPermission(authorities, required),
    }),
    [authorities],
  );
}
