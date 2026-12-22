import type { SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';

export type SelectSize = 'default' | 'compact' | 'header';

interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  variant?: SelectSize;
  fullWidth?: boolean;
  wrapperClassName?: string;
}

export function Select({
  variant = 'default',
  fullWidth = true,
  wrapperClassName = '',
  className = '',
  children,
  ...rest
}: SelectProps) {
  const wrapClass = [
    'ui-select-wrap',
    !fullWidth || variant === 'header' ? 'ui-select-wrap--auto' : '',
    wrapperClassName,
  ]
    .filter(Boolean)
    .join(' ');

  const selectClass = [
    'ui-select',
    variant === 'compact' ? 'ui-select--compact' : '',
    variant === 'header' ? 'ui-select--header' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const chevronClass = [
    'ui-select-chevron',
    variant === 'compact' ? 'ui-select-chevron--compact' : '',
    variant === 'header' ? 'ui-select-chevron--header' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={wrapClass}>
      <select className={selectClass} {...rest}>
        {children}
      </select>
      <ChevronDown className={chevronClass} aria-hidden="true" />
    </div>
  );
}
