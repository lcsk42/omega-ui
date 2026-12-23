export const queryKeys = {
  me: ['me'] as const,
  myRoles: ['me', 'roles'] as const,
  myPermissions: ['me', 'permissions'] as const,
  myMenus: ['me', 'menus'] as const,
  myMenuTree: ['me', 'menu-tree'] as const,
  users: {
    all: ['users'] as const,
    list: (params: object) => ['users', 'list', params] as const,
    roles: (userId: number) => ['users', userId, 'roles'] as const,
  },
  roles: {
    all: ['roles'] as const,
    list: (params: object) => ['roles', 'list', params] as const,
    options: ['roles', 'all'] as const,
    menus: (roleId: number) => ['roles', roleId, 'menus'] as const,
    permissions: (roleId: number) => ['roles', roleId, 'permissions'] as const,
    orgs: (roleId: number) => ['roles', roleId, 'orgs'] as const,
  },
  permissions: {
    all: ['permissions'] as const,
    list: (params: object) => ['permissions', 'list', params] as const,
    options: ['permissions', 'all'] as const,
  },
  menus: {
    all: ['menus'] as const,
    tree: ['menus', 'tree'] as const,
  },
  orgs: {
    all: ['orgs'] as const,
    tree: ['orgs', 'tree'] as const,
  },
  cs: {
    config: ['cs', 'config'] as const,
    recordsAll: ['cs', 'records'] as const,
    records: (params: object) => ['cs', 'records', params] as const,
  },
  files: {
    all: ['files'] as const,
    list: (params: object) => ['files', 'list', params] as const,
  },
};
