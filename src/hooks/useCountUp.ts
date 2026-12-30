import { useEffect, useRef, useState } from 'react';

/**
 * Smoothly animates a number toward `target` using cubic ease-out.
 * Keeps initial render snappy (no delay on first mount).
 */
export function useCountUp(target: number, duration = 420): number {
  const [displayValue, setDisplayValue] = useState(target);
  const fromRef = useRef(target);
  const frameRef = useRef<number | null>(null);
  const hasMounted = useRef(false);

  useEffect(() => {
    if (!hasMounted.current) {
      hasMounted.current = true;
      setDisplayValue(target);
      fromRef.current = target;
      return;
    }

    const from = fromRef.current;
    if (Math.abs(target - from) < 0.01) {
      setDisplayValue(target);
      fromRef.current = target;
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplayValue(target);
      fromRef.current = target;
      return;
    }

    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = from + (target - from) * eased;
      setDisplayValue(current);

      if (progress < 1) {
        frameRef.current = requestAnimationFrame(tick);
      } else {
        setDisplayValue(target);
        fromRef.current = target;
      }
    };

    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
    }
    frameRef.current = requestAnimationFrame(tick);

    return () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, [target, duration]);

  return displayValue;
}
