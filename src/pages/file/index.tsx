import { useMemo, useRef, useState } from 'react';
import {
  keepPreviousData,
  useMutation,
  useQuery,
} from '@tanstack/react-query';
import { Download, RotateCcw, Search, Trash2, Upload } from 'lucide-react';
import { fileApi, type FileUploadParams } from '@/api/admin/file';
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
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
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
  BIZ_SOURCE_OPTIONS,
  FILE_UPLOAD_TYPE_OPTIONS,
  formatDateTime,
  formatFileSize,
  optionLabel,
} from '@/lib/format';
import { useListSearchParams } from '@/hooks/use-list-search-params';
import { usePermission } from '@/hooks/use-permission';
import { PERMISSIONS } from '@/lib/permissions';
import { queryClient } from '@/lib/query-client';
import { queryKeys } from '@/lib/query-keys';
import { errorMessage, toast } from '@/stores/toast-store';
import type { FileQuery, FileVO } from '@/types/api';

type DeleteTarget =
  | { type: 'file'; file: FileVO }
  | { type: 'batch'; batchId: string };

function FileLookupForm({
  initialMode,
  initialValue,
  onSearch,
  onReset,
}: {
  initialMode: 'id' | 'batch';
  initialValue: string;
  onSearch: (mode: 'id' | 'batch', value: string) => void;
  onReset: () => void;
}) {
  const [mode, setMode] = useState<'id' | 'batch'>(initialMode);
  const [value, setValue] = useState(initialValue);

  return (
    <Card>
      <CardHeader>
        <CardTitle>查询文件</CardTitle>
        <CardDescription>
          留空时默认按创建时间倒序分页展示最近的 10 条文件
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex gap-2">
            <Button
              type="button"
              variant={mode === 'id' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setMode('id')}
            >
              按 ID 查询
            </Button>
            <Button
              type="button"
              variant={mode === 'batch' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setMode('batch')}
            >
              按批次查询
            </Button>
          </div>
          <form
            className="flex gap-2"
            onSubmit={event => {
              event.preventDefault();
              onSearch(mode, value);
            }}
          >
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="file-lookup">
                {mode === 'id' ? '文件 ID' : '批次 ID'}
              </Label>
              <Input
                id="file-lookup"
                value={value}
                placeholder={
                  mode === 'id'
                    ? '留空查询最近文件，或输入文件 ID'
                    : '留空查询最近文件，或输入批次 ID'
                }
                onChange={event => setValue(event.target.value)}
              />
            </div>
            <div className="flex items-end gap-2">
              <Button type="submit">
                <Search />
                查询
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setValue('');
                  onReset();
                }}
              >
                <RotateCcw />
                重置
              </Button>
            </div>
          </form>
          <p className="text-xs text-muted-foreground">
            提示：按批次查询后可一次性删除整个批次的文件。
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export function FilePage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [bizSource, setBizSource] = useState('default');
  const [publicRead, setPublicRead] = useState(false);
  const [batchId, setBatchId] = useState('');
  const [customName, setCustomName] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const { searchParams, current, size, updateSearchParams } =
    useListSearchParams();
  const { can } = usePermission();
  const canList = can(PERMISSIONS.file.list);
  const canUpload = can(PERMISSIONS.file.upload);
  const canDownload = can(PERMISSIONS.file.download);
  const canDelete = can(PERMISSIONS.file.delete);
  const canOperate = canDownload || canDelete;

  const idParam = searchParams.get('id');
  const batchIdParam = searchParams.get('batchId');
  const filterId =
    idParam && /^\d+$/.test(idParam) && Number(idParam) > 0
      ? Number(idParam)
      : undefined;
  const appliedBatchId = batchIdParam?.trim() || undefined;
  const filterKey = filterId !== undefined ? `id:${filterId}` : appliedBatchId ? `batch:${appliedBatchId}` : '';

  const query = useMemo<FileQuery>(
    () => ({
      current,
      size,
      ...(filterId !== undefined ? { id: filterId } : {}),
      ...(appliedBatchId ? { batchId: appliedBatchId } : {}),
    }),
    [current, size, filterId, appliedBatchId],
  );

  const filesQuery = useQuery({
    queryKey: queryKeys.files.list(query),
    queryFn: () => fileApi.page(query),
    placeholderData: keepPreviousData,
    enabled: canList,
  });
  const pageData = filesQuery.data;
  const files = pageData?.records ?? [];
  const hasFilter = filterId !== undefined || appliedBatchId !== undefined;

  const uploadMutation = useMutation({
    mutationFn: (payload: { file: File; params: FileUploadParams }) =>
      fileApi.upload(payload.file, payload.params),
    onSuccess: file => {
      toast.success('上传成功', file.fileName || undefined);
      setSelectedFile(null);
      setCustomName('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (!hasFilter) {
        updateSearchParams({}, { resetPage: true, replace: true });
      }
      void queryClient.invalidateQueries({ queryKey: queryKeys.files.all });
    },
    onError: error => toast.error('上传失败', errorMessage(error)),
  });

  const downloadMutation = useMutation({
    mutationFn: (id: number) => fileApi.preSignedDownloadUrl(id),
    onSuccess: url => {
      if (url) {
        window.open(url, '_blank', 'noopener,noreferrer');
      } else {
        toast.error('获取下载链接失败');
      }
    },
    onError: error => toast.error('获取下载链接失败', errorMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (target: DeleteTarget) =>
      target.type === 'file'
        ? fileApi.remove(target.file.id as number)
        : fileApi.removeBatch(target.batchId),
    onSuccess: (_, target) => {
      toast.success('删除成功');
      if (target.type === 'batch') {
        updateSearchParams({ id: undefined, batchId: undefined });
      }
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.files.all });
    },
    onError: error => toast.error('删除失败', errorMessage(error)),
  });

  const handleUpload = () => {
    if (!selectedFile) {
      toast.error('请选择要上传的文件');
      return;
    }
    uploadMutation.mutate({
      file: selectedFile,
      params: {
        bizSource,
        publicRead,
        batchId: batchId.trim() || undefined,
        name: customName.trim() || undefined,
      },
    });
  };

  const handleSearch = (mode: 'id' | 'batch', rawValue: string) => {
    const value = rawValue.trim();
    if (!value) {
      updateSearchParams({ id: undefined, batchId: undefined });
      return;
    }
    if (mode === 'id') {
      const id = Number(value);
      if (!Number.isInteger(id) || id <= 0) {
        toast.error('请输入有效的文件 ID');
        return;
      }
      updateSearchParams({ id, batchId: undefined });
    } else {
      updateSearchParams({ batchId: value, id: undefined });
    }
  };

  const handleResetLookup = () => {
    updateSearchParams({ id: undefined, batchId: undefined });
  };

  return (
    <div className="space-y-4">
      <PageHeader title="文件管理" description="上传文件、查询元数据并生成下载链接" />

      {!canUpload && !canList ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            当前账号没有文件管理权限
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {canUpload && (
            <Card>
              <CardHeader>
                <CardTitle>上传文件</CardTitle>
            <CardDescription>
              文件将上传至文件服务（S3 兼容存储）
            </CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup className="gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="file-input">选择文件 *</FieldLabel>
                  <Input
                    ref={fileInputRef}
                    id="file-input"
                    type="file"
                    onChange={event =>
                      setSelectedFile(event.target.files?.[0] ?? null)
                    }
                  />
                </Field>
                <Field>
                  <FieldLabel>业务来源</FieldLabel>
                  <SelectControl
                    value={bizSource}
                    onValueChange={setBizSource}
                    options={BIZ_SOURCE_OPTIONS.map(option => ({
                      value: option.value,
                      label: option.label,
                    }))}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="file-batch">批次 ID（可选）</FieldLabel>
                  <Input
                    id="file-batch"
                    placeholder="留空自动生成"
                    value={batchId}
                    onChange={event => setBatchId(event.target.value)}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="file-name">文件名称（可选）</FieldLabel>
                  <Input
                    id="file-name"
                    placeholder="默认使用原始文件名"
                    value={customName}
                    onChange={event => setCustomName(event.target.value)}
                  />
                </Field>
              </div>
              <Field orientation="horizontal" className="w-auto">
                <Switch checked={publicRead} onCheckedChange={setPublicRead} />
                <FieldLabel>公开可读</FieldLabel>
              </Field>
              <div className="flex justify-end">
                <Button
                  type="button"
                  onClick={handleUpload}
                  disabled={uploadMutation.isPending}
                >
                  {uploadMutation.isPending ? <Spinner /> : <Upload />}
                  上传
                </Button>
              </div>
            </FieldGroup>
          </CardContent>
            </Card>
          )}

          {canList && (
            <FileLookupForm
              key={filterKey}
              initialMode={appliedBatchId ? 'batch' : 'id'}
              initialValue={
                appliedBatchId ?? (filterId !== undefined ? String(filterId) : '')
              }
              onSearch={handleSearch}
              onReset={handleResetLookup}
            />
          )}
        </div>
      )}

      {canList && (
      <Card>
        <CardHeader>
          <CardTitle>文件列表</CardTitle>
          <CardDescription>
            {hasFilter
              ? `筛选条件：${filterId !== undefined ? `文件 ID = ${filterId}` : `批次 ID = ${appliedBatchId}`}`
              : '按创建时间倒序分页展示最近的文件'}
            {pageData ? ` · 共 ${pageData.total} 个文件` : ''}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filesQuery.isError ? (
            <QueryError
              message={filesQuery.error.message}
              onRetry={() => void filesQuery.refetch()}
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>文件名</TableHead>
                    <TableHead>大小</TableHead>
                    <TableHead>类型</TableHead>
                    <TableHead>存储类型</TableHead>
                    <TableHead>业务来源</TableHead>
                    <TableHead>公开</TableHead>
                    <TableHead>批次 ID</TableHead>
                    <TableHead>创建时间</TableHead>
                    {canOperate && (
                      <TableHead className="text-right">操作</TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filesQuery.isLoading &&
                    Array.from({ length: 5 }).map((_, index) => (
                      <TableRow key={index}>
                        {Array.from({ length: canOperate ? 10 : 9 }).map((__, cellIndex) => (
                          <TableCell key={cellIndex}>
                            <Skeleton className="h-4 w-full min-w-12" />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  {!filesQuery.isLoading &&
                    files.map(file => (
                      <TableRow key={file.id}>
                        <TableCell>{file.id}</TableCell>
                        <TableCell className="max-w-56 truncate font-medium">
                          {file.fileName || '-'}
                        </TableCell>
                        <TableCell>{formatFileSize(file.fileSize)}</TableCell>
                        <TableCell>{file.fileType || '-'}</TableCell>
                        <TableCell>
                          {optionLabel(
                            FILE_UPLOAD_TYPE_OPTIONS,
                            file.fileUploadType,
                          )}
                        </TableCell>
                        <TableCell>{file.bizSource || '-'}</TableCell>
                        <TableCell>
                          {file.publicRead ? (
                            <Badge variant="outline">公开</Badge>
                          ) : (
                            <Badge variant="secondary">私有</Badge>
                          )}
                        </TableCell>
                        <TableCell className="max-w-40 truncate font-mono text-xs">
                          {file.batchId || '-'}
                        </TableCell>
                        <TableCell>{formatDateTime(file.createTime)}</TableCell>
                        {canOperate && (
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              {canDownload && (
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label="获取下载链接"
                                  disabled={
                                    downloadMutation.isPending &&
                                    downloadMutation.variables === file.id
                                  }
                                  onClick={() => {
                                    if (file.id !== undefined) {
                                      downloadMutation.mutate(file.id);
                                    }
                                  }}
                                >
                                  <Download />
                                </Button>
                              )}
                              {canDelete && (
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label="删除文件"
                                  onClick={() =>
                                    setDeleteTarget({ type: 'file', file })
                                  }
                                >
                                  <Trash2 />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
              {!filesQuery.isLoading && files.length === 0 && (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  {hasFilter ? '未找到匹配的文件' : '暂无文件'}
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
              {canDelete && appliedBatchId && files.length > 0 && (
                <div className="mt-4 flex justify-end">
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() =>
                      setDeleteTarget({
                        type: 'batch',
                        batchId: appliedBatchId,
                      })
                    }
                  >
                    <Trash2 />
                    删除整个批次
                  </Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={open => {
          if (!open) setDeleteTarget(null);
        }}
        title={deleteTarget?.type === 'batch' ? '删除整个批次' : '删除文件'}
        description={
          deleteTarget?.type === 'batch'
            ? `确定删除批次 ${deleteTarget.batchId} 下的所有文件吗？`
            : `确定删除文件 ${deleteTarget?.type === 'file' ? (deleteTarget.file.fileName ?? deleteTarget.file.id) : ''} 吗？`
        }
        confirmText="删除"
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget);
        }}
      />
    </div>
  );
}
