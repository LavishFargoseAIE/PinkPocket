import { useCountUp } from '../../hooks/useCountUp';
import { formatINR } from '../../utils/currency';

interface AnimatedNumberProps {
  value: number;
  className?: string;
  showDecimals?: boolean;
  prefix?: string;
}

export function AnimatedNumber({
  value,
  className = '',
  showDecimals = false,
  prefix = '',
}: AnimatedNumberProps) {
  const animated = useCountUp(value);
  return (
    <span className={`tabular-nums ${className}`}>
      {prefix}
      {formatINR(animated, showDecimals)}
    </span>
  );
}
