import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

export interface SelectControlOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface SelectControlProps {
  value: string;
  onValueChange: (value: string) => void;
  options: SelectControlOption[];
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

export function SelectControl({
  value,
  onValueChange,
  options,
  placeholder = '请选择',
  className,
  disabled,
}: SelectControlProps) {
  const items = Object.fromEntries(
    options.map(option => [option.value, option.label]),
  );

  return (
    <Select
      items={items}
      value={value}
      onValueChange={next => {
        if (next !== null && next !== undefined) {
          onValueChange(String(next));
        }
      }}
      disabled={disabled}
    >
      <SelectTrigger className={cn('w-full', className)}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map(option => (
          <SelectItem
            key={option.value}
            value={option.value}
            disabled={option.disabled}
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
