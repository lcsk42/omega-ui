import { lazy } from 'react';
import { createBrowserRouter, Navigate } from 'react-router';
import { appConfig } from '@/config/env';
import { AppLayout } from '@/layouts/app-layout';
import { RequireAuth } from '@/routes/guards';
import { LoginPage } from '@/pages/auth/login';
import { RegisterPage } from '@/pages/auth/register';
import { OAuthCallbackPage } from '@/pages/auth/callback';
import { NotFoundPage } from '@/pages/not-found';

const DashboardPage = lazy(() =>
  import('@/pages/dashboard').then(module => ({ default: module.DashboardPage })),
);
const ProfilePage = lazy(() =>
  import('@/pages/profile').then(module => ({ default: module.ProfilePage })),
);
const UsersPage = lazy(() =>
  import('@/pages/system/user').then(module => ({ default: module.UsersPage })),
);
const RolesPage = lazy(() =>
  import('@/pages/system/role').then(module => ({ default: module.RolesPage })),
);
const PermissionsPage = lazy(() =>
  import('@/pages/system/permission').then(module => ({
    default: module.PermissionsPage,
  })),
);
const MenusPage = lazy(() =>
  import('@/pages/system/menu').then(module => ({ default: module.MenusPage })),
);
const OrgsPage = lazy(() =>
  import('@/pages/system/org').then(module => ({ default: module.OrgsPage })),
);
const CsConfigPage = lazy(() =>
  import('@/pages/cs/config').then(module => ({ default: module.CsConfigPage })),
);
const CsRecordsPage = lazy(() =>
  import('@/pages/cs/record').then(module => ({ default: module.CsRecordsPage })),
);
const FilePage = lazy(() =>
  import('@/pages/file').then(module => ({ default: module.FilePage })),
);

export const router = createBrowserRouter(
  [
    { path: '/login', Component: LoginPage },
    { path: '/register', Component: RegisterPage },
    { path: '/callback', Component: OAuthCallbackPage },
    {
      path: '/',
      element: (
        <RequireAuth>
          <AppLayout />
        </RequireAuth>
      ),
      children: [
        { index: true, element: <Navigate to="/dashboard" replace /> },
        { path: 'dashboard', element: <DashboardPage /> },
        { path: 'profile', element: <ProfilePage /> },
        { path: 'system/user', element: <UsersPage /> },
        { path: 'system/role', element: <RolesPage /> },
        { path: 'system/permission', element: <PermissionsPage /> },
        { path: 'system/menu', element: <MenusPage /> },
        { path: 'system/org', element: <OrgsPage /> },
        { path: 'cs/config', element: <CsConfigPage /> },
        { path: 'cs/record', element: <CsRecordsPage /> },
        { path: 'file', element: <FilePage /> },
        { path: '*', Component: NotFoundPage },
      ],
    },
  ],
  { basename: appConfig.basePath || '/' },
);
