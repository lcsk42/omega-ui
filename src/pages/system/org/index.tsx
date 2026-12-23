import { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import { orgApi } from '@/api/admin/org';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { PageHeader } from '@/components/page-header';
import { QueryError } from '@/components/query-state';
import { SelectControl } from '@/components/select-control';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { usePermission } from '@/hooks/use-permission';
import { buildTreeOptions, formatDateTime } from '@/lib/format';
import { PERMISSIONS } from '@/lib/permissions';
import { queryClient } from '@/lib/query-client';
import { queryKeys } from '@/lib/query-keys';
import { zodResolver } from '@/lib/zod-resolver';
import { errorMessage, toast } from '@/stores/toast-store';
import type { SystemOrgDTO, SystemOrgVO } from '@/types/api';

const orgSchema = z.object({
  parentId: z.string(),
  orgCode: z.number().int('请输入整数').min(0, '编码不能小于 0'),
  orgName: z
    .string()
    .trim()
    .min(1, '请输入组织名称')
    .max(50, '组织名称最多 50 个字符'),
  orgNameEnglish: z
    .string()
    .trim()
    .max(50, '英文名称最多 50 个字符'),
  orgAbbreviation: z
    .string()
    .trim()
    .max(30, '简称最多 30 个字符'),
  orgLetterCode: z
    .string()
    .trim()
    .max(30, '简称英文最多 30 个字符'),
  sortOrder: z.number().int('请输入整数').min(0, '不能小于 0'),
});

type OrgFormValues = z.infer<typeof orgSchema>;

function OrgForm({
  org,
  defaultParentId,
  tree,
  onDone,
}: {
  org?: SystemOrgVO;
  defaultParentId?: number;
  tree: SystemOrgVO[];
  onDone: () => void;
}) {
  const isEdit = Boolean(org?.id);
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<OrgFormValues>({
    resolver: zodResolver(orgSchema),
    defaultValues: {
      parentId: String(org?.parentId ?? defaultParentId ?? 0),
      orgCode: org?.orgCode ?? 0,
      orgName: org?.orgName ?? '',
      orgNameEnglish: org?.orgNameEnglish ?? '',
      orgAbbreviation: org?.orgAbbreviation ?? '',
      orgLetterCode: org?.orgLetterCode ?? '',
      sortOrder: org?.sortOrder ?? 0,
    },
  });

  const parentOptions = useMemo(
    () => [
      { value: '0', label: '顶级组织' },
      ...buildTreeOptions(
        tree,
        node => node.orgName ?? String(node.id),
        org?.id,
      ).map(option => ({ value: String(option.value), label: option.label })),
    ],
    [tree, org?.id],
  );

  const mutation = useMutation({
    mutationFn: (payload: SystemOrgDTO) =>
      isEdit && org?.id
        ? orgApi.update({ ...payload, id: org.id })
        : orgApi.create(payload),
    onSuccess: () => {
      toast.success(isEdit ? '组织已更新' : '组织已创建');
      void queryClient.invalidateQueries({ queryKey: queryKeys.orgs.all });
      onDone();
    },
    onError: error => toast.error('保存失败', errorMessage(error)),
  });

  const onSubmit = (values: OrgFormValues) => {
    mutation.mutate({
      parentId: Number(values.parentId),
      orgCode: values.orgCode,
      orgName: values.orgName.trim(),
      orgNameEnglish: values.orgNameEnglish.trim() || undefined,
      orgAbbreviation: values.orgAbbreviation.trim() || undefined,
      orgLetterCode: values.orgLetterCode.trim() || undefined,
      sortOrder: values.sortOrder,
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <FieldGroup className="gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel>上级组织</FieldLabel>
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
          <Field data-invalid={Boolean(errors.orgCode)}>
            <FieldLabel htmlFor="org-code">组织编码 *</FieldLabel>
            <Input
              id="org-code"
              type="number"
              aria-invalid={Boolean(errors.orgCode)}
              {...register('orgCode', { valueAsNumber: true })}
            />
            <FieldError errors={errors.orgCode ? [errors.orgCode] : undefined} />
          </Field>
          <Field data-invalid={Boolean(errors.orgName)}>
            <FieldLabel htmlFor="org-name">组织名称 *</FieldLabel>
            <Input
              id="org-name"
              aria-invalid={Boolean(errors.orgName)}
              {...register('orgName')}
            />
            <FieldError errors={errors.orgName ? [errors.orgName] : undefined} />
          </Field>
          <Field data-invalid={Boolean(errors.orgNameEnglish)}>
            <FieldLabel htmlFor="org-name-en">英文名称</FieldLabel>
            <Input
              id="org-name-en"
              aria-invalid={Boolean(errors.orgNameEnglish)}
              {...register('orgNameEnglish')}
            />
            <FieldError
              errors={errors.orgNameEnglish ? [errors.orgNameEnglish] : undefined}
            />
          </Field>
          <Field data-invalid={Boolean(errors.orgAbbreviation)}>
            <FieldLabel htmlFor="org-abbr">简称</FieldLabel>
            <Input
              id="org-abbr"
              aria-invalid={Boolean(errors.orgAbbreviation)}
              {...register('orgAbbreviation')}
            />
            <FieldError
              errors={
                errors.orgAbbreviation ? [errors.orgAbbreviation] : undefined
              }
            />
          </Field>
          <Field data-invalid={Boolean(errors.orgLetterCode)}>
            <FieldLabel htmlFor="org-letter">简称英文</FieldLabel>
            <Input
              id="org-letter"
              aria-invalid={Boolean(errors.orgLetterCode)}
              {...register('orgLetterCode')}
            />
            <FieldError
              errors={errors.orgLetterCode ? [errors.orgLetterCode] : undefined}
            />
          </Field>
          <Field data-invalid={Boolean(errors.sortOrder)}>
            <FieldLabel htmlFor="org-sort">显示顺序</FieldLabel>
            <Input
              id="org-sort"
              type="number"
              min={0}
              aria-invalid={Boolean(errors.sortOrder)}
              {...register('sortOrder', { valueAsNumber: true })}
            />
            <FieldError errors={errors.sortOrder ? [errors.sortOrder] : undefined} />
          </Field>
        </div>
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
  nodes: SystemOrgVO[],
  depth = 0,
): { org: SystemOrgVO; depth: number }[] {
  const result: { org: SystemOrgVO; depth: number }[] = [];
  for (const org of nodes) {
    result.push({ org, depth });
    if (org.children?.length) {
      result.push(...flattenWithDepth(org.children, depth + 1));
    }
  }
  return result;
}

export function OrgsPage() {
  const { can } = usePermission();
  const canCreate = can(PERMISSIONS.org.create);
  const canUpdate = can(PERMISSIONS.org.update);
  const canDelete = can(PERMISSIONS.org.delete);
  const canOperate = canCreate || canUpdate || canDelete;
  const [formDialog, setFormDialog] = useState<{
    open: boolean;
    org?: SystemOrgVO;
    defaultParentId?: number;
  }>({ open: false });
  const [deleteTarget, setDeleteTarget] = useState<SystemOrgVO | null>(null);

  const treeQuery = useQuery({
    queryKey: queryKeys.orgs.tree,
    queryFn: orgApi.tree,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => orgApi.remove(id),
    onSuccess: () => {
      toast.success('组织已删除');
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.orgs.all });
    },
    onError: error => toast.error('删除失败', errorMessage(error)),
  });

  const rows = flattenWithDepth(treeQuery.data ?? []);

  return (
    <div className="space-y-4">
      <PageHeader
        title="组织管理"
        description="维护组织机构树，用于用户归属与数据权限范围"
        actions={
          canCreate ? (
            <Button onClick={() => setFormDialog({ open: true })}>
              <Plus />
              新增组织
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
                  <TableHead>组织名称</TableHead>
                  <TableHead>编码</TableHead>
                  <TableHead>简称</TableHead>
                  <TableHead>英文名称</TableHead>
                  <TableHead>简称英文</TableHead>
                  <TableHead>排序</TableHead>
                  <TableHead>创建时间</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {treeQuery.isLoading &&
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={index}>
                      {Array.from({ length: 8 }).map((__, cellIndex) => (
                        <TableCell key={cellIndex}>
                          <Skeleton className="h-4 w-full min-w-12" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                {!treeQuery.isLoading &&
                  rows.map(({ org, depth }) => (
                    <TableRow key={org.id}>
                      <TableCell>
                        <span
                          className="font-medium"
                          style={{ paddingLeft: depth * 18 }}
                        >
                          {org.orgName}
                        </span>
                      </TableCell>
                      <TableCell>{org.orgCode}</TableCell>
                      <TableCell>{org.orgAbbreviation || '-'}</TableCell>
                      <TableCell>{org.orgNameEnglish || '-'}</TableCell>
                      <TableCell>{org.orgLetterCode || '-'}</TableCell>
                      <TableCell>{org.sortOrder ?? '-'}</TableCell>
                      <TableCell>{formatDateTime(org.createTime)}</TableCell>
                      <TableCell className="text-right">
                        {canOperate && (
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              render={<Button variant="ghost" size="icon-sm" />}
                              aria-label="组织操作"
                            >
                              <MoreHorizontal />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-36">
                              {canCreate && (
                                <DropdownMenuItem
                                  onClick={() =>
                                    setFormDialog({
                                      open: true,
                                      defaultParentId: org.id,
                                    })
                                  }
                                >
                                  <Plus />
                                  新增子组织
                                </DropdownMenuItem>
                              )}
                              {canUpdate && (
                                <DropdownMenuItem
                                  onClick={() =>
                                    setFormDialog({ open: true, org })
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
                                    onClick={() => setDeleteTarget(org)}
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
                暂无组织数据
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
              {formDialog.org?.id
                ? '编辑组织'
                : formDialog.defaultParentId
                  ? '新增子组织'
                  : '新增组织'}
            </DialogTitle>
            <DialogDescription>
              组织编码需为唯一数字标识。
            </DialogDescription>
          </DialogHeader>
          {formDialog.open && (
            <OrgForm
              key={formDialog.org?.id ?? `new-${formDialog.defaultParentId ?? 0}`}
              org={formDialog.org}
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
        title="删除组织"
        description={`确定删除组织 ${deleteTarget?.orgName ?? ''} 吗？`}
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
