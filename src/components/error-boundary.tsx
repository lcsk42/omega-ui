import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ErrorBoundaryProps {
  children: ReactNode;
  variant?: 'page' | 'section';
}

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled application error', error, info);
  }

  private handleRetry = () => {
    this.setState({ error: null });
  };

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    const { error } = this.state;
    if (!error) {
      return this.props.children;
    }
    const isPage = this.props.variant === 'page';
    return (
      <div
        role="alert"
        className={cn(
          'flex flex-col items-center justify-center gap-4 text-center',
          isPage ? 'min-h-screen bg-background p-6' : 'min-h-96 p-6',
        )}
      >
        <div className="space-y-2">
          <h1 className="font-heading text-xl font-semibold">页面发生异常</h1>
          <p className="max-w-md text-sm text-muted-foreground">
            {error.message || '应用遇到未知错误，请重试或刷新页面。'}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button onClick={this.handleRetry}>
            <RotateCcw />
            重试
          </Button>
          <Button variant="outline" onClick={this.handleReload}>
            <RefreshCw />
            刷新页面
          </Button>
        </div>
      </div>
    );
  }
}
