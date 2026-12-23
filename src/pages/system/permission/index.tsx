import { useMemo, useState } from 'react';
import {
  keepPreviousData,
  useMutation,
  useQuery,
} from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import { menuApi } from '@/api/admin/menu';
import { permissionApi } from '@/api/admin/permission';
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
import {
  HTTP_METHOD_OPTIONS,
  PERMISSION_TYPE_OPTIONS,
  buildTreeOptions,
  formatDateTime,
  optionLabel,
} from '@/lib/format';
import { useListSearchParams } from '@/hooks/use-list-search-params';
import { usePermission } from '@/hooks/use-permission';
import { PERMISSIONS } from '@/lib/permissions';
import { queryClient } from '@/lib/query-client';
import { queryKeys } from '@/lib/query-keys';
import { flattenTree } from '@/lib/tree';
import { zodResolver } from '@/lib/zod-resolver';
import { errorMessage, toast } from '@/stores/toast-store';
import type {
  PermissionType,
  SystemPermissionDTO,
  SystemPermissionQuery,
  SystemPermissionVO,
} from '@/types/api';

interface PermissionFilters {
  permissionCode: string;
  permissionName: string;
  permissionType: string;
  menuId: string;
}

const EMPTY_FILTERS: PermissionFilters = {
  permissionCode: '',
  permissionName: '',
  permissionType: 'all',
  menuId: 'all',
};

const permissionSchema = z.object({
  permissionCode: z
    .string()
    .trim()
    .min(1, '请输入权限标识')
    .max(100, '权限标识最多 100 个字符'),
  permissionName: z
    .string()
    .trim()
    .min(1, '请输入权限名称')
    .max(50, '权限名称最多 50 个字符'),
  permissionType: z.enum(['M', 'B', 'I']),
  menuId: z.string(),
  httpMethod: z.string(),
  apiPath: z.string().trim().max(255, '接口路径最多 255 个字符'),
  sortOrder: z.number().int('请输入整数').min(0, '不能小于 0'),
});

type PermissionFormValues = z.infer<typeof permissionSchema>;

