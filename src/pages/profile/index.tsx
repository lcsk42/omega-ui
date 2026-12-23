import { useMutation, useQuery } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { userApi } from '@/api/admin/user';
import { PageHeader } from '@/components/page-header';
import { QueryError } from '@/components/query-state';
import { SelectControl } from '@/components/select-control';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { GENDER_OPTIONS } from '@/lib/format';
import { queryClient } from '@/lib/query-client';
import { queryKeys } from '@/lib/query-keys';
import { zodResolver } from '@/lib/zod-resolver';
import { errorMessage, toast } from '@/stores/toast-store';
import type { SystemUserVO } from '@/types/api';

const profileSchema = z.object({
  username: z.string().trim().max(50, '用户名最多 50 个字符'),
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
  gender: z.enum(['M', 'F', 'O', 'U', '']),
  avatar: z.string().trim().max(255, '头像地址最多 255 个字符'),
});

type ProfileForm = z.infer<typeof profileSchema>;

const passwordSchema = z
  .object({
    oldPassword: z.string().min(1, '请输入当前密码'),
    newPassword: z
      .string()
      .min(8, '新密码至少 8 个字符')
      .max(255, '新密码最多 255 个字符'),
    confirmPassword: z.string().min(1, '请再次输入新密码'),
  })
  .refine(values => values.newPassword === values.confirmPassword, {
    path: ['confirmPassword'],
    message: '两次输入的新密码不一致',
  });

type PasswordForm = z.infer<typeof passwordSchema>;

function ProfileFormCard({ user }: { user: SystemUserVO }) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      username: user.username ?? '',
      email: user.email ?? '',
      mobile: user.mobile ?? '',
      gender: user.gender ?? '',
      avatar: user.avatar ?? '',
    },
  });

  const mutation = useMutation({
    mutationFn: userApi.updateMe,
    onSuccess: () => {
      toast.success('保存成功', '个人资料已更新');
      void queryClient.invalidateQueries({ queryKey: queryKeys.me });
    },
    onError: error => toast.error('保存失败', errorMessage(error)),
  });

  const onSubmit = (values: ProfileForm) => {
    mutation.mutate({
      username: values.username.trim() || undefined,
      email: values.email.trim() || undefined,
      mobile: values.mobile.trim() || undefined,
      gender: values.gender || undefined,
      avatar: values.avatar.trim() || undefined,
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>基本资料</CardTitle>
        <CardDescription>修改当前登录账号的个人信息</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <FieldGroup className="gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={Boolean(errors.username)}>
                <FieldLabel htmlFor="profile-username">用户名</FieldLabel>
                <Input
                  id="profile-username"
                  aria-invalid={Boolean(errors.username)}
                  {...register('username')}
                />
                <FieldError
                  errors={errors.username ? [errors.username] : undefined}
                />
              </Field>
              <Field>
                <FieldLabel>性别</FieldLabel>
                <Controller
                  control={control}
                  name="gender"
                  render={({ field }) => (
                    <SelectControl
                      value={field.value || 'U'}
                      onValueChange={value => field.onChange(value)}
                      options={GENDER_OPTIONS.map(option => ({
                        value: option.value,
                        label: option.label,
                      }))}
                    />
                  )}
                />
              </Field>
              <Field data-invalid={Boolean(errors.email)}>
                <FieldLabel htmlFor="profile-email">邮箱</FieldLabel>
                <Input
                  id="profile-email"
                  type="email"
                  aria-invalid={Boolean(errors.email)}
                  {...register('email')}
                />
                <FieldError errors={errors.email ? [errors.email] : undefined} />
              </Field>
              <Field data-invalid={Boolean(errors.mobile)}>
                <FieldLabel htmlFor="profile-mobile">手机号</FieldLabel>
                <Input
                  id="profile-mobile"
                  aria-invalid={Boolean(errors.mobile)}
                  {...register('mobile')}
                />
                <FieldError
                  errors={errors.mobile ? [errors.mobile] : undefined}
                />
              </Field>
            </div>
            <Field data-invalid={Boolean(errors.avatar)}>
              <FieldLabel htmlFor="profile-avatar">头像地址</FieldLabel>
              <Input
                id="profile-avatar"
                placeholder="https://…"
                aria-invalid={Boolean(errors.avatar)}
                {...register('avatar')}
              />
              <FieldError errors={errors.avatar ? [errors.avatar] : undefined} />
            </Field>
            <div className="flex justify-end">
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending && <Spinner />}
                保存修改
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}

function PasswordCard() {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { oldPassword: '', newPassword: '', confirmPassword: '' },
  });

  const mutation = useMutation({
    mutationFn: userApi.changePassword,
    onSuccess: () => {
      toast.success('密码已修改', '下次登录请使用新密码');
      reset();
    },
    onError: error => toast.error('修改失败', errorMessage(error)),
  });

  const onSubmit = (values: PasswordForm) => {
    mutation.mutate({
      oldPassword: values.oldPassword,
      newPassword: values.newPassword,
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>修改密码</CardTitle>
        <CardDescription>为保障账号安全，建议定期更换密码</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <FieldGroup className="gap-4">
            <Field data-invalid={Boolean(errors.oldPassword)}>
              <FieldLabel htmlFor="old-password">当前密码</FieldLabel>
              <Input
                id="old-password"
                type="password"
                autoComplete="current-password"
                aria-invalid={Boolean(errors.oldPassword)}
                {...register('oldPassword')}
              />
              <FieldError
                errors={errors.oldPassword ? [errors.oldPassword] : undefined}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={Boolean(errors.newPassword)}>
                <FieldLabel htmlFor="new-password">新密码</FieldLabel>
                <Input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  aria-invalid={Boolean(errors.newPassword)}
                  {...register('newPassword')}
                />
                <FieldError
                  errors={errors.newPassword ? [errors.newPassword] : undefined}
                />
              </Field>
              <Field data-invalid={Boolean(errors.confirmPassword)}>
                <FieldLabel htmlFor="confirm-password">确认新密码</FieldLabel>
                <Input
                  id="confirm-password"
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
            </div>
            <div className="flex justify-end">
              <Button
                type="submit"
                variant="outline"
                disabled={mutation.isPending}
              >
                {mutation.isPending && <Spinner />}
                更新密码
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}

export function ProfilePage() {
  const meQuery = useQuery({ queryKey: queryKeys.me, queryFn: userApi.me });

  return (
    <div className="space-y-6">
      <PageHeader title="个人中心" description="管理你的个人资料与登录密码" />
      {meQuery.isLoading && (
        <div className="space-y-3">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      )}
      {meQuery.isError && (
        <QueryError
          message={meQuery.error.message}
          onRetry={() => void meQuery.refetch()}
        />
      )}
      {meQuery.data && (
        <div className="grid gap-6 xl:grid-cols-2">
          <ProfileFormCard user={meQuery.data} />
          <PasswordCard />
        </div>
      )}
    </div>
  );
}
