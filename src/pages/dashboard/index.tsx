import { useQuery } from '@tanstack/react-query';
import { KeyRound, Layers, ShieldCheck, UserRound } from 'lucide-react';
import { Link } from 'react-router';
import { userApi } from '@/api/admin/user';
import { PageHeader } from '@/components/page-header';
import { QueryError } from '@/components/query-state';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  GENDER_OPTIONS,
  formatDateTime,
  optionLabel,
} from '@/lib/format';
import { queryKeys } from '@/lib/query-keys';

export function DashboardPage() {
  const meQuery = useQuery({ queryKey: queryKeys.me, queryFn: userApi.me });
  const rolesQuery = useQuery({
    queryKey: queryKeys.myRoles,
    queryFn: userApi.myRoles,
  });
  const permissionsQuery = useQuery({
    queryKey: queryKeys.myPermissions,
    queryFn: userApi.myPermissions,
  });
  const menusQuery = useQuery({
    queryKey: queryKeys.myMenus,
    queryFn: userApi.myMenus,
  });

  if (meQuery.isError) {
    return (
      <QueryError
        message={meQuery.error.message}
        onRetry={() => void meQuery.refetch()}
      />
    );
  }

  const me = meQuery.data;
  const roles = rolesQuery.data ?? [];
  const permissions = permissionsQuery.data ?? [];
  const menus = menusQuery.data ?? [];

  const stats = [
    {
      label: '我的角色',
      value: roles.length,
      icon: ShieldCheck,
      loading: rolesQuery.isLoading,
    },
    {
      label: '我的权限',
      value: permissions.length,
      icon: KeyRound,
      loading: permissionsQuery.isLoading,
    },
    {
      label: '可见菜单',
      value: menus.length,
      icon: Layers,
      loading: menusQuery.isLoading,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`欢迎回来，${me?.username ?? '用户'}`}
        description="查看你的账号信息与权限概览"
      />

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map(stat => (
          <Card key={stat.label}>
            <CardContent className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">{stat.label}</p>
                {stat.loading ? (
                  <Skeleton className="h-7 w-12" />
                ) : (
                  <p className="font-heading text-2xl font-semibold">
                    {stat.value}
                  </p>
                )}
              </div>
              <stat.icon className="size-8 text-muted-foreground/50" />
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>账号信息</CardTitle>
            <CardDescription>当前登录账号的基本资料</CardDescription>
          </CardHeader>
          <CardContent>
            {meQuery.isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-5 w-full" />
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-5 w-1/2" />
              </div>
            ) : (
              <dl className="grid grid-cols-[96px_1fr] gap-y-3 text-sm">
                <dt className="text-muted-foreground">用户名</dt>
                <dd className="flex items-center gap-2">
                  <UserRound className="size-3.5 text-muted-foreground" />
                  {me?.username ?? '-'}
                  {me?.internal && <Badge variant="secondary">内置</Badge>}
                </dd>
                <dt className="text-muted-foreground">邮箱</dt>
                <dd>{me?.email || '-'}</dd>
                <dt className="text-muted-foreground">手机号</dt>
                <dd>{me?.mobile || '-'}</dd>
                <dt className="text-muted-foreground">性别</dt>
                <dd>{optionLabel(GENDER_OPTIONS, me?.gender)}</dd>
                <dt className="text-muted-foreground">创建时间</dt>
                <dd>{formatDateTime(me?.createTime)}</dd>
              </dl>
            )}
            <div className="mt-4">
              <Link
                to="/profile"
                className="text-sm font-medium underline-offset-4 hover:underline"
              >
                前往个人中心 →
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>角色与权限</CardTitle>
            <CardDescription>由管理员分配的角色与权限标识</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">角色</p>
              <div className="flex flex-wrap gap-1.5">
                {roles.length === 0 ? (
                  <span className="text-sm text-muted-foreground">暂无角色</span>
                ) : (
                  roles.map(role => (
                    <Badge key={role.id} variant="secondary">
                      {role.roleName ?? role.roleCode}
                    </Badge>
                  ))
                )}
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">
                权限标识
              </p>
              <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
                {permissions.length === 0 ? (
                  <span className="text-sm text-muted-foreground">暂无权限</span>
                ) : (
                  permissions.map(permission => (
                    <Badge key={permission.id} variant="outline">
                      {permission.permissionCode}
                    </Badge>
                  ))
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
