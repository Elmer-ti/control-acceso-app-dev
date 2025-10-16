/**
 * Hook para sincronización en tiempo real con Supabase
 * Maneja suscripciones, reconexión automática y limpieza
 */

import { useRealtimeSync } from '@/app/lib/hooks/useRealtimeSync';
// import { useEffect, useRef, useState, useCallback } from 'react'; // Comentado: imports no utilizados
// import { supabaseUsersService } from '@/app/services/supabase-users.service'; // Comentado: imports no utilizados

interface RealtimeSyncOptions {
  enabled?: boolean;
  onDataChange?: (payload: any) => void;
  onConnectionChange?: (connected: boolean) => void;
  onError?: (error: any) => void;
}

interface RealtimeSyncState {
  connected: boolean;
  error: string | null;
  lastSync: Date | null;
}

export function useRealtimeSync(options: RealtimeSyncOptions = {}) {
  const {
    enabled = true,
    onDataChange,
    onConnectionChange,
    onError
  } = options;

  const [state, setState] = useState<RealtimeSyncState>({
    connected: false,
    error: null,
    lastSync: null
  });

  const subscriptionRef = useRef<any>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 5;
  const reconnectDelay = 1000; // 1 segundo

  const connect = useCallback(() => {
    if (!enabled || subscriptionRef.current) return;

    try {
      const subscription = supabaseUsersService.subscribeToUsers((payload) => {
        setState(prev => ({
          ...prev,
          lastSync: new Date(),
          error: null
        }));

        onDataChange?.(payload);
      });

      subscriptionRef.current = subscription;

      setState(prev => ({
        ...prev,
        connected: true,
        error: null
      }));

      onConnectionChange?.(true);
      reconnectAttempts.current = 0;

    } catch (error) {
      console.error('Error conectando tiempo real:', error);
      setState(prev => ({
        ...prev,
        connected: false,
        error: 'Error al conectar tiempo real'
      }));

      onError?.(error);
      onConnectionChange?.(false);

      // Intentar reconectar
      if (reconnectAttempts.current < maxReconnectAttempts) {
        reconnectAttempts.current++;
        reconnectTimeoutRef.current = setTimeout(() => {
          connect();
        }, reconnectDelay * reconnectAttempts.current);
      }
    }
  }, [enabled, onDataChange, onConnectionChange, onError]);

  const disconnect = useCallback(() => {
    if (subscriptionRef.current) {
      subscriptionRef.current.unsubscribe();
      subscriptionRef.current = null;
    }

    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    setState(prev => ({
      ...prev,
      connected: false
    }));

    onConnectionChange?.(false);
  }, [onConnectionChange]);

  const reconnect = useCallback(() => {
    disconnect();
    reconnectAttempts.current = 0;
    connect();
  }, [disconnect, connect]);

  // Conectar cuando se habilite
  useEffect(() => {
    if (enabled) {
      connect();
    } else {
      disconnect();
    }

    return () => {
      disconnect();
    };
  }, [enabled, connect, disconnect]);

  // Limpieza al desmontar
  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    ...state,
    connect,
    disconnect,
    reconnect
  };
}

