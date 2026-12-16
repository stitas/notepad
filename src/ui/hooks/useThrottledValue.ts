import { useEffect, useRef, useState } from 'react';

/**
 * Follows `value`, but changes at most once per `delayMs`. Unlike a debounce,
 * it keeps updating while the value changes nonstop, e.g. during fast typing.
 */
export function useThrottledValue<T>(value: T, delayMs: number): T {
  const [throttled, setThrottled] = useState(value);
  const latest = useRef(value);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    latest.current = value;
    // A running timer picks up the new value when it fires.
    timer.current ??= setTimeout(() => {
      timer.current = undefined;
      setThrottled(latest.current);
    }, delayMs);
  }, [value, delayMs]);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      timer.current = undefined;
    },
    [],
  );

  return throttled;
}
