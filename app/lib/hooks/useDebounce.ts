import { useDebounce } from '@/app/lib/hooks/useDebounce';
// import { useState, useEffect, useRef, useCallback } from 'react'; // Comentado: imports no utilizados

/**
 * 🚀 OPTIMIZACIÓN: Hook mejorado para debouncing de valores
 * @param value - Valor a debounce
 * @param delay - Delay en ms (default: 500ms)
 * @param options - Opciones adicionales
 */
export function useDebounce<T>(
  value: T, 
  delay: number = 500,
  options: {
    leading?: boolean;
    trailing?: boolean;
    maxWait?: number;
  } = {}
): T {
  const { leading = false, trailing = true, maxWait } = options;
  
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const maxTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastCallTime = useRef<number>(0);
  const lastInvokeTime = useRef<number>(0);

  const invoke = useCallback((val: T) => {
    setDebouncedValue(val);
    lastInvokeTime.current = Date.now();
  }, []);

  const cancel = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (maxTimeoutRef.current) {
      clearTimeout(maxTimeoutRef.current);
      maxTimeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    const now = Date.now();
    const isInvoking = leading && lastCallTime.current === 0;
    const timeSinceLastInvoke = now - lastInvokeTime.current;

    lastCallTime.current = now;

    if (isInvoking) {
      invoke(value);
      return;
    }

    cancel();

    if (maxWait && timeSinceLastInvoke >= maxWait && trailing) {
      invoke(value);
      return;
    }

    if (trailing) {
      timeoutRef.current = setTimeout(() => {
        invoke(value);
      }, delay);
    }

    return cancel;
  }, [value, delay, leading, trailing, maxWait, invoke, cancel]);

  // 🚀 OPTIMIZACIÓN: Cleanup al desmontar
  useEffect(() => {
    return cancel;
  }, [cancel]);

  return debouncedValue;
}

/**
 * 🚀 OPTIMIZACIÓN: Hook especializado para búsquedas
 */
export function useSearchDebounce<T>(
  value: T,
  delay: number = 300
): T {
  return useDebounce(value, delay, {
    leading: false,
    trailing: true,
    maxWait: 1000 // Máximo 1 segundo de espera
  });
}

/**
 * 🚀 OPTIMIZACIÓN: Hook para debounce inmediato (leading edge)
 */
export function useImmediateDebounce<T>(
  value: T,
  delay: number = 500
): T {
  return useDebounce(value, delay, {
    leading: true,
    trailing: false
  });
}

