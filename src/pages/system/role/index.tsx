import { useMemo, useState } from 'react';
import {
  keepPreviousData,
  useMutation,
  useQuery,
} from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { Building2, KeyRound, MoreHorizontal, Pencil, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { menuApi } from '@/api/admin/menu';
import { orgApi } from '@/api/admin/org';
import { permissionApi } from '@/api/admin/permission';
import { roleApi } from '@/api/admin/role';
import {
  CheckboxTreeList,
  type CheckTreeNode,
} from '@/components/checkbox-tree-list';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { DataPagination } from '@/components/data-pagination';
import { PageHeader } from '@/components/page-header';
import { QueryError } from '@/components/query-state';
import { SelectControl } from '@/components/select-control';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import {
  DATA_SCOPE_OPTIONS,
  PERMISSION_TYPE_OPTIONS,
  formatDateTime,
  optionLabel,
} from '@/lib/format';
import { useListSearchParams } from '@/hooks/use-list-search-params';
import { usePermission } from '@/hooks/use-permission';
import { queryClient } from '@/lib/query-client';
import { PERMISSIONS } from '@/lib/permissions';
import { queryKeys } from '@/lib/query-keys';
import { zodResolver } from '@/lib/zod-resolver';
import { errorMessage, toast } from '@/stores/toast-store';
import type {
  DataScope,
  SystemMenuVO,
  SystemOrgVO,
  SystemPermissionVO,
  SystemRoleDTO,
  SystemRoleQuery,
  SystemRoleVO,
} from '@/types/api';

interface RoleFilters {
  roleCode: string;
  roleName: string;
  dataScope: string;
}

const EMPTY_FILTERS: RoleFilters = {
  roleCode: '',
  roleName: '',
  dataScope: 'all',
};

const roleSchema = z.object({
  roleCode: z
    .string()
    .trim()
    .min(1, '请输入角色编码')
    .max(50, '角色编码最多 50 个字符'),
  roleName: z
    .string()
    .trim()
    .min(1, '请输入角色名称')
    .max(50, '角色名称最多 50 个字符'),
  dataScope: z.enum(['ALL', 'CUSTOM', 'ORG', 'ORG_SUB', 'SELF']),
  remark: z.string().trim().max(255, '备注最多 255 个字符'),
  sortOrder: z.number().int('请输入整数').min(0, '不能小于 0'),
});

type RoleFormValues = z.infer<typeof roleSchema>;

function RoleForm({
  role,
  onDone,
}: {
  role?: SystemRoleVO;
  onDone: () => void;
}) {
  const isEdit = Boolean(role?.id);
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<RoleFormValues>({
    resolver: zodResolver(roleSchema),
    defaultValues: {
      roleCode: role?.roleCode ?? '',
      roleName: role?.roleName ?? '',
      dataScope: (role?.dataScope ?? 'SELF') as DataScope,
      remark: role?.remark ?? '',
      sortOrder: role?.sortOrder ?? 0,
    },
  });

  const mutation = useMutation({
    mutationFn: (payload: SystemRoleDTO) =>
      isEdit && role?.id
        ? roleApi.update({ ...payload, id: role.id })
        : roleApi.create(payload),
    onSuccess: () => {
      toast.success(isEdit ? '角色已更新' : '角色已创建');
      void queryClient.invalidateQueries({ queryKey: queryKeys.roles.all });
      onDone();
    },
    onError: error => toast.error('保存失败', errorMessage(error)),
  });

  const onSubmit = (values: RoleFormValues) => {
    mutation.mutate({
      roleCode: values.roleCode.trim(),
      roleName: values.roleName.trim(),
      dataScope: values.dataScope,
      remark: values.remark.trim() || undefined,
      sortOrder: values.sortOrder,
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <FieldGroup className="gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={Boolean(errors.roleCode)}>
            <FieldLabel htmlFor="role-code">角色编码 *</FieldLabel>
            <Input
              id="role-code"
              placeholder="例如 ADMIN"
              aria-invalid={Boolean(errors.roleCode)}
              {...register('roleCode')}
            />
            <FieldError errors={errors.roleCode ? [errors.roleCode] : undefined} />
          </Field>
          <Field data-invalid={Boolean(errors.roleName)}>
            <FieldLabel htmlFor="role-name">角色名称 *</FieldLabel>
            <Input
              id="role-name"
              aria-invalid={Boolean(errors.roleName)}
              {...register('roleName')}
            />
            <FieldError errors={errors.roleName ? [errors.roleName] : undefined} />
          </Field>
          <Field>
            <FieldLabel>数据范围</FieldLabel>
            <Controller
              control={control}
              name="dataScope"
              render={({ field }) => (
                <SelectControl
                  value={field.value}
                  onValueChange={value => field.onChange(value)}
                  options={DATA_SCOPE_OPTIONS.map(option => ({
                    value: option.value,
                    label: option.label,
                  }))}
                />
              )}
            />
          </Field>
          <Field data-invalid={Boolean(errors.sortOrder)}>
            <FieldLabel htmlFor="role-sort">显示顺序</FieldLabel>
            <Input
              id="role-sort"
              type="number"
              min={0}
              aria-invalid={Boolean(errors.sortOrder)}
              {...register('sortOrder', { valueAsNumber: true })}
            />
            <FieldError errors={errors.sortOrder ? [errors.sortOrder] : undefined} />
          </Field>
        </div>
        <Field data-invalid={Boolean(errors.remark)}>
          <FieldLabel htmlFor="role-remark">备注</FieldLabel>
          <Textarea
            id="role-remark"
            rows={3}
            aria-invalid={Boolean(errors.remark)}
            {...register('remark')}
          />
          <FieldError errors={errors.remark ? [errors.remark] : undefined} />
        </Field>
        <DialogFooter>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending && <Spinner />}
            保存
          </Button>
        </DialogFooter>
      </FieldGroup>
    </form>
  );
}

function toMenuCheckNodes(menus: SystemMenuVO[]): CheckTreeNode[] {
  return menus
    .filter(menu => typeof menu.id === 'number')
    .map(menu => ({
      id: menu.id as number,
      label: menu.menuName ?? `菜单#${menu.id}`,
      description: menu.path,
      children: menu.children ? toMenuCheckNodes(menu.children) : undefined,
    }));
}

function toOrgCheckNodes(orgs: SystemOrgVO[]): CheckTreeNode[] {
  return orgs
    .filter(org => typeof org.id === 'number')
    .map(org => ({
      id: org.id as number,
      label: org.orgName ?? `组织#${org.id}`,
      description: org.orgCode !== undefined ? `编码 ${org.orgCode}` : undefined,
      children: org.children ? toOrgCheckNodes(org.children) : undefined,
    }));
}

function LoadingBlock() {
  return (
    <div className="space-y-2">
      <Skeleton className="h-8 w-full" />
      <Skeleton className="h-8 w-full" />
      <Skeleton className="h-8 w-2/3" />
    </div>
  );
}

function AssignMenusPanel({
  roleId,
  onDone,
}: {
  roleId: number;
  onDone: () => void;
}) {
  const treeQuery = useQuery({ queryKey: queryKeys.menus.tree, queryFn: menuApi.tree });
  const assignedQuery = useQuery({
    queryKey: queryKeys.roles.menus(roleId),
    queryFn: () => roleApi.listMenus(roleId),
  });

  if (treeQuery.isLoading || assignedQuery.isLoading) return <LoadingBlock />;
  if (treeQuery.isError || assignedQuery.isError) {
    return (
      <QueryError
        message={(treeQuery.error ?? assignedQuery.error)?.message ?? '加载菜单失败'}
        onRetry={() => {
          void treeQuery.refetch();
          void assignedQuery.refetch();
        }}
      />
    );
  }

  const initialIds = (assignedQuery.data ?? [])
    .map(menu => menu.id)
    .filter((id): id is number => typeof id === 'number');

  return (
    <MenuChecklist
      roleId={roleId}
      nodes={toMenuCheckNodes(treeQuery.data ?? [])}
      initialIds={initialIds}
      onDone={onDone}
    />
  );
}

function MenuChecklist({
  roleId,
  nodes,
  initialIds,
  onDone,
}: {
  roleId: number;
  nodes: CheckTreeNode[];
  initialIds: number[];
  onDone: () => void;
}) {
  const [selected, setSelected] = useState<number[]>(initialIds);
  const mutation = useMutation({
    mutationFn: (menuIds: number[]) => roleApi.assignMenus(roleId, { menuIds }),
    onSuccess: () => {
      toast.success('菜单绑定已更新');
      void queryClient.invalidateQueries({ queryKey: queryKeys.roles.all });
      onDone();
    },
    onError: error => toast.error('保存失败', errorMessage(error)),
  });

  return (
    <div className="space-y-4">
      <CheckboxTreeList
        nodes={nodes}
        selected={selected}
        onChange={setSelected}
        emptyText="暂无菜单"
      />
      <DialogFooter>
        <Button
          type="button"
          disabled={mutation.isPending}
          onClick={() => mutation.mutate(selected)}
        >
          {mutation.isPending && <Spinner />}
          保存
        </Button>
      </DialogFooter>
    </div>
  );
}

function AssignPermissionsPanel({
  roleId,
  onDone,
}: {
  roleId: number;
  onDone: () => void;
}) {
  const allQuery = useQuery({
    queryKey: queryKeys.permissions.options,
    queryFn: permissionApi.all,
  });
  const assignedQuery = useQuery({
    queryKey: queryKeys.roles.permissions(roleId),
    queryFn: () => roleApi.listPermissions(roleId),
  });

  if (allQuery.isLoading || assignedQuery.isLoading) return <LoadingBlock />;
  if (allQuery.isError || assignedQuery.isError) {
    return (
      <QueryError
        message={
          (allQuery.error ?? assignedQuery.error)?.message ?? '加载权限失败'
        }
        onRetry={() => {
          void allQuery.refetch();
          void assignedQuery.refetch();
        }}
      />
    );
  }

  const initialIds = (assignedQuery.data ?? [])
    .map(permission => permission.id)
    .filter((id): id is number => typeof id === 'number');

  return (
    <PermissionChecklist
      roleId={roleId}
      permissions={allQuery.data ?? []}
      initialIds={initialIds}
      onDone={onDone}
    />
  );
}

function PermissionChecklist({
  roleId,
  permissions,
  initialIds,
  onDone,
}: {
  roleId: number;
  permissions: SystemPermissionVO[];
  initialIds: number[];
  onDone: () => void;
}) {
  const [selected, setSelected] = useState<number[]>(initialIds);
  const mutation = useMutation({
    mutationFn: (permissionIds: number[]) =>
      roleApi.assignPermissions(roleId, { permissionIds }),
    onSuccess: () => {
      toast.success('权限绑定已更新');
      void queryClient.invalidateQueries({ queryKey: queryKeys.roles.all });
      onDone();
    },
    onError: error => toast.error('保存失败', errorMessage(error)),
  });

  return (
    <div className="space-y-4">
      <CheckboxTreeList
        nodes={permissions
          .filter(permission => typeof permission.id === 'number')
          .map(permission => ({
            id: permission.id as number,
            label: permission.permissionName ?? permission.permissionCode ?? '',
            description: `${permission.permissionCode ?? ''} · ${optionLabel(
              PERMISSION_TYPE_OPTIONS,
              permission.permissionType,
            )}`,
          }))}
        selected={selected}
        onChange={setSelected}
        emptyText="暂无权限"
      />
      <DialogFooter>
        <Button
          type="button"
          disabled={mutation.isPending}
          onClick={() => mutation.mutate(selected)}
        >
          {mutation.isPending && <Spinner />}
          保存
        </Button>
      </DialogFooter>
    </div>
  );
}

function AssignOrgsPanel({
  roleId,
  onDone,
}: {
  roleId: number;
  onDone: () => void;
}) {
  const treeQuery = useQuery({ queryKey: queryKeys.orgs.tree, queryFn: orgApi.tree });
  const assignedQuery = useQuery({
    queryKey: queryKeys.roles.orgs(roleId),
    queryFn: () => roleApi.listOrgs(roleId),
  });

  if (treeQuery.isLoading || assignedQuery.isLoading) return <LoadingBlock />;
  if (treeQuery.isError || assignedQuery.isError) {
    return (
      <QueryError
        message={(treeQuery.error ?? assignedQuery.error)?.message ?? '加载组织失败'}
        onRetry={() => {
          void treeQuery.refetch();
          void assignedQuery.refetch();
        }}
      />
    );
  }

  const initialIds = (assignedQuery.data ?? [])
    .map(org => org.id)
    .filter((id): id is number => typeof id === 'number');

  return (
    <OrgChecklist
      roleId={roleId}
      nodes={toOrgCheckNodes(treeQuery.data ?? [])}
      initialIds={initialIds}
      onDone={onDone}
    />
  );
}

function OrgChecklist({
  roleId,
  nodes,
  initialIds,
  onDone,
}: {
  roleId: number;
  nodes: CheckTreeNode[];
  initialIds: number[];
  onDone: () => void;
}) {
  const [selected, setSelected] = useState<number[]>(initialIds);
  const mutation = useMutation({
    mutationFn: (orgIds: number[]) => roleApi.assignOrgs(roleId, { orgIds }),
    onSuccess: () => {
      toast.success('组织范围已更新');
      void queryClient.invalidateQueries({ queryKey: queryKeys.roles.all });
      onDone();
    },
    onError: error => toast.error('保存失败', errorMessage(error)),
  });

  return (
    <div className="space-y-4">
      <CheckboxTreeList
        nodes={nodes}
        selected={selected}
        onChange={setSelected}
        emptyText="暂无组织"
      />
      <DialogFooter>
        <Button
          type="button"
          disabled={mutation.isPending}
          onClick={() => mutation.mutate(selected)}
        >
          {mutation.isPending && <Spinner />}
          保存
        </Button>
      </DialogFooter>
    </div>
  );
}

type DialogKind = 'menus' | 'permissions' | 'orgs';

function RoleFilterForm({
  initial,
  onApply,
  onReset,
}: {
  initial: RoleFilters;
  onApply: (filters: RoleFilters) => void;
  onReset: () => void;
}) {
  const [filters, setFilters] = useState<RoleFilters>(initial);

  return (
    <form
      className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      onSubmit={event => {
        event.preventDefault();
        onApply(filters);
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="role-filter-code">角色编码</Label>
        <Input
          id="role-filter-code"
          value={filters.roleCode}
          onChange={event =>
            setFilters(prev => ({ ...prev, roleCode: event.target.value }))
          }
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="role-filter-name">角色名称</Label>
        <Input
          id="role-filter-name"
          value={filters.roleName}
          onChange={event =>
            setFilters(prev => ({ ...prev, roleName: event.target.value }))
          }
        />
      </div>
      <div className="space-y-1.5">
        <Label>数据范围</Label>
        <SelectControl
          value={filters.dataScope}
          onValueChange={value =>
            setFilters(prev => ({ ...prev, dataScope: value }))
          }
          options={[
            { value: 'all', label: '全部' },
            ...DATA_SCOPE_OPTIONS.map(option => ({
              value: option.value,
              label: option.label,
            })),
          ]}
        />
      </div>
      <div className="flex items-end gap-2">
        <Button type="submit">查询</Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setFilters(EMPTY_FILTERS);
            onReset();
          }}
        >
          重置
        </Button>
      </div>
    </form>
  );
}

export function RolesPage() {
  const { searchParams, current, size, updateSearchParams } =
    useListSearchParams();
  const { can } = usePermission();
  const canCreate = can(PERMISSIONS.role.create);
  const canUpdate = can(PERMISSIONS.role.update);
  const canDelete = can(PERMISSIONS.role.delete);
  const canAssignMenu = can(PERMISSIONS.role.assignMenu);
  const canAssignPermission = can(PERMISSIONS.role.assignPermission);
  const canAssignOrg = can(PERMISSIONS.role.assignOrg);
  const canOperate =
    canUpdate ||
    canDelete ||
    canAssignMenu ||
    canAssignPermission ||
    canAssignOrg;
  const [formDialog, setFormDialog] = useState<{
    open: boolean;
    role?: SystemRoleVO;
  }>({ open: false });
  const [assignDialog, setAssignDialog] = useState<{
    open: boolean;
    kind: DialogKind;
    role?: SystemRoleVO;
  }>({ open: false, kind: 'menus' });
  const [deleteTarget, setDeleteTarget] = useState<SystemRoleVO | null>(null);

  const roleCodeParam = searchParams.get('roleCode') ?? '';
  const roleNameParam = searchParams.get('roleName') ?? '';
  const dataScopeParam = searchParams.get('dataScope');
  const appliedDataScope =
    DATA_SCOPE_OPTIONS.some(option => option.value === dataScopeParam)
      ? (dataScopeParam as DataScope)
      : undefined;

  const query = useMemo<SystemRoleQuery>(
    () => ({
      current,
      size,
      roleCode: roleCodeParam.trim() || undefined,
      roleName: roleNameParam.trim() || undefined,
      dataScope: appliedDataScope,
    }),
    [current, size, roleCodeParam, roleNameParam, appliedDataScope],
  );
  const initialFilters: RoleFilters = {
    roleCode: roleCodeParam,
    roleName: roleNameParam,
    dataScope: appliedDataScope ?? 'all',
  };
  const filterKey = `${roleCodeParam}|${roleNameParam}|${initialFilters.dataScope}`;

  const rolesQuery = useQuery({
    queryKey: queryKeys.roles.list(query),
    queryFn: () => roleApi.page(query),
    placeholderData: keepPreviousData,
  });

  const applyFilters = (filters: RoleFilters) => {
    updateSearchParams({
      roleCode: filters.roleCode.trim() || undefined,
      roleName: filters.roleName.trim() || undefined,
      dataScope: filters.dataScope === 'all' ? undefined : filters.dataScope,
    });
  };

  const resetFilters = () => {
    updateSearchParams({
      roleCode: undefined,
      roleName: undefined,
      dataScope: undefined,
    });
  };

  const deleteMutation = useMutation({
    mutationFn: (id: number) => roleApi.remove(id),
    onSuccess: () => {
      toast.success('角色已删除');
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.roles.all });
    },
    onError: error => toast.error('删除失败', errorMessage(error)),
  });

  const pageData = rolesQuery.data;
  const assignTitle =
    assignDialog.kind === 'menus'
      ? '分配菜单'
      : assignDialog.kind === 'permissions'
        ? '分配权限'
        : '分配组织';

  return (
    <div className="space-y-4">
      <PageHeader
        title="角色管理"
        description="维护角色及其菜单、权限与数据范围组织"
        actions={
          canCreate ? (
            <Button onClick={() => setFormDialog({ open: true })}>
              <Plus />
              新增角色
            </Button>
          ) : undefined
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>筛选条件</CardTitle>
        </CardHeader>
        <CardContent>
          <RoleFilterForm
            key={filterKey}
            initial={initialFilters}
            onApply={applyFilters}
            onReset={resetFilters}
          />
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          {rolesQuery.isError ? (
            <QueryError
              message={rolesQuery.error.message}
              onRetry={() => void rolesQuery.refetch()}
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>角色编码</TableHead>
                    <TableHead>角色名称</TableHead>
                    <TableHead>数据范围</TableHead>
                    <TableHead>备注</TableHead>
                    <TableHead>排序</TableHead>
                    <TableHead>创建时间</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rolesQuery.isLoading &&
                    Array.from({ length: 5 }).map((_, index) => (
                      <TableRow key={index}>
                        {Array.from({ length: 8 }).map((__, cellIndex) => (
                          <TableCell key={cellIndex}>
                            <Skeleton className="h-4 w-full min-w-12" />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  {!rolesQuery.isLoading &&
                    (pageData?.records ?? []).map(role => (
                      <TableRow key={role.id}>
                        <TableCell>{role.id}</TableCell>
                        <TableCell>
                          <Badge variant="secondary">{role.roleCode}</Badge>
                        </TableCell>
                        <TableCell className="font-medium">
                          {role.roleName}
                        </TableCell>
                        <TableCell>
                          {optionLabel(DATA_SCOPE_OPTIONS, role.dataScope)}
                        </TableCell>
                        <TableCell className="max-w-48 truncate">
                          {role.remark || '-'}
                        </TableCell>
                        <TableCell>{role.sortOrder ?? '-'}</TableCell>
                        <TableCell>{formatDateTime(role.createTime)}</TableCell>
                        <TableCell className="text-right">
                          {canOperate && (
                            <DropdownMenu>
                              <DropdownMenuTrigger
                                render={
                                  <Button variant="ghost" size="icon-sm" />
                                }
                                aria-label="角色操作"
                              >
                                <MoreHorizontal />
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-36">
                                {canUpdate && (
                                  <DropdownMenuItem
                                    onClick={() =>
                                      setFormDialog({ open: true, role })
                                    }
                                  >
                                    <Pencil />
                                    编辑
                                  </DropdownMenuItem>
                                )}
                                {canAssignMenu && (
                                  <DropdownMenuItem
                                    onClick={() =>
                                      setAssignDialog({
                                        open: true,
                                        kind: 'menus',
                                        role,
                                      })
                                    }
                                  >
                                    <ShieldCheck />
                                    分配菜单
                                  </DropdownMenuItem>
                                )}
                                {canAssignPermission && (
                                  <DropdownMenuItem
                                    onClick={() =>
                                      setAssignDialog({
                                        open: true,
                                        kind: 'permissions',
                                        role,
                                      })
                                    }
                                  >
                                    <KeyRound />
                                    分配权限
                                  </DropdownMenuItem>
                                )}
                                {canAssignOrg && (
                                  <DropdownMenuItem
                                    onClick={() =>
                                      setAssignDialog({
                                        open: true,
                                        kind: 'orgs',
                                        role,
                                      })
                                    }
                                  >
                                    <Building2 />
                                    分配组织
                                  </DropdownMenuItem>
                                )}
                                {canDelete && (
                                  <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      variant="destructive"
                                      onClick={() => setDeleteTarget(role)}
                                    >
                                      <Trash2 />
                                      删除
                                    </DropdownMenuItem>
                                  </>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
              {!rolesQuery.isLoading &&
                (pageData?.records ?? []).length === 0 && (
                  <div className="py-12 text-center text-sm text-muted-foreground">
                    暂无角色数据
                  </div>
                )}
              <div className="mt-4">
                <DataPagination
                  current={pageData?.current ?? current}
                  size={pageData?.size ?? size}
                  total={pageData?.total ?? 0}
                  onPageChange={page =>
                    updateSearchParams({ current: page }, { resetPage: false })
                  }
                  onSizeChange={nextSize =>
                    updateSearchParams({ size: nextSize })
                  }
                />
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={formDialog.open}
        onOpenChange={open => setFormDialog(prev => ({ ...prev, open }))}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{formDialog.role?.id ? '编辑角色' : '新增角色'}</DialogTitle>
            <DialogDescription>
              角色编码用于生成 ROLE_ 权限标识，请谨慎修改。
            </DialogDescription>
          </DialogHeader>
          {formDialog.open && (
            <RoleForm
              key={formDialog.role?.id ?? 'new'}
              role={formDialog.role}
              onDone={() => setFormDialog({ open: false })}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={assignDialog.open}
        onOpenChange={open => setAssignDialog(prev => ({ ...prev, open }))}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{assignTitle}</DialogTitle>
            <DialogDescription>
              {assignDialog.kind === 'orgs'
                ? `为角色 ${assignDialog.role?.roleName ?? ''} 设置自定义数据范围组织（仅 CUSTOM 数据范围生效）。`
                : `为角色 ${assignDialog.role?.roleName ?? ''} 绑定${assignTitle.slice(2)}，保存后将全量替换。`}
            </DialogDescription>
          </DialogHeader>
          {assignDialog.open &&
            assignDialog.role?.id !== undefined &&
            (assignDialog.kind === 'menus' ? (
              <AssignMenusPanel
                roleId={assignDialog.role.id}
                onDone={() => setAssignDialog(prev => ({ ...prev, open: false }))}
              />
            ) : assignDialog.kind === 'permissions' ? (
              <AssignPermissionsPanel
                roleId={assignDialog.role.id}
                onDone={() => setAssignDialog(prev => ({ ...prev, open: false }))}
              />
            ) : (
              <AssignOrgsPanel
                roleId={assignDialog.role.id}
                onDone={() => setAssignDialog(prev => ({ ...prev, open: false }))}
              />
            ))}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={open => {
          if (!open) setDeleteTarget(null);
        }}
        title="删除角色"
        description={`确定删除角色 ${deleteTarget?.roleName ?? ''} 吗？关联的用户、菜单、权限绑定会一并移除。`}
        confirmText="删除"
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget?.id !== undefined) {
            deleteMutation.mutate(deleteTarget.id);
          }
        }}
      />
    </div>
  );
}
