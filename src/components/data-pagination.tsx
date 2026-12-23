import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SelectControl } from '@/components/select-control';

interface DataPaginationProps {
  current: number;
  size: number;
  total: number;
  onPageChange: (page: number) => void;
  onSizeChange?: (size: number) => void;
}

const SIZE_OPTIONS = ['10', '20', '50', '100'].map(value => ({
  value,
  label: `${value} 条/页`,
}));

export function DataPagination({
  current,
  size,
  total,
  onPageChange,
  onSizeChange,
}: DataPaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / size));

  return (
    <div className="flex flex-col gap-2 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <span>共 {total} 条</span>
        {onSizeChange && (
          <SelectControl
            className="w-28"
            value={String(size)}
            onValueChange={value => onSizeChange(Number(value))}
            options={SIZE_OPTIONS}
          />
        )}
      </div>
      <div className="flex items-center gap-2">
        <span>
          第 {current} / {totalPages} 页
        </span>
        <Button
          variant="outline"
          size="icon-sm"
          aria-label="上一页"
          disabled={current <= 1}
          onClick={() => onPageChange(current - 1)}
        >
          <ChevronLeft />
        </Button>
        <Button
          variant="outline"
          size="icon-sm"
          aria-label="下一页"
          disabled={current >= totalPages}
          onClick={() => onPageChange(current + 1)}
        >
          <ChevronRight />
        </Button>
      </div>
    </div>
  );
}
