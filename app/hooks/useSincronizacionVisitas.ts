import { useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '@/app/lib/supabase';
import { Visita } from '@/app/services/visitas.service';

interface UseSincronizacionVisitasProps {
  token: string;
  onVisitasChange?: (visitas: Visita[]) => void;
  onNewVisita?: (visita: Visita) => void;
  onVisitaUpdate?: (visita: Visita) => void;
  onVisitaDelete?: (id: number) => void;
  pollingInterval?: number; // Intervalo de polling en ms (default: 30000)
}

export function useSincronizacionVisitas({
  token,
  onVisitasChange,
  onNewVisita,
  onVisitaUpdate,
  onVisitaDelete,
  pollingInterval = 30000
}: UseSincronizacionVisitasProps) {
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPolling, setIsPolling] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const channelRef = useRef<any>(null);

  const handleRealtimeEvent = useCallback((payload: any) => {
    const { eventType, new: newRecord, old: oldRecord } = payload;
    
    switch (eventType) {
      case 'INSERT':
        if (newRecord && onNewVisita) {
          onNewVisita(newRecord);
        }
        break;
        
      case 'UPDATE':
        if (newRecord && onVisitaUpdate) {
          onVisitaUpdate(newRecord);
        }
        break;
        
      case 'DELETE':
        if (oldRecord && onVisitaDelete) {
          onVisitaDelete(oldRecord.id);
        }
        break;
    }
  }, [onNewVisita, onVisitaUpdate, onVisitaDelete]);

  const startPolling = useCallback(() => {
    if (intervalRef.current) return;
    
    setIsPolling(true);
    
    intervalRef.current = setInterval(() => {
      if (onVisitasChange) {
        // Trigger una recarga de datos
        onVisitasChange([]);
      }
    }, pollingInterval);
  }, [onVisitasChange, pollingInterval]);

  const stopPolling = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
      setIsPolling(false);
    }
  }, []);

  const setupRealtime = useCallback(() => {
    if (!token) return;


    try {
      channelRef.current = supabase
        .channel('visitas-realtime')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'visitas'
          },
          handleRealtimeEvent
        )
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            setIsConnected(true);
            setError(null);
            stopPolling(); // Detener polling si Realtime funciona
          } else if (status === 'CHANNEL_ERROR') {
            setIsConnected(false);
            setError('Error de conexión Realtime');
            startPolling(); // Activar polling como fallback
          } else if (status === 'TIMED_OUT') {
            setIsConnected(false);
            setError('Timeout en conexión Realtime');
            startPolling(); // Activar polling como fallback
          } else if (status === 'CLOSED') {
            setIsConnected(false);
            startPolling(); // Activar polling como fallback
          }
        });
    } catch (error) {
      setError('Error configurando Realtime');
      startPolling(); // Activar polling como fallback
    }
  }, [token, handleRealtimeEvent, startPolling, stopPolling]);

  useEffect(() => {
    setupRealtime();

    // Cleanup al desmontar
    return () => {
      // Limpiar Realtime
      if (channelRef.current) {
        try {
          supabase.removeChannel(channelRef.current);
        } catch (error) {
          // Error silencioso
        }
        channelRef.current = null;
      }
      
      // Limpiar polling
      stopPolling();
      
      setIsConnected(false);
    };
  }, [setupRealtime, stopPolling]);

  return {
    isConnected,
    error,
    isPolling
  };
}

// Hook simplificado para entradasalida
export function useSincronizacionEntradasalida({
  token,
  onEntradasalidaChange,
  pollingInterval = 30000
}: {
  token: string;
  onEntradasalidaChange?: (data: any) => void;
  pollingInterval?: number;
}) {
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPolling, setIsPolling] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const channelRef = useRef<any>(null);

  const startPolling = useCallback(() => {
    if (intervalRef.current) return;
    
    setIsPolling(true);
    
    intervalRef.current = setInterval(() => {
      if (onEntradasalidaChange) {
        // Trigger una verificación de cambios
        onEntradasalidaChange({ type: 'POLLING_CHECK' });
      }
    }, pollingInterval);
  }, [onEntradasalidaChange, pollingInterval]);

  const stopPolling = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
      setIsPolling(false);
    }
  }, []);

  const setupRealtime = useCallback(() => {
    if (!token) return;


    try {
      channelRef.current = supabase
        .channel('entradasalida-realtime')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'entradasalida'
          },
          (payload) => {
            if (onEntradasalidaChange) {
              onEntradasalidaChange(payload);
            }
          }
        )
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            setIsConnected(true);
            setError(null);
            stopPolling();
          } else if (status === 'CHANNEL_ERROR') {
            setIsConnected(false);
            setError('Error de conexión Realtime entradasalida');
            startPolling();
          }
        });
    } catch (error) {
      setError('Error configurando Realtime entradasalida');
      startPolling();
    }
  }, [token, onEntradasalidaChange, startPolling, stopPolling]);

  useEffect(() => {
    setupRealtime();

    return () => {
      if (channelRef.current) {
        try {
          supabase.removeChannel(channelRef.current);
        } catch (error) {
          // Error silencioso
        }
        channelRef.current = null;
      }
      
      stopPolling();
      setIsConnected(false);
    };
  }, [setupRealtime, stopPolling]);

  return {
    isConnected,
    error,
    isPolling
  };
}
