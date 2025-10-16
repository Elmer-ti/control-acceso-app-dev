/**
 * Simple cache con TTL (Time To Live)
 */
interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

class SimpleCache {
  private cache: Map<string, CacheEntry<any>>;
  private defaultTTL: number;

  constructor(defaultTTL: number = 5 * 60 * 1000) { // 5 minutos por defecto
    this.cache = new Map();
    this.defaultTTL = defaultTTL;
  }

  set<T>(key: string, data: T): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
    });
  }

  get<T>(key: string, ttl?: number): T | null {
    const entry = this.cache.get(key);
    
    if (!entry) {
      return null;
    }

    const age = Date.now() - entry.timestamp;
    const maxAge = ttl || this.defaultTTL;

    if (age > maxAge) {
      this.cache.delete(key);
      return null;
    }

    return entry.data as T;
  }

  has(key: string, ttl?: number): boolean {
    return this.get(key, ttl) !== null;
  }

  delete(key: string): void {
    this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
  }

  clearExpired(ttl?: number): void {
    const maxAge = ttl || this.defaultTTL;
    const now = Date.now();

    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > maxAge) {
        this.cache.delete(key);
      }
    }
  }
}

export const dataCache = new SimpleCache();

/**
 * 🚀 OPTIMIZACIÓN: Hook mejorado para usar el cache con React
 */
// import { useState, useEffect, useCallback, useRef } from 'react'; // Comentado: imports no utilizados

export function useCachedData<T>(
  key: string,
  fetcher: () => Promise<T>,
  options: {
    ttl?: number;
    retryOnError?: boolean;
    retryCount?: number;
  } = {}
): {
  data: T | null;
  loading: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
  invalidate: () => void;
} {
  const { 
    ttl = 5 * 60 * 1000, // 5 minutos por defecto
    retryOnError = true,
    retryCount = 3
  } = options;

  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [retryAttempts, setRetryAttempts] = useState(0);
  
  // 🚀 OPTIMIZACIÓN: Ref para evitar múltiples requests simultáneas
  const requestInProgress = useRef(false);
  const cacheRef = useRef(dataCache);

  // 🚀 OPTIMIZACIÓN: Verificar caché al montar
  useEffect(() => {
    const cachedData = cacheRef.current.get<T>(key, ttl);
    if (cachedData) {
      setData(cachedData);
      setLoading(false);
    } else {
      fetchData();
    }
  }, [key, ttl]);

  const fetchData = useCallback(async () => {
    // 🚀 OPTIMIZACIÓN: Evitar requests duplicadas
    if (requestInProgress.current) {
      return;
    }

    try {
      requestInProgress.current = true;
      setLoading(true);
      setError(null);
      
      const result = await fetcher();
      
      // 🚀 OPTIMIZACIÓN: Guardar en caché
      cacheRef.current.set(key, result);
      setData(result);
      setRetryAttempts(0);
    } catch (err) {
      const error = err as Error;
      setError(error);
      
      // 🚀 OPTIMIZACIÓN: Retry automático en caso de error
      if (retryOnError && retryAttempts < retryCount) {
        setRetryAttempts(prev => prev + 1);
        setTimeout(() => {
          fetchData();
        }, 1000 * Math.pow(2, retryAttempts)); // Exponential backoff
      }
    } finally {
      setLoading(false);
      requestInProgress.current = false;
    }
  }, [key, fetcher, ttl, retryOnError, retryAttempts, retryCount]);

  const invalidate = useCallback(() => {
    cacheRef.current.delete(key);
    setData(null);
    setError(null);
    setRetryAttempts(0);
  }, [key]);

  return {
    data,
    loading,
    error,
    refresh: fetchData,
    invalidate,
  };
}

