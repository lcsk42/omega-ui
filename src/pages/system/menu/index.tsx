import { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import { menuApi } from '@/api/admin/menu';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { PageHeader } from '@/components/page-header';
import { QueryError } from '@/components/query-state';
import { SelectControl } from '@/components/select-control';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { usePermission } from '@/hooks/use-permission';
import { buildTreeOptions, formatDateTime } from '@/lib/format';
import { PERMISSIONS } from '@/lib/permissions';
import { queryClient } from '@/lib/query-client';
import { queryKeys } from '@/lib/query-keys';
import { zodResolver } from '@/lib/zod-resolver';
import { errorMessage, toast } from '@/stores/toast-store';
import type { SystemMenuDTO, SystemMenuVO } from '@/types/api';

const menuSchema = z.object({
  parentId: z.string(),
  menuName: z
    .string()
    .trim()
    .min(1, '请输入菜单名称')
    .max(50, '菜单名称最多 50 个字符'),
  path: z.string().trim().max(200, '路由地址最多 200 个字符'),
  sortOrder: z.number().int('请输入整数').min(0, '不能小于 0'),
  visible: z.boolean(),
  cache: z.boolean(),
  isExternal: z.boolean(),
  remark: z.string().trim().max(255, '备注最多 255 个字符'),
});

type MenuFormValues = z.infer<typeof menuSchema>;

function MenuForm({
  menu,
  defaultParentId,
  tree,
  onDone,
}: {
  menu?: SystemMenuVO;
  defaultParentId?: number;
  tree: SystemMenuVO[];
  onDone: () => void;
}) {
  const isEdit = Boolean(menu?.id);
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<MenuFormValues>({
    resolver: zodResolver(menuSchema),
    defaultValues: {
      parentId: String(menu?.parentId ?? defaultParentId ?? 0),
      menuName: menu?.menuName ?? '',
      path: menu?.path ?? '',
      sortOrder: menu?.sortOrder ?? 0,
      visible: menu?.visible ?? true,
      cache: menu?.cache ?? true,
      isExternal: menu ? menu.frame === false : false,
      remark: menu?.remark ?? '',
    },
  });

  const parentOptions = useMemo(
    () => [
      { value: '0', label: '顶级菜单' },
      ...buildTreeOptions(
        tree,
        node => node.menuName ?? String(node.id),
        menu?.id,
      ).map(option => ({ value: String(option.value), label: option.label })),
    ],
    [tree, menu?.id],
  );

  const mutation = useMutation({
    mutationFn: (payload: SystemMenuDTO) =>
      isEdit && menu?.id
        ? menuApi.update({ ...payload, id: menu.id })
        : menuApi.create(payload),
    onSuccess: () => {
      toast.success(isEdit ? '菜单已更新' : '菜单已创建');
      void queryClient.invalidateQueries({ queryKey: queryKeys.menus.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.myMenuTree });
      onDone();
    },
    onError: error => toast.error('保存失败', errorMessage(error)),
  });

  const onSubmit = (values: MenuFormValues) => {
    mutation.mutate({
      parentId: Number(values.parentId),
      menuName: values.menuName.trim(),
      path: values.path.trim() || undefined,
      sortOrder: values.sortOrder,
      visible: values.visible,
      cache: values.cache,
      frame: !values.isExternal,
      remark: values.remark.trim() || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <FieldGroup className="gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel>上级菜单</FieldLabel>
            <Controller
              control={control}
              name="parentId"
              render={({ field }) => (
                <SelectControl
                  value={field.value}
                  onValueChange={value => field.onChange(value)}
                  options={parentOptions}
                />
              )}
            />
          </Field>
          <Field data-invalid={Boolean(errors.menuName)}>
            <FieldLabel htmlFor="menu-name">菜单名称 *</FieldLabel>
            <Input
              id="menu-name"
              aria-invalid={Boolean(errors.menuName)}
              {...register('menuName')}
            />
            <FieldError errors={errors.menuName ? [errors.menuName] : undefined} />
          </Field>
          <Field data-invalid={Boolean(errors.path)}>
            <FieldLabel htmlFor="menu-path">路由地址</FieldLabel>
            <Input
              id="menu-path"
              placeholder="/system/user"
              aria-invalid={Boolean(errors.path)}
              {...register('path')}
            />
            <FieldError errors={errors.path ? [errors.path] : undefined} />
          </Field>
          <Field data-invalid={Boolean(errors.sortOrder)}>
            <FieldLabel htmlFor="menu-sort">显示顺序</FieldLabel>
            <Input
              id="menu-sort"
              type="number"
              min={0}
              aria-invalid={Boolean(errors.sortOrder)}
              {...register('sortOrder', { valueAsNumber: true })}
            />
            <FieldError errors={errors.sortOrder ? [errors.sortOrder] : undefined} />
          </Field>
        </div>
        <div className="flex flex-wrap gap-6">
          <Controller
            control={control}
            name="visible"
            render={({ field }) => (
              <Field orientation="horizontal" className="w-auto">
                <Switch
                  checked={field.value}
                  onCheckedChange={value => field.onChange(value)}
                />
                <FieldLabel>显示菜单</FieldLabel>
              </Field>
            )}
          />
          <Controller
            control={control}
            name="cache"
            render={({ field }) => (
              <Field orientation="horizontal" className="w-auto">
                <Switch
                  checked={field.value}
                  onCheckedChange={value => field.onChange(value)}
                />
                <FieldLabel>启用缓存</FieldLabel>
              </Field>
            )}
          />
          <Controller
            control={control}
            name="isExternal"
            render={({ field }) => (
              <Field orientation="horizontal" className="w-auto">
                <Switch
                  checked={field.value}
                  onCheckedChange={value => field.onChange(value)}
                />
                <FieldLabel>外部链接</FieldLabel>
              </Field>
            )}
          />
        </div>
        <Field data-invalid={Boolean(errors.remark)}>
          <FieldLabel htmlFor="menu-remark">备注</FieldLabel>
          <Textarea
            id="menu-remark"
            rows={2}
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

function flattenWithDepth(
  nodes: SystemMenuVO[],
  depth = 0,
): { menu: SystemMenuVO; depth: number }[] {
  const result: { menu: SystemMenuVO; depth: number }[] = [];
  for (const menu of nodes) {
    result.push({ menu, depth });
    if (menu.children?.length) {
      result.push(...flattenWithDepth(menu.children, depth + 1));
    }
  }
  return result;
}

export function MenusPage() {
  const { can } = usePermission();
  const canCreate = can(PERMISSIONS.menu.create);
  const canUpdate = can(PERMISSIONS.menu.update);
  const canDelete = can(PERMISSIONS.menu.delete);
  const canOperate = canCreate || canUpdate || canDelete;
  const [formDialog, setFormDialog] = useState<{
    open: boolean;
    menu?: SystemMenuVO;
    defaultParentId?: number;
  }>({ open: false });
  const [deleteTarget, setDeleteTarget] = useState<SystemMenuVO | null>(null);

  const treeQuery = useQuery({
    queryKey: queryKeys.menus.tree,
    queryFn: menuApi.tree,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => menuApi.remove(id),
    onSuccess: () => {
      toast.success('菜单已删除');
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.menus.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.myMenuTree });
    },
    onError: error => toast.error('删除失败', errorMessage(error)),
  });

  const rows = flattenWithDepth(treeQuery.data ?? []);

  return (
    <div className="space-y-4">
      <PageHeader
        title="菜单管理"
        description="维护前端导航菜单及其层级结构"
        actions={
          canCreate ? (
            <Button onClick={() => setFormDialog({ open: true })}>
              <Plus />
              新增菜单
            </Button>
          ) : undefined
        }
      />

      <Card>
        <CardContent>
          {treeQuery.isError ? (
            <QueryError
              message={treeQuery.error.message}
              onRetry={() => void treeQuery.refetch()}
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>菜单名称</TableHead>
                  <TableHead>路由地址</TableHead>
                  <TableHead>显示</TableHead>
                  <TableHead>外链</TableHead>
                  <TableHead>缓存</TableHead>
                  <TableHead>排序</TableHead>
                  <TableHead>备注</TableHead>
                  <TableHead>创建时间</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {treeQuery.isLoading &&
                  Array.from({ length: 6 }).map((_, index) => (
                    <TableRow key={index}>
                      {Array.from({ length: 9 }).map((__, cellIndex) => (
                        <TableCell key={cellIndex}>
                          <Skeleton className="h-4 w-full min-w-12" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                {!treeQuery.isLoading &&
                  rows.map(({ menu, depth }) => (
                    <TableRow key={menu.id}>
                      <TableCell>
                        <span
                          className="font-medium"
                          style={{ paddingLeft: depth * 18 }}
                        >
                          {menu.menuName}
                        </span>
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {menu.path || '-'}
                      </TableCell>
                      <TableCell>
                        <Badge variant={menu.visible ? 'outline' : 'secondary'}>
                          {menu.visible ? '显示' : '隐藏'}
                        </Badge>
                      </TableCell>
                      <TableCell>{menu.frame === false ? '是' : '否'}</TableCell>
                      <TableCell>{menu.cache ? '缓存' : '不缓存'}</TableCell>
                      <TableCell>{menu.sortOrder ?? '-'}</TableCell>
                      <TableCell className="max-w-48 truncate">
                        {menu.remark || '-'}
                      </TableCell>
                      <TableCell>{formatDateTime(menu.createTime)}</TableCell>
                      <TableCell className="text-right">
                        {canOperate && (
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              render={<Button variant="ghost" size="icon-sm" />}
                              aria-label="菜单操作"
                            >
                              <MoreHorizontal />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-36">
                              {canCreate && (
                                <DropdownMenuItem
                                  onClick={() =>
                                    setFormDialog({
                                      open: true,
                                      defaultParentId: menu.id,
                                    })
                                  }
                                >
                                  <Plus />
                                  新增子菜单
                                </DropdownMenuItem>
                              )}
                              {canUpdate && (
                                <DropdownMenuItem
                                  onClick={() =>
                                    setFormDialog({ open: true, menu })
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
                                    onClick={() => setDeleteTarget(menu)}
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
          )}
          {!treeQuery.isLoading &&
            !treeQuery.isError &&
            rows.length === 0 && (
              <div className="py-12 text-center text-sm text-muted-foreground">
                暂无菜单数据
              </div>
            )}
        </CardContent>
      </Card>

      <Dialog
        open={formDialog.open}
        onOpenChange={open => setFormDialog(prev => ({ ...prev, open }))}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {formDialog.menu?.id
                ? '编辑菜单'
                : formDialog.defaultParentId
                  ? '新增子菜单'
                  : '新增菜单'}
            </DialogTitle>
            <DialogDescription>
              菜单路由用于驱动侧边栏导航，请与前端路由保持一致。
            </DialogDescription>
          </DialogHeader>
          {formDialog.open && (
            <MenuForm
              key={formDialog.menu?.id ?? `new-${formDialog.defaultParentId ?? 0}`}
              menu={formDialog.menu}
              defaultParentId={formDialog.defaultParentId}
              tree={treeQuery.data ?? []}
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
        title="删除菜单"
        description={`确定删除菜单 ${deleteTarget?.menuName ?? ''} 吗？关联的角色绑定会一并移除。`}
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
