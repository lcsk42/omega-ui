import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function QueryError({
  message,
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-3 py-12 text-sm text-muted-foreground">
      <p>{message || '加载失败，请稍后重试'}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw />
          重试
        </Button>
      )}
    </div>
  );
}
