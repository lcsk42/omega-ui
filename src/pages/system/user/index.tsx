import { useMemo, useState } from 'react';
import {
  keepPreviousData,
  useMutation,
  useQuery,
} from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  KeyRound,
  MoreHorizontal,
  Pencil,
  Plus,
  Power,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { orgApi } from '@/api/admin/org';
import { roleApi } from '@/api/admin/role';
import { userApi } from '@/api/admin/user';
import { CheckboxTreeList } from '@/components/checkbox-tree-list';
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
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  GENDER_OPTIONS,
  buildTreeOptions,
  formatDateTime,
  optionLabel,
} from '@/lib/format';
import { useListSearchParams } from '@/hooks/use-list-search-params';
import { usePermission } from '@/hooks/use-permission';
import { queryClient } from '@/lib/query-client';
import { PERMISSIONS } from '@/lib/permissions';
import { queryKeys } from '@/lib/query-keys';
import { flattenTree } from '@/lib/tree';
import { zodResolver } from '@/lib/zod-resolver';
import { errorMessage, toast } from '@/stores/toast-store';
import type {
  Gender,
  SystemOrgVO,
  SystemUserQuery,
  SystemUserSaveDTO,
  SystemUserVO,
} from '@/types/api';

const GENDER_SELECT_OPTIONS = GENDER_OPTIONS.map(option => ({
  value: option.value,
  label: option.label,
}));

interface UserFilters {
  username: string;
  email: string;
  mobile: string;
  gender: string;
  disabled: string;
  orgId: string;
}

const EMPTY_FILTERS: UserFilters = {
  username: '',
  email: '',
  mobile: '',
  gender: 'all',
  disabled: 'all',
  orgId: 'all',
};

function buildUserSchema(isEdit: boolean) {
  return z
    .object({
      username: z
        .string()
        .trim()
        .min(1, '请输入用户名')
        .max(50, '用户名最多 50 个字符'),
      email: z
        .string()
        .trim()
        .max(100, '邮箱最多 100 个字符')
        .refine(value => !value || z.email().safeParse(value).success, {
          message: '请输入有效的邮箱地址',
        }),
      mobile: z
        .string()
        .trim()
        .max(20, '手机号最多 20 个字符')
        .refine(value => !value || /^1[3-9]\d{9}$/.test(value), {
          message: '请输入有效的手机号',
        }),
      gender: z.enum(['M', 'F', 'O', 'U']),
      orgId: z.string(),
      password: z
        .string()
        .max(255, '密码最多 255 个字符')
        .refine(
          value =>
            isEdit ? !value || value.length >= 8 : value.length >= 8,
          { message: '密码至少 8 个字符' },
        ),
      avatar: z.string().trim().max(255, '头像地址最多 255 个字符'),
      internal: z.boolean(),
      disabled: z.boolean(),
    })
    .strict();
}

type UserFormValues = z.infer<ReturnType<typeof buildUserSchema>>;

interface UserFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user?: SystemUserVO;
  orgs: SystemOrgVO[];
}

