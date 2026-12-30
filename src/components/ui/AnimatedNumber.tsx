import { memo } from 'react';
import { formatINR } from '../../utils/currency';

interface AnimatedNumberProps {
  value: number;
  className?: string;
  showDecimals?: boolean;
  prefix?: string;
}

export const AnimatedNumber = memo(function AnimatedNumber({
  value,
  className = '',
  showDecimals = false,
  prefix = '',
}: AnimatedNumberProps) {
  return (
    <span className={`tabular-nums ${className}`}>
      {prefix}
      {formatINR(value, showDecimals)}
    </span>
  );
});
