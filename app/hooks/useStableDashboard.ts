/**
 * Hook estable para el dashboard
 * Evita completamente el parpadeo y re-renders innecesarios
 * ControlAcceso V2
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { dashboardService } from '@/app/services/dashboard.service';

export interface DashboardStats {
  totalUsuarios: number;
  totalResidentes: number;
  visitasHoy: number;
  visitasActivas: number;
  visitasExternasHoy: number;
  visitasExternasActivas: number;
}

export function useStableDashboard(token: string | null) {
  const [stats, setStats] = useState<DashboardStats>({
    totalUsuarios: 0,
    totalResidentes: 0,
    visitasHoy: 0,
    visitasActivas: 0,
    visitasExternasHoy: 0,
    visitasExternasActivas: 0,
  });
  
  const [loadingStats, setLoadingStats] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateStatus, setUpdateStatus] = useState<'idle' | 'updating' | 'success' | 'error'>('idle');
  
  // Refs para evitar loops y controlar actualizaciones
  const isInitialLoad = useRef(true);
  const lastUpdateTime = useRef<number>(0);
  const updateTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  // Función estable para cargar stats
  const loadStats = useCallback(async (isAutoUpdate = false) => {
    if (!token) return;

    // Evitar actualizaciones muy frecuentes (reducido para actualizaciones más inmediatas)
    const now = Date.now();
    if (isAutoUpdate && now - lastUpdateTime.current < 5000) {
      return;
    }

    try {
      // Solo mostrar indicadores visuales en la carga inicial
      if (!isAutoUpdate && isInitialLoad.current) {
        setIsUpdating(true);
        setUpdateStatus('updating');
      }

      const response = await dashboardService.getStats(token);
      
      console.log('🔍 useStableDashboard: Response recibida:', {
        success: response.success,
        hasData: !!response.data,
        data: response.data,
        error: response.error
      });
      
      if (response.success && response.data) {
        // Actualizar estado de forma estable
        setStats(prevStats => {
          // Comparar valores individuales en lugar de JSON completo
          // Esto evita problemas cuando ambos tienen 0 pero son valores válidos
          const hasChanged = 
            prevStats.totalUsuarios !== response.data.totalUsuarios ||
            prevStats.totalResidentes !== response.data.totalResidentes ||
            prevStats.visitasHoy !== response.data.visitasHoy ||
            prevStats.visitasActivas !== response.data.visitasActivas ||
            prevStats.visitasExternasHoy !== response.data.visitasExternasHoy ||
            prevStats.visitasExternasActivas !== response.data.visitasExternasActivas;
          
          console.log('🔍 useStableDashboard: Comparación de cambios:', {
            hasChanged,
            prevStats,
            newStats: response.data
          });
          
          if (hasChanged) {
            lastUpdateTime.current = now;
            console.log('✅ useStableDashboard: Actualizando stats con nuevos valores');
            return response.data;
          }
          console.log('⚠️ useStableDashboard: No hay cambios, manteniendo stats anteriores');
          return prevStats;
        });
        
        // Solo mostrar indicadores de éxito en carga inicial
        if (!isAutoUpdate && isInitialLoad.current) {
          setUpdateStatus('success');
          // Limpiar timeout anterior si existe
          if (updateTimeoutRef.current) {
            clearTimeout(updateTimeoutRef.current);
          }
          updateTimeoutRef.current = setTimeout(() => setUpdateStatus('idle'), 1000);
        }
      } else {
        console.error('❌ useStableDashboard: Error en response:', {
          success: response.success,
          error: response.error,
          hasData: !!response.data
        });
        if (!isAutoUpdate && isInitialLoad.current) {
          setUpdateStatus('error');
          if (updateTimeoutRef.current) {
            clearTimeout(updateTimeoutRef.current);
          }
          updateTimeoutRef.current = setTimeout(() => setUpdateStatus('idle'), 3000);
        }
      }
    } catch (error) {
      if (!isAutoUpdate && isInitialLoad.current) {
        setUpdateStatus('error');
        if (updateTimeoutRef.current) {
          clearTimeout(updateTimeoutRef.current);
        }
        updateTimeoutRef.current = setTimeout(() => setUpdateStatus('idle'), 3000);
      }
    } finally {
      setLoadingStats(false);
      setIsUpdating(false);
      isInitialLoad.current = false;
    }
  }, [token]);

  // Cargar datos inicialmente
  useEffect(() => {
    if (token) {
      loadStats();
    }
  }, [token, loadStats]);

  // Actualización automática silenciosa - más frecuente para mostrar cambios inmediatos
  useEffect(() => {
    if (!token) return;

    const interval = setInterval(() => {
      loadStats(true); // Actualización automática silenciosa
    }, 10000); // 10 segundos para actualizaciones más inmediatas

    return () => clearInterval(interval);
  }, [token, loadStats]);

  // Cleanup al desmontar
  useEffect(() => {
    return () => {
      if (updateTimeoutRef.current) {
        clearTimeout(updateTimeoutRef.current);
      }
    };
  }, []);

  return {
    stats,
    loadingStats,
    isUpdating,
    updateStatus,
    loadStats
  };
}