function PermissionForm({
  permission,
  menuOptions,
  onDone,
}: {
  permission?: SystemPermissionVO;
  menuOptions: { value: string; label: string }[];
  onDone: () => void;
}) {
  const isEdit = Boolean(permission?.id);
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<PermissionFormValues>({
    resolver: zodResolver(permissionSchema),
    defaultValues: {
      permissionCode: permission?.permissionCode ?? '',
      permissionName: permission?.permissionName ?? '',
      permissionType: (permission?.permissionType ?? 'I') as PermissionType,
      menuId: permission?.menuId ? String(permission.menuId) : 'none',
      httpMethod: permission?.httpMethod ?? 'none',
      apiPath: permission?.apiPath ?? '',
      sortOrder: permission?.sortOrder ?? 0,
    },
  });

  const mutation = useMutation({
    mutationFn: (payload: SystemPermissionDTO) =>
      isEdit && permission?.id
        ? permissionApi.update({ ...payload, id: permission.id })
        : permissionApi.create(payload),
    onSuccess: () => {
      toast.success(isEdit ? '权限已更新' : '权限已创建');
      void queryClient.invalidateQueries({ queryKey: queryKeys.permissions.all });
      onDone();
    },
    onError: error => toast.error('保存失败', errorMessage(error)),
  });

  const onSubmit = (values: PermissionFormValues) => {
    mutation.mutate({
      permissionCode: values.permissionCode.trim(),
      permissionName: values.permissionName.trim(),
      permissionType: values.permissionType,
      menuId: values.menuId === 'none' ? undefined : Number(values.menuId),
      httpMethod:
        values.httpMethod === 'none' ? undefined : values.httpMethod,
      apiPath: values.apiPath.trim() || undefined,
      sortOrder: values.sortOrder,
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <FieldGroup className="gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={Boolean(errors.permissionCode)}>
            <FieldLabel htmlFor="permission-code">权限标识 *</FieldLabel>
            <Input
              id="permission-code"
              placeholder="例如 admin:user:list"
              aria-invalid={Boolean(errors.permissionCode)}
              {...register('permissionCode')}
            />
            <FieldError
              errors={errors.permissionCode ? [errors.permissionCode] : undefined}
            />
          </Field>
          <Field data-invalid={Boolean(errors.permissionName)}>
            <FieldLabel htmlFor="permission-name">权限名称 *</FieldLabel>
            <Input
              id="permission-name"
              aria-invalid={Boolean(errors.permissionName)}
              {...register('permissionName')}
            />
            <FieldError
              errors={errors.permissionName ? [errors.permissionName] : undefined}
            />
          </Field>
          <Field>
            <FieldLabel>权限类型</FieldLabel>
            <Controller
              control={control}
              name="permissionType"
              render={({ field }) => (
                <SelectControl
                  value={field.value}
                  onValueChange={value => field.onChange(value)}
                  options={PERMISSION_TYPE_OPTIONS.map(option => ({
                    value: option.value,
                    label: option.label,
                  }))}
                />
              )}
            />
          </Field>
          <Field>
            <FieldLabel>关联菜单</FieldLabel>
            <Controller
              control={control}
              name="menuId"
              render={({ field }) => (
                <SelectControl
                  value={field.value}
                  onValueChange={value => field.onChange(value)}
                  options={[{ value: 'none', label: '不关联菜单' }, ...menuOptions]}
                />
              )}
            />
          </Field>
          <Field>
            <FieldLabel>HTTP 方法</FieldLabel>
            <Controller
              control={control}
              name="httpMethod"
              render={({ field }) => (
                <SelectControl
                  value={field.value}
                  onValueChange={value => field.onChange(value)}
                  options={[
                    { value: 'none', label: '不限制' },
                    ...HTTP_METHOD_OPTIONS.map(option => ({
                      value: option.value,
                      label: option.label,
                    })),
                  ]}
                />
              )}
            />
          </Field>
          <Field data-invalid={Boolean(errors.sortOrder)}>
            <FieldLabel htmlFor="permission-sort">显示顺序</FieldLabel>
            <Input
              id="permission-sort"
              type="number"
              min={0}
              aria-invalid={Boolean(errors.sortOrder)}
              {...register('sortOrder', { valueAsNumber: true })}
            />
            <FieldError
              errors={errors.sortOrder ? [errors.sortOrder] : undefined}
            />
          </Field>
        </div>
        <Field data-invalid={Boolean(errors.apiPath)}>
          <FieldLabel htmlFor="permission-api-path">接口路径</FieldLabel>
          <Input
            id="permission-api-path"
            placeholder="/user/page"
            aria-invalid={Boolean(errors.apiPath)}
            {...register('apiPath')}
          />
          <FieldError errors={errors.apiPath ? [errors.apiPath] : undefined} />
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

function PermissionFilterForm({
  initial,
  menuOptions,
  onApply,
  onReset,
}: {
  initial: PermissionFilters;
  menuOptions: { value: string; label: string }[];
  onApply: (filters: PermissionFilters) => void;
  onReset: () => void;
}) {
  const [filters, setFilters] = useState<PermissionFilters>(initial);

  return (
    <form
      className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5"
      onSubmit={event => {
        event.preventDefault();
        onApply(filters);
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="permission-filter-code">权限标识</Label>
        <Input
          id="permission-filter-code"
          value={filters.permissionCode}
          onChange={event =>
            setFilters(prev => ({
              ...prev,
              permissionCode: event.target.value,
            }))
          }
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="permission-filter-name">权限名称</Label>
        <Input
          id="permission-filter-name"
          value={filters.permissionName}
          onChange={event =>
            setFilters(prev => ({
              ...prev,
              permissionName: event.target.value,
            }))
          }
        />
      </div>
      <div className="space-y-1.5">
        <Label>权限类型</Label>
        <SelectControl
          value={filters.permissionType}
          onValueChange={value =>
            setFilters(prev => ({ ...prev, permissionType: value }))
          }
          options={[
            { value: 'all', label: '全部' },
            ...PERMISSION_TYPE_OPTIONS.map(option => ({
              value: option.value,
              label: option.label,
            })),
          ]}
        />
      </div>
      <div className="space-y-1.5">
        <Label>关联菜单</Label>
        <SelectControl
          value={filters.menuId}
          onValueChange={value =>
            setFilters(prev => ({ ...prev, menuId: value }))
          }
          options={[{ value: 'all', label: '全部菜单' }, ...menuOptions]}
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

export function PermissionsPage() {
  const { searchParams, current, size, updateSearchParams } =
    useListSearchParams();
  const { can } = usePermission();
  const canCreate = can(PERMISSIONS.permission.create);
  const canUpdate = can(PERMISSIONS.permission.update);
  const canDelete = can(PERMISSIONS.permission.delete);
  const canOperate = canUpdate || canDelete;
  const [formDialog, setFormDialog] = useState<{
    open: boolean;
    permission?: SystemPermissionVO;
  }>({ open: false });
  const [deleteTarget, setDeleteTarget] = useState<SystemPermissionVO | null>(
    null,
  );

  const permissionCodeParam = searchParams.get('permissionCode') ?? '';
  const permissionNameParam = searchParams.get('permissionName') ?? '';
  const permissionTypeParam = searchParams.get('permissionType');
  const menuIdParam = searchParams.get('menuId');
  const appliedPermissionType =
    PERMISSION_TYPE_OPTIONS.some(option => option.value === permissionTypeParam)
      ? (permissionTypeParam as PermissionType)
      : undefined;
  const appliedMenuId =
    menuIdParam && /^\d+$/.test(menuIdParam) ? Number(menuIdParam) : undefined;

  const query = useMemo<SystemPermissionQuery>(
    () => ({
      current,
      size,
      permissionCode: permissionCodeParam.trim() || undefined,
      permissionName: permissionNameParam.trim() || undefined,
      permissionType: appliedPermissionType,
      menuId: appliedMenuId,
    }),
    [
      current,
      size,
      permissionCodeParam,
      permissionNameParam,
      appliedPermissionType,
      appliedMenuId,
    ],
  );
  const initialFilters: PermissionFilters = {
    permissionCode: permissionCodeParam,
    permissionName: permissionNameParam,
    permissionType: appliedPermissionType ?? 'all',
    menuId: appliedMenuId !== undefined ? String(appliedMenuId) : 'all',
  };
  const filterKey = `${permissionCodeParam}|${permissionNameParam}|${initialFilters.permissionType}|${initialFilters.menuId}`;

  const permissionsQuery = useQuery({
    queryKey: queryKeys.permissions.list(query),
    queryFn: () => permissionApi.page(query),
    placeholderData: keepPreviousData,
  });
  const menuTreeQuery = useQuery({
    queryKey: queryKeys.menus.tree,
    queryFn: menuApi.tree,
  });

  const menuOptions = useMemo(
    () =>
      buildTreeOptions(
        menuTreeQuery.data ?? [],
        menu => menu.menuName ?? String(menu.id),
      ).map(option => ({ value: String(option.value), label: option.label })),
    [menuTreeQuery.data],
  );
  const menuNameMap = useMemo(
    () =>
      new Map(
        flattenTree(menuTreeQuery.data ?? []).map(
          menu => [menu.id, menu.menuName] as const,
        ),
      ),
    [menuTreeQuery.data],
  );

  const applyFilters = (filters: PermissionFilters) => {
    updateSearchParams({
      permissionCode: filters.permissionCode.trim() || undefined,
      permissionName: filters.permissionName.trim() || undefined,
      permissionType:
        filters.permissionType === 'all' ? undefined : filters.permissionType,
      menuId: filters.menuId === 'all' ? undefined : filters.menuId,
    });
  };

  const resetFilters = () => {
    updateSearchParams({
      permissionCode: undefined,
      permissionName: undefined,
      permissionType: undefined,
      menuId: undefined,
    });
  };

  const deleteMutation = useMutation({
    mutationFn: (id: number) => permissionApi.remove(id),
    onSuccess: () => {
      toast.success('权限已删除');
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.permissions.all });
    },
    onError: error => toast.error('删除失败', errorMessage(error)),
  });

  const pageData = permissionsQuery.data;

  return (
    <div className="space-y-4">
      <PageHeader
        title="权限管理"
        description="维护接口、按钮与菜单权限标识"
        actions={
          canCreate ? (
            <Button onClick={() => setFormDialog({ open: true })}>
              <Plus />
              新增权限
            </Button>
          ) : undefined
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>筛选条件</CardTitle>
        </CardHeader>
        <CardContent>
          <PermissionFilterForm
            key={filterKey}
            initial={initialFilters}
            menuOptions={menuOptions}
            onApply={applyFilters}
            onReset={resetFilters}
          />
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          {permissionsQuery.isError ? (
            <QueryError
              message={permissionsQuery.error.message}
              onRetry={() => void permissionsQuery.refetch()}
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>权限标识</TableHead>
                    <TableHead>权限名称</TableHead>
                    <TableHead>类型</TableHead>
                    <TableHead>关联菜单</TableHead>
                    <TableHead>方法</TableHead>
                    <TableHead>接口路径</TableHead>
                    <TableHead>排序</TableHead>
                    <TableHead>创建时间</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {permissionsQuery.isLoading &&
                    Array.from({ length: 5 }).map((_, index) => (
                      <TableRow key={index}>
                        {Array.from({ length: 10 }).map((__, cellIndex) => (
                          <TableCell key={cellIndex}>
                            <Skeleton className="h-4 w-full min-w-12" />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  {!permissionsQuery.isLoading &&
                    (pageData?.records ?? []).map(permission => (
                      <TableRow key={permission.id}>
                        <TableCell>{permission.id}</TableCell>
                        <TableCell className="font-mono text-xs">
                          {permission.permissionCode}
                        </TableCell>
                        <TableCell className="font-medium">
                          {permission.permissionName}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {optionLabel(
                              PERMISSION_TYPE_OPTIONS,
                              permission.permissionType,
                            )}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {permission.menuId
                            ? (menuNameMap.get(permission.menuId) ?? permission.menuId)
                            : '-'}
                        </TableCell>
                        <TableCell>{permission.httpMethod || '-'}</TableCell>
                        <TableCell className="font-mono text-xs">
                          {permission.apiPath || '-'}
                        </TableCell>
                        <TableCell>{permission.sortOrder ?? '-'}</TableCell>
                        <TableCell>
                          {formatDateTime(permission.createTime)}
                        </TableCell>
                        <TableCell className="text-right">
                          {canOperate && (
                            <DropdownMenu>
                              <DropdownMenuTrigger
                                render={
                                  <Button variant="ghost" size="icon-sm" />
                                }
                                aria-label="权限操作"
                              >
                                <MoreHorizontal />
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-32">
                                {canUpdate && (
                                  <DropdownMenuItem
                                    onClick={() =>
                                      setFormDialog({ open: true, permission })
                                    }
                                  >
                                    <Pencil />
                                    编辑
                                  </DropdownMenuItem>
                                )}
                                {canDelete && (
                                  <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      variant="destructive"
                                      onClick={() => setDeleteTarget(permission)}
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
              {!permissionsQuery.isLoading &&
                (pageData?.records ?? []).length === 0 && (
                  <div className="py-12 text-center text-sm text-muted-foreground">
                    暂无权限数据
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
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {formDialog.permission?.id ? '编辑权限' : '新增权限'}
            </DialogTitle>
            <DialogDescription>
              权限标识将作为访问令牌中的 authorities 声明。
            </DialogDescription>
          </DialogHeader>
          {formDialog.open && (
            <PermissionForm
              key={formDialog.permission?.id ?? 'new'}
              permission={formDialog.permission}
              menuOptions={menuOptions}
              onDone={() => setFormDialog({ open: false })}
            />
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={open => {
          if (!open) setDeleteTarget(null);
        }}
        title="删除权限"
        description={`确定删除权限 ${deleteTarget?.permissionName ?? ''} 吗？`}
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
