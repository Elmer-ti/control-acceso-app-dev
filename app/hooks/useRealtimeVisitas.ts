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
    console.log('🔄 Evento Realtime recibido:', payload);
    
    const { eventType, new: newRecord, old: oldRecord } = payload;
    
    switch (eventType) {
      case 'INSERT':
        if (newRecord && onNewVisita) {
          console.log('✅ Nueva visita detectada:', newRecord);
          onNewVisita(newRecord);
        }
        break;
        
      case 'UPDATE':
        if (newRecord && onVisitaUpdate) {
          console.log('🔄 Visita actualizada:', newRecord);
          onVisitaUpdate(newRecord);
        }
        break;
        
      case 'DELETE':
        if (oldRecord && onVisitaDelete) {
          console.log('❌ Visita eliminada:', oldRecord.id);
          onVisitaDelete(oldRecord.id);
        }
        break;
        
      default:
        console.log('🔍 Evento no manejado:', eventType);
    }
  }, [onNewVisita, onVisitaUpdate, onVisitaDelete]);

  useEffect(() => {
    if (!token) return;

    console.log('🔄 Configurando Realtime para visitas...');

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
          console.log('📡 Estado de suscripción Realtime:', status);
          
          if (status === 'SUBSCRIBED') {
            setIsConnected(true);
            setError(null);
            console.log('✅ Conectado a Realtime para visitas');
          } else if (status === 'CHANNEL_ERROR') {
            setIsConnected(false);
            setError('Error de conexión Realtime');
            console.warn('⚠️ Error en Realtime (no crítico):', status);
          } else if (status === 'TIMED_OUT') {
            setIsConnected(false);
            setError('Timeout en conexión Realtime');
            console.warn('⏰ Timeout en Realtime (no crítico):', status);
          } else if (status === 'CLOSED') {
            setIsConnected(false);
            console.log('🔌 Conexión Realtime cerrada');
          }
        });
    } catch (error) {
      console.warn('⚠️ Error configurando Realtime (no crítico):', error);
      setError('Error configurando Realtime');
    }

    // Cleanup al desmontar
    return () => {
      console.log('🧹 Limpiando suscripción Realtime...');
      if (channel) {
        try {
          supabase.removeChannel(channel);
        } catch (error) {
          console.warn('⚠️ Error limpiando canal:', error);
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

    console.log('🔄 Configurando Realtime para entradasalida...');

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
            console.log('🔄 Cambio en entradasalida detectado:', payload);
            if (onEntradasalidaChange) {
              onEntradasalidaChange(payload);
            }
          }
        )
        .subscribe((status) => {
          console.log('📡 Estado de suscripción entradasalida:', status);
          
          if (status === 'SUBSCRIBED') {
            setIsConnected(true);
            setError(null);
            console.log('✅ Conectado a Realtime para entradasalida');
          } else if (status === 'CHANNEL_ERROR') {
            setIsConnected(false);
            setError('Error de conexión Realtime entradasalida');
            console.warn('⚠️ Error en Realtime entradasalida (no crítico):', status);
          }
        });
    } catch (error) {
      console.warn('⚠️ Error configurando Realtime entradasalida (no crítico):', error);
      setError('Error configurando Realtime entradasalida');
    }

    return () => {
      console.log('🧹 Limpiando suscripción Realtime entradasalida...');
      if (channel) {
        try {
          supabase.removeChannel(channel);
        } catch (error) {
          console.warn('⚠️ Error limpiando canal entradasalida:', error);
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
