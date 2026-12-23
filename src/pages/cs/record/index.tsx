import { useMemo } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { csApi } from '@/api/cs';
import { DataPagination } from '@/components/data-pagination';
import { PageHeader } from '@/components/page-header';
import { QueryError } from '@/components/query-state';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useListSearchParams } from '@/hooks/use-list-search-params';
import { usePermission } from '@/hooks/use-permission';
import { formatDateTime } from '@/lib/format';
import { PERMISSIONS } from '@/lib/permissions';
import { queryKeys } from '@/lib/query-keys';
import type { PageParams } from '@/types/api';

export function CsRecordsPage() {
  const { current, size, updateSearchParams } = useListSearchParams();
  const { can } = usePermission();
  const canList = can(PERMISSIONS.cs.recordList);
  const query = useMemo<PageParams>(() => ({ current, size }), [current, size]);
  const recordsQuery = useQuery({
    queryKey: queryKeys.cs.records(query),
    queryFn: () => csApi.recordPage(query),
    placeholderData: keepPreviousData,
    enabled: canList,
  });

  const pageData = recordsQuery.data;

  if (!canList) {
    return (
      <div className="space-y-4">
        <PageHeader title="留言记录" description="查看访客提交的留言信息" />
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            当前账号没有查看留言记录的权限
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader title="留言记录" description="查看访客提交的留言信息" />
      <Card>
        <CardContent>
          {recordsQuery.isError ? (
            <QueryError
              message={recordsQuery.error.message}
              onRetry={() => void recordsQuery.refetch()}
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>用户名</TableHead>
                    <TableHead>手机号</TableHead>
                    <TableHead>邮箱</TableHead>
                    <TableHead>留言内容</TableHead>
                    <TableHead>创建时间</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recordsQuery.isLoading &&
                    Array.from({ length: 5 }).map((_, index) => (
                      <TableRow key={index}>
                        {Array.from({ length: 6 }).map((__, cellIndex) => (
                          <TableCell key={cellIndex}>
                            <Skeleton className="h-4 w-full min-w-12" />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  {!recordsQuery.isLoading &&
                    (pageData?.records ?? []).map(record => (
                      <TableRow key={record.id}>
                        <TableCell>{record.id}</TableCell>
                        <TableCell>{record.username || '-'}</TableCell>
                        <TableCell>{record.mobile || '-'}</TableCell>
                        <TableCell>{record.email || '-'}</TableCell>
                        <TableCell className="max-w-96 whitespace-normal">
                          <p className="line-clamp-2" title={record.content}>
                            {record.content || '-'}
                          </p>
                        </TableCell>
                        <TableCell>{formatDateTime(record.createTime)}</TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
              {!recordsQuery.isLoading &&
                (pageData?.records ?? []).length === 0 && (
                  <div className="py-12 text-center text-sm text-muted-foreground">
                    暂无留言记录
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
    </div>
  );
}
