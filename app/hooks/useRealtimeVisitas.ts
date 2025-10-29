import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/app/lib/supabase';
import { Visita } from '@/app/services/visitas.service';

interface UseRealtimeVisitasProps {
  token: string;
  onVisitasChange?: (visitas: Visita[]) => void;
  onNewVisita?: (visita: Visita) => void;
  onVisitaUpdate?: (visita: Visita) => void;
  onVisitaDelete?: (id: number) => void;
}

export function useRealtimeVisitas({
  token,
  onNewVisita,
  onVisitaUpdate,
  onVisitaDelete
}: Omit<UseRealtimeVisitasProps, 'onVisitasChange'>) {
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  useEffect(() => {
    if (!token) return;

    let channel: any = null;

    try {
      // Configurar suscripción a cambios en la tabla visitas
      channel = supabase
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
          } else if (status === 'CHANNEL_ERROR') {
            setIsConnected(false);
            setError('Error de conexión Realtime');
          } else if (status === 'TIMED_OUT') {
            setIsConnected(false);
            setError('Timeout en conexión Realtime');
          } else if (status === 'CLOSED') {
            setIsConnected(false);
          }
        });
    } catch (error) {
      setError('Error configurando Realtime');
    }

    // Cleanup al desmontar
    return () => {
      if (channel) {
        try {
          supabase.removeChannel(channel);
        } catch (error) {
          // Silenciar error de limpieza
        }
      }
      setIsConnected(false);
    };
  }, [token, handleRealtimeEvent]);

  return {
    isConnected,
    error
  };
}

// Hook adicional para escuchar cambios en entradasalida
export function useRealtimeEntradasalida({
  token,
  onEntradasalidaChange
}: {
  token: string;
  onEntradasalidaChange?: (data: any) => void;
}) {
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;

    let channel: any = null;

    try {
      channel = supabase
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
          } else if (status === 'CHANNEL_ERROR') {
            setIsConnected(false);
            setError('Error de conexión Realtime entradasalida');
          }
        });
    } catch (error) {
      setError('Error configurando Realtime entradasalida');
    }

    return () => {
      if (channel) {
        try {
          supabase.removeChannel(channel);
        } catch (error) {
          // Silenciar error de limpieza
        }
      }
      setIsConnected(false);
    };
  }, [token, onEntradasalidaChange]);

  return {
    isConnected,
    error
  };
}
