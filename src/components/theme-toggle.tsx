import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useThemeStore } from '@/stores/theme-store';

export function ThemeToggle() {
  const theme = useThemeStore(state => state.theme);
  const toggle = useThemeStore(state => state.toggle);

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={theme === 'dark' ? '切换到浅色模式' : '切换到深色模式'}
      onClick={toggle}
    >
      {theme === 'dark' ? <Sun /> : <Moon />}
    </Button>
  );
}
