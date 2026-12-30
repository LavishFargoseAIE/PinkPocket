import { SpendStatus } from '../../types';

interface ProgressBarProps {
  percent: number;
  status: SpendStatus;
  defaultBarClass?: string;
  heightClass?: string;
  label?: string;
}

export function ProgressBar({
  percent,
  status,
  defaultBarClass = 'bg-pocket-500',
  heightClass = 'h-2.5',
  label,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, percent));

  const fillClass =
    status === 'empty'
      ? 'bg-neutral-400 dark:bg-neutral-600'
      : status === 'critical'
        ? 'bg-rose-500 dark:bg-rose-400'
        : status === 'warning'
          ? 'bg-amber-500 dark:bg-amber-400'
          : defaultBarClass;

  return (
    <div
      className={`w-full overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/[0.09] ${heightClass}`}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div
        className={`h-full w-full origin-left rounded-full transition-[transform,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${fillClass}`}
        style={{ transform: `scaleX(${clamped / 100})` }}
      />
    </div>
  );
}
