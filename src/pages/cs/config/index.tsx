import { useMutation, useQuery } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { csApi } from '@/api/cs';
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
import { Switch } from '@/components/ui/switch';
import { usePermission } from '@/hooks/use-permission';
import { CONNECT_RULE_OPTIONS, formatDateTime } from '@/lib/format';
import { PERMISSIONS } from '@/lib/permissions';
import { queryClient } from '@/lib/query-client';
import { queryKeys } from '@/lib/query-keys';
import { zodResolver } from '@/lib/zod-resolver';
import { errorMessage, toast } from '@/stores/toast-store';
import type { ChatConfigDTO, ChatConfigVO, ConnectRule } from '@/types/api';

const configSchema = z
  .object({
    connectRule: z.enum(['1', '2', '3']),
    autoInvitation: z.boolean(),
    autoInvitationWaitingTime: z
      .number()
      .int('请输入整数')
      .min(0, '不能小于 0')
      .max(86400, '不能大于 86400'),
    comfort: z.boolean(),
    comfortTimeoutSecond: z
      .number()
      .int('请输入整数')
      .min(0, '不能小于 0')
      .max(86400, '不能大于 86400'),
    comfortMultiple: z.boolean(),
    comfortRandom: z.boolean(),
    timeoutCloseAndPrompt: z.boolean(),
    closeSecond: z
      .number()
      .int('请输入整数')
      .min(0, '不能小于 0')
      .max(86400, '不能大于 86400'),
    promptSecond: z
      .number()
      .int('请输入整数')
      .min(0, '不能小于 0')
      .max(86400, '不能大于 86400'),
    leaveClose: z.boolean(),
    leaveSecond: z
      .number()
      .int('请输入整数')
      .min(0, '不能小于 0')
      .max(86400, '不能大于 86400'),
  })
  .refine(values => values.promptSecond <= values.closeSecond, {
    path: ['promptSecond'],
    message: '提示时间不能大于关闭时间',
  });

type ConfigFormValues = z.infer<typeof configSchema>;

function SwitchField({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <Field orientation="horizontal" className="w-auto">
      <Switch checked={checked} onCheckedChange={onChange} />
      <FieldLabel>{label}</FieldLabel>
    </Field>
  );
}

