export const SUPER_ADMIN_ROLE = 'ROLE_SUPER_ADMIN';

/**
 * 按钮/操作权限码，与 omega-admin-api 中 system_permission 表的
 * permission_code 保持一致；后端签发的 access_token 会在 authorities 声明中下发。
 */
export const PERMISSIONS = {
  user: {
    list: 'admin:user:list',
    create: 'admin:user:create',
    update: 'admin:user:update',
    delete: 'admin:user:delete',
    resetPassword: 'admin:user:reset-password',
    status: 'admin:user:status',
    assignRole: 'admin:user:assign-role',
  },
  role: {
    list: 'admin:role:list',
    create: 'admin:role:create',
    update: 'admin:role:update',
    delete: 'admin:role:delete',
    assignMenu: 'admin:role:assign-menu',
    assignPermission: 'admin:role:assign-permission',
    assignOrg: 'admin:role:assign-org',
  },
  permission: {
    list: 'admin:permission:list',
    create: 'admin:permission:create',
    update: 'admin:permission:update',
    delete: 'admin:permission:delete',
  },
  menu: {
    list: 'admin:menu:list',
    create: 'admin:menu:create',
    update: 'admin:menu:update',
    delete: 'admin:menu:delete',
  },
  org: {
    list: 'admin:org:list',
    create: 'admin:org:create',
    update: 'admin:org:update',
    delete: 'admin:org:delete',
  },
  file: {
    list: 'admin:file:list',
    upload: 'admin:file:upload',
    download: 'admin:file:download',
    update: 'admin:file:update',
    delete: 'admin:file:delete',
  },
  cs: {
    configUpdate: 'admin:cs:config:update',
    recordList: 'admin:cs:record:list',
  },
} as const;

/**
 * 判断当前用户是否具备所需权限。
 * - required 为空时无需权限，直接放行；
 * - 数组表示满足任意一个权限即可；
 * - SUPER_ADMIN_ROLE 默认拥有全部权限。
 */
export function hasPermission(
  authorities: readonly string[] | undefined,
  required?: string | readonly string[],
): boolean {
  if (!required) return true;
  const requiredCodes = typeof required === 'string' ? [required] : required;
  if (requiredCodes.length === 0) return true;
  if (!authorities || authorities.length === 0) return false;
  if (authorities.includes(SUPER_ADMIN_ROLE)) return true;
  return requiredCodes.some(code => authorities.includes(code));
}
