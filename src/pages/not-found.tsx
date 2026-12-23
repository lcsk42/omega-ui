import { Link } from 'react-router';
import { Button } from '@/components/ui/button';

export function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
      <p className="font-heading text-5xl font-bold text-muted-foreground/40">404</p>
      <h1 className="text-lg font-medium">页面不存在</h1>
      <p className="text-sm text-muted-foreground">
        你访问的页面不存在或已被移除。
      </p>
      <Button
        variant="outline"
        nativeButton={false}
        render={<Link to="/dashboard" />}
      >
        返回工作台
      </Button>
    </div>
  );
}
