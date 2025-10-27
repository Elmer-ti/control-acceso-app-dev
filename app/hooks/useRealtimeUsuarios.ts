import { useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '@/app/lib/supabase';
import { SupabaseUser } from '@/app/services/supabase-users.service';

interface UseRealtimeUsuariosProps {
  token: string;
  onNewUser?: (user: SupabaseUser) => void;
  onUserUpdate?: (user: SupabaseUser) => void;
  onUserDelete?: (id: number) => void;
}

export function useRealtimeUsuarios({
  token,
  onNewUser,
  onUserUpdate,
  onUserDelete
}: UseRealtimeUsuariosProps) {
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Usar refs para evitar recreación del callback
  const onNewUserRef = useRef(onNewUser);
  const onUserUpdateRef = useRef(onUserUpdate);
  const onUserDeleteRef = useRef(onUserDelete);
  
  // Actualizar refs cuando cambien las funciones
  useEffect(() => {
    onNewUserRef.current = onNewUser;
  }, [onNewUser]);
  
  useEffect(() => {
    onUserUpdateRef.current = onUserUpdate;
  }, [onUserUpdate]);
  
  useEffect(() => {
    onUserDeleteRef.current = onUserDelete;
  }, [onUserDelete]);

  const handleRealtimeEvent = useCallback((payload: any) => {
    console.log('🔄 Evento Realtime usuarios recibido:', payload);
    
    const { eventType, new: newRecord, old: oldRecord } = payload;
    
    switch (eventType) {
      case 'INSERT':
        if (newRecord && onNewUserRef.current) {
          console.log('✅ Nuevo usuario detectado:', newRecord);
          onNewUserRef.current(newRecord);
        }
        break;
        
      case 'UPDATE':
        if (newRecord && onUserUpdateRef.current) {
          console.log('🔄 Usuario actualizado:', newRecord);
          onUserUpdateRef.current(newRecord);
        }
        break;
        
      case 'DELETE':
        if (oldRecord && onUserDeleteRef.current) {
          console.log('❌ Usuario eliminado:', oldRecord.id);
          onUserDeleteRef.current(oldRecord.id);
        }
        break;
        
      default:
        console.log('🔍 Evento no manejado:', eventType);
    }
  }, []); // Sin dependencias para evitar recreación

  useEffect(() => {
    if (!token) return;

    console.log('🔄 Configurando Realtime para usuarios...');

    let channel: any = null;

    try {
      // Configurar suscripción a cambios en la tabla usuarios
      channel = supabase
        .channel('usuarios-realtime')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'usuarios'
          },
          handleRealtimeEvent
        )
        .subscribe((status) => {
          console.log('📡 Estado de suscripción Realtime usuarios:', status);
          
          if (status === 'SUBSCRIBED') {
            setIsConnected(true);
            setError(null);
            console.log('✅ Conectado a Realtime para usuarios');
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
      console.log('🧹 Limpiando suscripción Realtime usuarios...');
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

