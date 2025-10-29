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
    const { eventType, new: newRecord, old: oldRecord } = payload;
    
    switch (eventType) {
      case 'INSERT':
        if (newRecord && onNewUserRef.current) {
          onNewUserRef.current(newRecord);
        }
        break;
        
      case 'UPDATE':
        if (newRecord && onUserUpdateRef.current) {
          onUserUpdateRef.current(newRecord);
        }
        break;
        
      case 'DELETE':
        if (oldRecord && onUserDeleteRef.current) {
          onUserDeleteRef.current(oldRecord.id);
        }
        break;
    }
  }, []);

  useEffect(() => {
    if (!token) return;

    let channel: any = null;

    try {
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

    return () => {
      if (channel) {
        try {
          supabase.removeChannel(channel);
        } catch (error) {
          // Ignorar errores al limpiar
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
