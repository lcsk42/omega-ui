import { Suspense, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Building2,
  Circle,
  FileText,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  MessageSquareText,
  Settings,
  ShieldCheck,
  User,
  Users,
  X,
} from 'lucide-react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { userApi } from '@/api/admin/user';
import { buildLogoutUrl } from '@/api/auth';
import { ErrorBoundary } from '@/components/error-boundary';
import { ThemeToggle } from '@/components/theme-toggle';
import { usePermission } from '@/hooks/use-permission';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import { initials } from '@/lib/format';
import { queryClient } from '@/lib/query-client';
import { PERMISSIONS } from '@/lib/permissions';
import { queryKeys } from '@/lib/query-keys';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth-store';
import type { SystemMenuVO } from '@/types/api';

const ROUTE_TITLES: Record<string, string> = {
  '/dashboard': '工作台',
  '/profile': '个人中心',
  '/system/user': '用户管理',
  '/system/role': '角色管理',
  '/system/permission': '权限管理',
  '/system/menu': '菜单管理',
  '/system/org': '组织管理',
  '/cs/config': '客服配置',
  '/cs/record': '留言记录',
  '/file': '文件管理',
};

const MENU_ICONS: Record<string, typeof Circle> = {
  '/system/user': Users,
  '/system/role': ShieldCheck,
  '/system/permission': KeyRound,
  '/system/menu': MenuIcon,
  '/system/org': Building2,
};

function iconForPath(path?: string) {
  return (path && MENU_ICONS[path]) || Circle;
}

