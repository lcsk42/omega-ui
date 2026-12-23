import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToastStore } from '@/stores/toast-store';

const icons = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
};

export function Toaster() {
  const toasts = useToastStore(state => state.toasts);
  const dismiss = useToastStore(state => state.dismiss);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed top-4 right-4 z-[100] flex w-full max-w-sm flex-col gap-2"
    >
      {toasts.map(item => {
        const Icon = icons[item.variant];
        return (
          <div
            key={item.id}
            role="status"
            className={cn(
              'pointer-events-auto flex items-start gap-2.5 rounded-lg border bg-popover p-3 text-sm text-popover-foreground shadow-lg animate-in fade-in slide-in-from-top-2',
              item.variant === 'error' && 'border-destructive/40',
            )}
          >
            <Icon
              className={cn(
                'mt-0.5 size-4 shrink-0',
                item.variant === 'success' && 'text-emerald-600',
                item.variant === 'error' && 'text-destructive',
                item.variant === 'info' && 'text-muted-foreground',
              )}
            />
            <div className="flex-1 space-y-0.5">
              <p className="font-medium">{item.title}</p>
              {item.description && (
                <p className="text-muted-foreground">{item.description}</p>
              )}
            </div>
            <button
              type="button"
              aria-label="关闭提示"
              className="rounded p-0.5 text-muted-foreground transition-colors hover:text-foreground"
              onClick={() => dismiss(item.id)}
            >
              <X className="size-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
