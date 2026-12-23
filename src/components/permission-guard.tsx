import type { ReactNode } from 'react';
import { usePermission } from '@/hooks/use-permission';

interface PermissionGuardProps {
  /** 需要的权限码；传数组时满足任意一个即可 */
  permission?: string | readonly string[];
  /** 无权限时展示的内容，默认不渲染 */
  fallback?: ReactNode;
  children: ReactNode;
}

/**
 * 按钮/局部区域的权限包裹组件：
 *
 * <PermissionGuard permission={PERMISSIONS.user.create}>
 *   <Button>新增用户</Button>
 * </PermissionGuard>
 */
export function PermissionGuard({
  permission,
  fallback = null,
  children,
}: PermissionGuardProps) {
  const { can } = usePermission();
  return <>{can(permission) ? children : fallback}</>;
}
