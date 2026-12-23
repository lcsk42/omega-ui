import { Link, Navigate, useNavigate } from 'react-router';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { registerAccount } from '@/api/admin/user';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { AuthLayout } from '@/layouts/auth-layout';
import { zodResolver } from '@/lib/zod-resolver';
import { useAuthStore } from '@/stores/auth-store';
import { errorMessage, toast } from '@/stores/toast-store';

const registerSchema = z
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
    password: z
      .string()
      .min(8, '密码至少 8 个字符')
      .max(255, '密码最多 255 个字符'),
    confirmPassword: z.string().min(1, '请再次输入密码'),
  })
  .refine(values => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: '两次输入的密码不一致',
  });

type RegisterForm = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const navigate = useNavigate();
  const session = useAuthStore(state => state.session);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      username: '',
      email: '',
      mobile: '',
      password: '',
      confirmPassword: '',
    },
  });

  const mutation = useMutation({
    mutationFn: registerAccount,
    onSuccess: () => {
      toast.success('注册成功', '请使用新账号登录');
      navigate('/login?registered=1', { replace: true });
    },
    onError: error => {
      toast.error('注册失败', errorMessage(error));
    },
  });

  if (session?.accessToken) {
    return <Navigate to="/dashboard" replace />;
  }

  const onSubmit = (values: RegisterForm) => {
    mutation.mutate({
      username: values.username.trim(),
      email: values.email.trim() || undefined,
      mobile: values.mobile.trim() || undefined,
      password: values.password,
    });
  };

  return (
    <AuthLayout
      title="注册账号"
      description="填写以下信息创建 Omega 账号"
      footer={
        <>
          已有账号？{' '}
          <Link
            to="/login"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            返回登录
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <FieldGroup className="gap-4">
          <Field data-invalid={Boolean(errors.username)}>
            <FieldLabel htmlFor="username">用户名</FieldLabel>
            <Input
              id="username"
              autoComplete="username"
              placeholder="请输入用户名"
              aria-invalid={Boolean(errors.username)}
              {...register('username')}
            />
            <FieldError errors={errors.username ? [errors.username] : undefined} />
          </Field>
          <Field data-invalid={Boolean(errors.email)}>
            <FieldLabel htmlFor="email">邮箱（可选）</FieldLabel>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              aria-invalid={Boolean(errors.email)}
              {...register('email')}
            />
            <FieldError errors={errors.email ? [errors.email] : undefined} />
          </Field>
          <Field data-invalid={Boolean(errors.mobile)}>
            <FieldLabel htmlFor="mobile">手机号（可选）</FieldLabel>
            <Input
              id="mobile"
              autoComplete="tel"
              placeholder="手机号"
              aria-invalid={Boolean(errors.mobile)}
              {...register('mobile')}
            />
            <FieldError errors={errors.mobile ? [errors.mobile] : undefined} />
          </Field>
          <Field data-invalid={Boolean(errors.password)}>
            <FieldLabel htmlFor="password">密码</FieldLabel>
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              placeholder="至少 8 个字符"
              aria-invalid={Boolean(errors.password)}
              {...register('password')}
            />
            <FieldError errors={errors.password ? [errors.password] : undefined} />
          </Field>
          <Field data-invalid={Boolean(errors.confirmPassword)}>
            <FieldLabel htmlFor="confirmPassword">确认密码</FieldLabel>
            <Input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              placeholder="再次输入密码"
              aria-invalid={Boolean(errors.confirmPassword)}
              {...register('confirmPassword')}
            />
            <FieldError
              errors={
                errors.confirmPassword ? [errors.confirmPassword] : undefined
              }
            />
          </Field>
          <Button type="submit" className="w-full" disabled={mutation.isPending}>
            {mutation.isPending && <Spinner />}
            {mutation.isPending ? '注册中…' : '注册'}
          </Button>
        </FieldGroup>
      </form>
    </AuthLayout>
  );
}