function ChatConfigForm({ config }: { config: ChatConfigVO }) {
  const { can } = usePermission();
  const canUpdate = can(PERMISSIONS.cs.configUpdate);
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<ConfigFormValues>({
    resolver: zodResolver(configSchema),
    defaultValues: {
      connectRule: String(config.connectRule ?? 1) as '1' | '2' | '3',
      autoInvitation: config.autoInvitation ?? false,
      autoInvitationWaitingTime: config.autoInvitationWaitingTime ?? 0,
      comfort: config.comfort ?? false,
      comfortTimeoutSecond: config.comfortTimeoutSecond ?? 0,
      comfortMultiple: config.comfortMultiple ?? false,
      comfortRandom: config.comfortRandom ?? false,
      timeoutCloseAndPrompt: config.timeoutCloseAndPrompt ?? false,
      closeSecond: config.closeSecond ?? 0,
      promptSecond: config.promptSecond ?? 0,
      leaveClose: config.leaveClose ?? false,
      leaveSecond: config.leaveSecond ?? 0,
    },
  });

  const mutation = useMutation({
    mutationFn: csApi.updateConfig,
    onSuccess: data => {
      toast.success('客服配置已保存');
      void queryClient.invalidateQueries({ queryKey: queryKeys.cs.config });
      if (data) queryClient.setQueryData(queryKeys.cs.config, data);
    },
    onError: error => toast.error('保存失败', errorMessage(error)),
  });

  const onSubmit = (values: ConfigFormValues) => {
    if (!canUpdate) {
      toast.error('没有权限', '当前账号无修改客服配置权限');
      return;
    }
    const payload: ChatConfigDTO = {
      connectRule: Number(values.connectRule) as ConnectRule,
      autoInvitation: values.autoInvitation,
      autoInvitationWaitingTime: values.autoInvitationWaitingTime,
      comfort: values.comfort,
      comfortTimeoutSecond: values.comfortTimeoutSecond,
      comfortMultiple: values.comfortMultiple,
      comfortRandom: values.comfortRandom,
      timeoutCloseAndPrompt: values.timeoutCloseAndPrompt,
      closeSecond: values.closeSecond,
      promptSecond: values.promptSecond,
      leaveClose: values.leaveClose,
      leaveSecond: values.leaveSecond,
    };
    mutation.mutate(payload);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <FieldGroup className="gap-6">
        <Card>
          <CardHeader>
            <CardTitle>会话接入</CardTitle>
            <CardDescription>配置访客接入人工或 AI 客服的规则</CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup className="gap-4">
              <Field>
                <FieldLabel>接入规则</FieldLabel>
                <Controller
                  control={control}
                  name="connectRule"
                  render={({ field }) => (
                    <SelectControl
                      value={field.value}
                      onValueChange={value => field.onChange(value)}
                      options={CONNECT_RULE_OPTIONS.map(option => ({
                        value: String(option.value),
                        label: option.label,
                      }))}
                    />
                  )}
                />
              </Field>
              <Controller
                control={control}
                name="autoInvitation"
                render={({ field }) => (
                  <SwitchField
                    label="自动邀请（访客停留指定时长后自动弹出客服聊天框）"
                    checked={field.value}
                    onChange={value => field.onChange(value)}
                  />
                )}
              />
              <Field data-invalid={Boolean(errors.autoInvitationWaitingTime)}>
                <FieldLabel htmlFor="auto-invitation-wait">
                  自动邀请等待时长（秒）
                </FieldLabel>
                <Input
                  id="auto-invitation-wait"
                  type="number"
                  min={0}
                  max={86400}
                  aria-invalid={Boolean(errors.autoInvitationWaitingTime)}
                  {...register('autoInvitationWaitingTime', {
                    valueAsNumber: true,
                  })}
                />
                <FieldError
                  errors={
                    errors.autoInvitationWaitingTime
                      ? [errors.autoInvitationWaitingTime]
                      : undefined
                  }
                />
              </Field>
            </FieldGroup>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>超时安抚</CardTitle>
            <CardDescription>客服超时未回复时的安抚语发送策略</CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup className="gap-4">
              <div className="flex flex-wrap gap-6">
                <Controller
                  control={control}
                  name="comfort"
                  render={({ field }) => (
                    <SwitchField
                      label="启用超时安抚语"
                      checked={field.value}
                      onChange={value => field.onChange(value)}
                    />
                  )}
                />
                <Controller
                  control={control}
                  name="comfortMultiple"
                  render={({ field }) => (
                    <SwitchField
                      label="允许多次安抚"
                      checked={field.value}
                      onChange={value => field.onChange(value)}
                    />
                  )}
                />
                <Controller
                  control={control}
                  name="comfortRandom"
                  render={({ field }) => (
                    <SwitchField
                      label="顺序发送安抚语"
                      checked={field.value}
                      onChange={value => field.onChange(value)}
                    />
                  )}
                />
              </div>
              <Field data-invalid={Boolean(errors.comfortTimeoutSecond)}>
                <FieldLabel htmlFor="comfort-timeout">
                  安抚语超时规则（秒）
                </FieldLabel>
                <Input
                  id="comfort-timeout"
                  type="number"
                  min={0}
                  max={86400}
                  aria-invalid={Boolean(errors.comfortTimeoutSecond)}
                  {...register('comfortTimeoutSecond', { valueAsNumber: true })}
                />
                <FieldError
                  errors={
                    errors.comfortTimeoutSecond
                      ? [errors.comfortTimeoutSecond]
                      : undefined
                  }
                />
              </Field>
            </FieldGroup>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>会话关闭</CardTitle>
            <CardDescription>会话超时与访客离开时的关闭规则</CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup className="gap-4">
              <div className="flex flex-wrap gap-6">
                <Controller
                  control={control}
                  name="timeoutCloseAndPrompt"
                  render={({ field }) => (
                    <SwitchField
                      label="会话超时关闭并提示"
                      checked={field.value}
                      onChange={value => field.onChange(value)}
                    />
                  )}
                />
                <Controller
                  control={control}
                  name="leaveClose"
                  render={({ field }) => (
                    <SwitchField
                      label="访客离开页面超时关闭"
                      checked={field.value}
                      onChange={value => field.onChange(value)}
                    />
                  )}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field data-invalid={Boolean(errors.closeSecond)}>
                  <FieldLabel htmlFor="close-second">
                    关闭规则（来访客无消息超过 xx 秒自动关闭）
                  </FieldLabel>
                  <Input
                    id="close-second"
                    type="number"
                    min={0}
                    max={86400}
                    aria-invalid={Boolean(errors.closeSecond)}
                    {...register('closeSecond', { valueAsNumber: true })}
                  />
                  <FieldError
                    errors={errors.closeSecond ? [errors.closeSecond] : undefined}
                  />
                </Field>
                <Field data-invalid={Boolean(errors.promptSecond)}>
                  <FieldLabel htmlFor="prompt-second">
                    即将关闭提示时间（关闭前 xx 秒）
                  </FieldLabel>
                  <Input
                    id="prompt-second"
                    type="number"
                    min={0}
                    max={86400}
                    aria-invalid={Boolean(errors.promptSecond)}
                    {...register('promptSecond', { valueAsNumber: true })}
                  />
                  <FieldError
                    errors={errors.promptSecond ? [errors.promptSecond] : undefined}
                  />
                </Field>
                <Field data-invalid={Boolean(errors.leaveSecond)}>
                  <FieldLabel htmlFor="leave-second">
                    离开关闭时长（访客离开网页超过 xx 秒）
                  </FieldLabel>
                  <Input
                    id="leave-second"
                    type="number"
                    min={0}
                    max={86400}
                    aria-invalid={Boolean(errors.leaveSecond)}
                    {...register('leaveSecond', { valueAsNumber: true })}
                  />
                  <FieldError
                    errors={errors.leaveSecond ? [errors.leaveSecond] : undefined}
                  />
                </Field>
              </div>
            </FieldGroup>
          </CardContent>
        </Card>

        <div className="flex items-center justify-between gap-4">
          <p className="text-xs text-muted-foreground">
            最后更新：{formatDateTime(config.updateTime)}
          </p>
          {canUpdate ? (
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending && <Spinner />}
              保存配置
            </Button>
          ) : (
            <p className="text-sm text-muted-foreground">
              当前账号无修改客服配置权限
            </p>
          )}
        </div>
      </FieldGroup>
    </form>
  );
}

export function CsConfigPage() {
  const configQuery = useQuery({
    queryKey: queryKeys.cs.config,
    queryFn: csApi.getConfig,
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="客服配置"
        description="配置在线客服的接入规则、安抚语与自动关闭策略"
      />
      {configQuery.isLoading && (
        <div className="space-y-4">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      )}
      {configQuery.isError && (
        <QueryError
          message={configQuery.error.message}
          onRetry={() => void configQuery.refetch()}
        />
      )}
      {configQuery.data && (
        <ChatConfigForm
          key={configQuery.data.updateTime ?? 'config'}
          config={configQuery.data}
        />
      )}
    </div>
  );
}