function NavItem({
  to,
  icon: Icon,
  label,
  onNavigate,
}: {
  to: string;
  icon: typeof Circle;
  label: string;
  onNavigate?: () => void;
}) {
  return (
    <NavLink
      to={to}
      onClick={onNavigate}
      end
      className={({ isActive }) =>
        cn(
          'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
          isActive
            ? 'bg-sidebar-accent text-sidebar-accent-foreground'
            : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
        )
      }
    >
      <Icon className="size-4 shrink-0" />
      <span className="truncate">{label}</span>
    </NavLink>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { can } = usePermission();
  const menuTreeQuery = useQuery({
    queryKey: queryKeys.myMenuTree,
    queryFn: userApi.myMenuTree,
  });
  const canViewCsConfig = can(PERMISSIONS.cs.configUpdate);
  const canViewCsRecords = can(PERMISSIONS.cs.recordList);
  const canViewFiles = can([
    PERMISSIONS.file.list,
    PERMISSIONS.file.upload,
    PERMISSIONS.file.download,
    PERMISSIONS.file.update,
    PERMISSIONS.file.delete,
  ]);
  const showBusinessNav = canViewCsConfig || canViewCsRecords || canViewFiles;

  const menus = (menuTreeQuery.data ?? []).filter(
    menu => menu.visible !== false,
  );

  const renderMenuNode = (menu: SystemMenuVO) => {
    if (menu.children && menu.children.length > 0) {
      const children = menu.children.filter(child => child.visible !== false);
      if (children.length === 0) return null;
      return (
        <div key={menu.id ?? menu.menuName} className="space-y-1">
          <p className="px-3 pt-3 pb-1 text-xs font-medium tracking-wide text-muted-foreground">
            {menu.menuName}
          </p>
          {children.map(child =>
            child.path ? (
              <NavItem
                key={child.id ?? child.path}
                to={child.path}
                icon={iconForPath(child.path)}
                label={child.menuName ?? child.path}
                onNavigate={onNavigate}
              />
            ) : null,
          )}
        </div>
      );
    }
    if (!menu.path) return null;
    return (
      <NavItem
        key={menu.id ?? menu.path}
        to={menu.path}
        icon={iconForPath(menu.path)}
        label={menu.menuName ?? menu.path}
        onNavigate={onNavigate}
      />
    );
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center gap-2 px-4">
        <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
          Ω
        </div>
        <div className="leading-tight">
          <p className="text-sm font-semibold">Omega UI</p>
          <p className="text-[11px] text-muted-foreground">管理控制台</p>
        </div>
      </div>
      <Separator />
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        <NavItem
          to="/dashboard"
          icon={LayoutDashboard}
          label="工作台"
          onNavigate={onNavigate}
        />
        {menus.map(renderMenuNode)}

        {showBusinessNav && (
          <div className="space-y-1">
            <p className="px-3 pt-3 pb-1 text-xs font-medium tracking-wide text-muted-foreground">
              客服与文件
            </p>
            {canViewCsConfig && (
              <NavItem
                to="/cs/config"
                icon={Settings}
                label="客服配置"
                onNavigate={onNavigate}
              />
            )}
            {canViewCsRecords && (
              <NavItem
                to="/cs/record"
                icon={MessageSquareText}
                label="留言记录"
                onNavigate={onNavigate}
              />
            )}
            {canViewFiles && (
              <NavItem
                to="/file"
                icon={FileText}
                label="文件管理"
                onNavigate={onNavigate}
              />
            )}
          </div>
        )}
      </nav>
      <Separator />
      <div className="p-3">
        <NavItem
          to="/profile"
          icon={User}
          label="个人中心"
          onNavigate={onNavigate}
        />
      </div>
    </div>
  );
}

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const session = useAuthStore(state => state.session);
  const clearSession = useAuthStore(state => state.clearSession);

  const meQuery = useQuery({
    queryKey: queryKeys.me,
    queryFn: userApi.me,
  });

  const username = meQuery.data?.username ?? session?.profile.username ?? '用户';
  const currentTitle =
    ROUTE_TITLES[location.pathname] ??
    (location.pathname.startsWith('/system') ? '系统管理' : 'Omega UI');

  const handleLogout = () => {
    const logoutUrl = buildLogoutUrl(session?.idToken);
    clearSession();
    queryClient.clear();
    if (logoutUrl) {
      window.location.assign(logoutUrl);
    } else {
      navigate('/login', { replace: true });
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 border-r bg-sidebar lg:block">
        <SidebarContent />
      </aside>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative flex h-full w-64 flex-col bg-sidebar shadow-xl">
            <Button
              variant="ghost"
              size="icon-sm"
              className="absolute top-3 right-3"
              aria-label="关闭菜单"
              onClick={() => setMobileOpen(false)}
            >
              <X />
            </Button>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between border-b bg-background px-4">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon-sm"
              className="lg:hidden"
              aria-label="打开菜单"
              onClick={() => setMobileOpen(true)}
            >
              <MenuIcon />
            </Button>
            <h2 className="text-sm font-medium">{currentTitle}</h2>
          </div>
          <div className="flex items-center gap-1.5">
            <ThemeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger
                render={<Button variant="ghost" size="sm" className="gap-2" />}
              >
                <Avatar size="sm">
                  <AvatarFallback>{initials(username)}</AvatarFallback>
                </Avatar>
                <span className="hidden max-w-32 truncate sm:inline">
                  {username}
                </span>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-sm font-medium">{username}</span>
                      <span className="text-xs text-muted-foreground">
                        {session?.profile.email || '已登录'}
                      </span>
                    </div>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('/profile')}>
                  <User />
                  个人中心
                </DropdownMenuItem>
                <DropdownMenuItem variant="destructive" onClick={handleLogout}>
                  <LogOut />
                  退出登录
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <div className="mx-auto w-full max-w-7xl">
            <ErrorBoundary key={location.pathname} variant="section">
              <Suspense
                fallback={
                  <div className="flex items-center justify-center py-24 text-sm text-muted-foreground">
                    加载中…
                  </div>
                }
              >
                <Outlet />
              </Suspense>
            </ErrorBoundary>
          </div>
        </main>
      </div>
    </div>
  );
}