function UserForm({
  user,
  orgs,
  onDone,
}: {
  user?: SystemUserVO;
  orgs: SystemOrgVO[];
  onDone: () => void;
}) {
  const isEdit = Boolean(user?.id);
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<UserFormValues>({
    resolver: zodResolver(buildUserSchema(isEdit)),
    defaultValues: {
      username: user?.username ?? '',
      email: user?.email ?? '',
      mobile: user?.mobile ?? '',
      gender: (user?.gender ?? 'U') as Gender,
      orgId: user?.orgId ? String(user.orgId) : 'none',
      password: '',
      avatar: user?.avatar ?? '',
      internal: user?.internal ?? false,
      disabled: user?.disabled ?? false,
    },
  });

  const orgOptions = buildTreeOptions(orgs, org => org.orgName ?? String(org.id));

  const mutation = useMutation({
    mutationFn: (payload: SystemUserSaveDTO) =>
      isEdit && user?.id
        ? userApi.update({ ...payload, id: user.id })
        : userApi.create(payload),
    onSuccess: () => {
      toast.success(isEdit ? '用户已更新' : '用户已创建');
      void queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
      onDone();
    },
    onError: error => toast.error('保存失败', errorMessage(error)),
  });

  const onSubmit = (values: UserFormValues) => {
    mutation.mutate({
      username: values.username.trim(),
      email: values.email.trim() || undefined,
      mobile: values.mobile.trim() || undefined,
      gender: values.gender,
      orgId: values.orgId === 'none' ? undefined : Number(values.orgId),
      password: values.password ? values.password : undefined,
      avatar: values.avatar.trim() || undefined,
      internal: values.internal,
      disabled: values.disabled,
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <FieldGroup className="gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={Boolean(errors.username)}>
            <FieldLabel htmlFor="user-username">用户名 *</FieldLabel>
            <Input
              id="user-username"
              aria-invalid={Boolean(errors.username)}
              {...register('username')}
            />
            <FieldError errors={errors.username ? [errors.username] : undefined} />
          </Field>
          <Field>
            <FieldLabel>性别</FieldLabel>
            <Controller
              control={control}
              name="gender"
              render={({ field }) => (
                <SelectControl
                  value={field.value}
                  onValueChange={value => field.onChange(value)}
                  options={GENDER_SELECT_OPTIONS}
                />
              )}
            />
          </Field>
          <Field data-invalid={Boolean(errors.email)}>
            <FieldLabel htmlFor="user-email">邮箱</FieldLabel>
            <Input
              id="user-email"
              type="email"
              aria-invalid={Boolean(errors.email)}
              {...register('email')}
            />
            <FieldError errors={errors.email ? [errors.email] : undefined} />
          </Field>
          <Field data-invalid={Boolean(errors.mobile)}>
            <FieldLabel htmlFor="user-mobile">手机号</FieldLabel>
            <Input
              id="user-mobile"
              aria-invalid={Boolean(errors.mobile)}
              {...register('mobile')}
            />
            <FieldError errors={errors.mobile ? [errors.mobile] : undefined} />
          </Field>
          <Field>
            <FieldLabel>所属组织</FieldLabel>
            <Controller
              control={control}
              name="orgId"
              render={({ field }) => (
                <SelectControl
                  value={field.value}
                  onValueChange={value => field.onChange(value)}
                  options={[
                    { value: 'none', label: '不指定组织' },
                    ...orgOptions.map(option => ({
                      value: String(option.value),
                      label: option.label,
                    })),
                  ]}
                />
              )}
            />
          </Field>
          <Field data-invalid={Boolean(errors.password)}>
            <FieldLabel htmlFor="user-password">
              {isEdit ? '密码（留空不修改）' : '密码 *'}
            </FieldLabel>
            <Input
              id="user-password"
              type="password"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.password)}
              {...register('password')}
            />
            <FieldError errors={errors.password ? [errors.password] : undefined} />
          </Field>
        </div>
        <Field data-invalid={Boolean(errors.avatar)}>
          <FieldLabel htmlFor="user-avatar">头像地址</FieldLabel>
          <Input
            id="user-avatar"
            placeholder="https://…"
            aria-invalid={Boolean(errors.avatar)}
            {...register('avatar')}
          />
          <FieldError errors={errors.avatar ? [errors.avatar] : undefined} />
        </Field>
        <div className="flex flex-wrap gap-6">
          <Controller
            control={control}
            name="disabled"
            render={({ field }) => (
              <Field orientation="horizontal" className="w-auto">
                <Switch
                  checked={field.value}
                  onCheckedChange={value => field.onChange(value)}
                />
                <FieldLabel>禁用账号</FieldLabel>
              </Field>
            )}
          />
          <Controller
            control={control}
            name="internal"
            render={({ field }) => (
              <Field orientation="horizontal" className="w-auto">
                <Switch
                  checked={field.value}
                  onCheckedChange={value => field.onChange(value)}
                />
                <FieldLabel>系统内置用户</FieldLabel>
              </Field>
            )}
          />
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

function UserFormDialog({ open, onOpenChange, user, orgs }: UserFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{user?.id ? '编辑用户' : '新增用户'}</DialogTitle>
          <DialogDescription>
            {user?.id
              ? '修改用户基本信息，密码留空表示不修改。'
              : '创建一个新的平台用户并设置初始密码。'}
          </DialogDescription>
        </DialogHeader>
        {open && (
          <UserForm
            key={user?.id ?? 'new'}
            user={user}
            orgs={orgs}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function AssignRolesPanel({
  userId,
  onDone,
}: {
  userId: number;
  onDone: () => void;
}) {
  const rolesQuery = useQuery({
    queryKey: queryKeys.roles.options,
    queryFn: roleApi.all,
  });
  const assignedQuery = useQuery({
    queryKey: queryKeys.users.roles(userId),
    queryFn: () => userApi.listRoles(userId),
  });

  if (rolesQuery.isLoading || assignedQuery.isLoading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-2/3" />
      </div>
    );
  }
  if (rolesQuery.isError || assignedQuery.isError) {
    return (
      <QueryError
        message={
          (rolesQuery.error ?? assignedQuery.error)?.message ??
          '加载角色失败'
        }
        onRetry={() => {
          void rolesQuery.refetch();
          void assignedQuery.refetch();
        }}
      />
    );
  }
  return (
    <AssignRolesChecklist
      userId={userId}
      roles={rolesQuery.data ?? []}
      initialIds={(assignedQuery.data ?? [])
        .map(role => role.id)
        .filter((id): id is number => typeof id === 'number')}
      onDone={onDone}
    />
  );
}

function AssignRolesChecklist({
  userId,
  roles,
  initialIds,
  onDone,
}: {
  userId: number;
  roles: { id?: number; roleName?: string; roleCode?: string }[];
  initialIds: number[];
  onDone: () => void;
}) {
  const [selected, setSelected] = useState<number[]>(initialIds);
  const mutation = useMutation({
    mutationFn: (roleIds: number[]) =>
      userApi.assignRoles(userId, { roleIds }),
    onSuccess: () => {
      toast.success('角色绑定已更新');
      void queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
      onDone();
    },
    onError: error => toast.error('保存失败', errorMessage(error)),
  });

  return (
    <div className="space-y-4">
      <CheckboxTreeList
        nodes={roles
          .filter(role => typeof role.id === 'number')
          .map(role => ({
            id: role.id as number,
            label: role.roleName ?? role.roleCode ?? `角色#${role.id}`,
            description: role.roleCode,
          }))}
        selected={selected}
        onChange={setSelected}
        emptyText="暂无角色"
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

function ResetPasswordPanel({
  userId,
  onDone,
}: {
  userId: number;
  onDone: () => void;
}) {
  const schema = z
    .object({
      password: z.string().min(8, '密码至少 8 个字符').max(255),
      confirmPassword: z.string().min(1, '请再次输入密码'),
    })
    .refine(values => values.password === values.confirmPassword, {
      path: ['confirmPassword'],
      message: '两次输入的密码不一致',
    });
  type Values = z.infer<typeof schema>;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const mutation = useMutation({
    mutationFn: (password: string) =>
      userApi.resetPassword(userId, { password }),
    onSuccess: () => {
      toast.success('密码已重置');
      reset();
      onDone();
    },
    onError: error => toast.error('重置失败', errorMessage(error)),
  });

  return (
    <form
      onSubmit={handleSubmit(values => mutation.mutate(values.password))}
      noValidate
    >
      <FieldGroup className="gap-4">
        <Field data-invalid={Boolean(errors.password)}>
          <FieldLabel htmlFor="reset-password">新密码</FieldLabel>
          <Input
            id="reset-password"
            type="password"
            autoComplete="new-password"
            aria-invalid={Boolean(errors.password)}
            {...register('password')}
          />
          <FieldError errors={errors.password ? [errors.password] : undefined} />
        </Field>
        <Field data-invalid={Boolean(errors.confirmPassword)}>
          <FieldLabel htmlFor="reset-confirm">确认新密码</FieldLabel>
          <Input
            id="reset-confirm"
            type="password"
            autoComplete="new-password"
            aria-invalid={Boolean(errors.confirmPassword)}
            {...register('confirmPassword')}
          />
          <FieldError
            errors={
              errors.confirmPassword ? [errors.confirmPassword] : undefined
            }
          />
        </Field>
        <DialogFooter>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending && <Spinner />}
            重置密码
          </Button>
        </DialogFooter>
      </FieldGroup>
    </form>
  );
}

function UserFilterForm({
  initial,
  orgOptions,
  onApply,
  onReset,
}: {
  initial: UserFilters;
  orgOptions: { value: string; label: string }[];
  onApply: (filters: UserFilters) => void;
  onReset: () => void;
}) {
  const [filters, setFilters] = useState<UserFilters>(initial);

  return (
    <form
      className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6"
      onSubmit={event => {
        event.preventDefault();
        onApply(filters);
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="filter-username">用户名</Label>
        <Input
          id="filter-username"
          placeholder="用户名"
          value={filters.username}
          onChange={event =>
            setFilters(prev => ({ ...prev, username: event.target.value }))
          }
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="filter-email">邮箱</Label>
        <Input
          id="filter-email"
          placeholder="邮箱"
          value={filters.email}
          onChange={event =>
            setFilters(prev => ({ ...prev, email: event.target.value }))
          }
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="filter-mobile">手机号</Label>
        <Input
          id="filter-mobile"
          placeholder="手机号"
          value={filters.mobile}
          onChange={event =>
            setFilters(prev => ({ ...prev, mobile: event.target.value }))
          }
        />
      </div>
      <div className="space-y-1.5">
        <Label>性别</Label>
        <SelectControl
          value={filters.gender}
          onValueChange={value =>
            setFilters(prev => ({ ...prev, gender: value }))
          }
          options={[{ value: 'all', label: '全部' }, ...GENDER_SELECT_OPTIONS]}
        />
      </div>
      <div className="space-y-1.5">
        <Label>状态</Label>
        <SelectControl
          value={filters.disabled}
          onValueChange={value =>
            setFilters(prev => ({ ...prev, disabled: value }))
          }
          options={[
            { value: 'all', label: '全部' },
            { value: 'false', label: '启用' },
            { value: 'true', label: '禁用' },
          ]}
        />
      </div>
      <div className="space-y-1.5">
        <Label>组织</Label>
        <SelectControl
          value={filters.orgId}
          onValueChange={value =>
            setFilters(prev => ({ ...prev, orgId: value }))
          }
          options={[{ value: 'all', label: '全部组织' }, ...orgOptions]}
        />
      </div>
      <div className="flex items-end gap-2 sm:col-span-2 xl:col-span-6">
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

export function UsersPage() {
  const { searchParams, current, size, updateSearchParams } =
    useListSearchParams();
  const { can } = usePermission();
  const canCreate = can(PERMISSIONS.user.create);
  const canUpdate = can(PERMISSIONS.user.update);
  const canDelete = can(PERMISSIONS.user.delete);
  const canResetPassword = can(PERMISSIONS.user.resetPassword);
  const canStatus = can(PERMISSIONS.user.status);
  const canAssignRole = can(PERMISSIONS.user.assignRole);
  const canOperate =
    canUpdate || canDelete || canResetPassword || canStatus || canAssignRole;
  const [formDialog, setFormDialog] = useState<{
    open: boolean;
    user?: SystemUserVO;
  }>({ open: false });
  const [rolesDialog, setRolesDialog] = useState<{
    open: boolean;
    user?: SystemUserVO;
  }>({ open: false });
  const [resetDialog, setResetDialog] = useState<{
    open: boolean;
    user?: SystemUserVO;
  }>({ open: false });
  const [deleteTarget, setDeleteTarget] = useState<SystemUserVO | null>(null);

  const usernameParam = searchParams.get('username') ?? '';
  const emailParam = searchParams.get('email') ?? '';
  const mobileParam = searchParams.get('mobile') ?? '';
  const genderParam = searchParams.get('gender');
  const disabledParam = searchParams.get('disabled');
  const orgIdParam = searchParams.get('orgId');

  const appliedGender =
    GENDER_OPTIONS.some(option => option.value === genderParam)
      ? (genderParam as Gender)
      : undefined;
  const appliedDisabled =
    disabledParam === 'true' ? true : disabledParam === 'false' ? false : undefined;
  const appliedOrgId =
    orgIdParam && /^\d+$/.test(orgIdParam) ? Number(orgIdParam) : undefined;

  const query = useMemo<SystemUserQuery>(
    () => ({
      current,
      size,
      username: usernameParam.trim() || undefined,
      email: emailParam.trim() || undefined,
      mobile: mobileParam.trim() || undefined,
      gender: appliedGender,
      disabled: appliedDisabled,
      orgId: appliedOrgId,
    }),
    [current, size, usernameParam, emailParam, mobileParam, appliedGender, appliedDisabled, appliedOrgId],
  );
  const initialFilters: UserFilters = {
    username: usernameParam,
    email: emailParam,
    mobile: mobileParam,
    gender: appliedGender ?? 'all',
    disabled: appliedDisabled === undefined ? 'all' : String(appliedDisabled),
    orgId: appliedOrgId !== undefined ? String(appliedOrgId) : 'all',
  };
  const filterKey = `${usernameParam}|${emailParam}|${mobileParam}|${initialFilters.gender}|${initialFilters.disabled}|${initialFilters.orgId}`;

  const usersQuery = useQuery({
    queryKey: queryKeys.users.list(query),
    queryFn: () => userApi.page(query),
    placeholderData: keepPreviousData,
  });
  const orgsQuery = useQuery({
    queryKey: queryKeys.orgs.tree,
    queryFn: orgApi.tree,
  });

  const orgs = orgsQuery.data ?? [];
  const orgTreeOptions = buildTreeOptions(orgs, org => org.orgName ?? String(org.id));
  const orgNameMap = new Map(
    flattenTree(orgs).map(org => [org.id, org.orgName] as const),
  );

  const applyFilters = (filters: UserFilters) => {
    updateSearchParams({
      username: filters.username.trim() || undefined,
      email: filters.email.trim() || undefined,
      mobile: filters.mobile.trim() || undefined,
      gender: filters.gender === 'all' ? undefined : filters.gender,
      disabled: filters.disabled === 'all' ? undefined : filters.disabled,
      orgId: filters.orgId === 'all' ? undefined : filters.orgId,
    });
  };

  const resetFilters = () => {
    updateSearchParams({
      username: undefined,
      email: undefined,
      mobile: undefined,
      gender: undefined,
      disabled: undefined,
      orgId: undefined,
    });
  };

  const statusMutation = useMutation({
    mutationFn: (payload: { id: number; disabled: boolean }) =>
      userApi.updateStatus(payload.id, { disabled: payload.disabled }),
    onSuccess: (_, variables) => {
      toast.success(variables.disabled ? '用户已禁用' : '用户已启用');
      void queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
    },
    onError: error => toast.error('操作失败', errorMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => userApi.remove(id),
    onSuccess: () => {
      toast.success('用户已删除');
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
    },
    onError: error => toast.error('删除失败', errorMessage(error)),
  });

  const pageData = usersQuery.data;

  return (
    <div className="space-y-4">
      <PageHeader
        title="用户管理"
        description="管理平台用户账号、组织归属与角色分配"
        actions={
          canCreate ? (
            <Button onClick={() => setFormDialog({ open: true })}>
              <Plus />
              新增用户
            </Button>
          ) : undefined
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>筛选条件</CardTitle>
        </CardHeader>
        <CardContent>
          <UserFilterForm
            key={filterKey}
            initial={initialFilters}
            orgOptions={orgTreeOptions.map(option => ({
              value: String(option.value),
              label: option.label,
            }))}
            onApply={applyFilters}
            onReset={resetFilters}
          />
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          {usersQuery.isError ? (
            <QueryError
              message={usersQuery.error.message}
              onRetry={() => void usersQuery.refetch()}
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>用户名</TableHead>
                    <TableHead>邮箱</TableHead>
                    <TableHead>手机号</TableHead>
                    <TableHead>性别</TableHead>
                    <TableHead>组织</TableHead>
                    <TableHead>状态</TableHead>
                    <TableHead>创建时间</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {usersQuery.isLoading &&
                    Array.from({ length: 5 }).map((_, index) => (
                      <TableRow key={index}>
                        {Array.from({ length: 9 }).map((__, cellIndex) => (
                          <TableCell key={cellIndex}>
                            <Skeleton className="h-4 w-full min-w-12" />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  {!usersQuery.isLoading &&
                    (pageData?.records ?? []).map(user => (
                      <TableRow key={user.id}>
                        <TableCell>{user.id}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5">
                            <span className="font-medium">{user.username}</span>
                            {user.internal && (
                              <Badge variant="secondary">内置</Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>{user.email || '-'}</TableCell>
                        <TableCell>{user.mobile || '-'}</TableCell>
                        <TableCell>
                          {optionLabel(GENDER_OPTIONS, user.gender)}
                        </TableCell>
                        <TableCell>
                          {user.orgId
                            ? (orgNameMap.get(user.orgId) ?? user.orgId)
                            : '-'}
                        </TableCell>
                        <TableCell>
                          {user.disabled ? (
                            <Badge variant="destructive">禁用</Badge>
                          ) : (
                            <Badge variant="outline">启用</Badge>
                          )}
                        </TableCell>
                        <TableCell>{formatDateTime(user.createTime)}</TableCell>
                        <TableCell className="text-right">
                          {canOperate && (
                            <DropdownMenu>
                              <DropdownMenuTrigger
                                render={
                                  <Button variant="ghost" size="icon-sm" />
                                }
                                aria-label="用户操作"
                              >
                                <MoreHorizontal />
                              </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-40">
                              {canUpdate && (
                                <DropdownMenuItem
                                  onClick={() =>
                                    setFormDialog({ open: true, user })
                                  }
                                >
                                  <Pencil />
                                  编辑
                                </DropdownMenuItem>
                              )}
                              {canAssignRole && (
                                <DropdownMenuItem
                                  onClick={() =>
                                    setRolesDialog({ open: true, user })
                                  }
                                >
                                  <ShieldCheck />
                                  分配角色
                                </DropdownMenuItem>
                              )}
                              {canResetPassword && (
                                <DropdownMenuItem
                                  onClick={() =>
                                    setResetDialog({ open: true, user })
                                  }
                                >
                                  <KeyRound />
                                  重置密码
                                </DropdownMenuItem>
                              )}
                              {canStatus && (
                                <DropdownMenuItem
                                  onClick={() => {
                                    if (user.id === undefined) return;
                                    statusMutation.mutate({
                                      id: user.id,
                                      disabled: !user.disabled,
                                    });
                                  }}
                                >
                                  <Power />
                                  {user.disabled ? '启用账号' : '禁用账号'}
                                </DropdownMenuItem>
                              )}
                              {canDelete && (
                                <>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    variant="destructive"
                                    onClick={() => setDeleteTarget(user)}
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
              {!usersQuery.isLoading &&
                (pageData?.records ?? []).length === 0 && (
                  <div className="py-12 text-center text-sm text-muted-foreground">
                    暂无用户数据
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

      <UserFormDialog
        open={formDialog.open}
        onOpenChange={open =>
          setFormDialog(prev => ({ ...prev, open }))
        }
        user={formDialog.user}
        orgs={orgs}
      />

      <Dialog
        open={rolesDialog.open}
        onOpenChange={open => setRolesDialog(prev => ({ ...prev, open }))}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>分配角色</DialogTitle>
            <DialogDescription>
              为用户 {rolesDialog.user?.username} 分配角色，保存后将全量替换。
            </DialogDescription>
          </DialogHeader>
          {rolesDialog.open && rolesDialog.user?.id !== undefined && (
            <AssignRolesPanel
              userId={rolesDialog.user.id}
              onDone={() => setRolesDialog({ open: false })}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={resetDialog.open}
        onOpenChange={open => setResetDialog(prev => ({ ...prev, open }))}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>重置密码</DialogTitle>
            <DialogDescription>
              为用户 {resetDialog.user?.username} 设置新密码。
            </DialogDescription>
          </DialogHeader>
          {resetDialog.open && resetDialog.user?.id !== undefined && (
            <ResetPasswordPanel
              userId={resetDialog.user.id}
              onDone={() => setResetDialog({ open: false })}
            />
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={open => {
          if (!open) setDeleteTarget(null);
        }}
        title="删除用户"
        description={`确定删除用户 ${deleteTarget?.username ?? ''} 吗？该操作不可恢复。`}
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
