/**
 * Hook optimizado para el dashboard
 * Evita re-renders innecesarios y actualizaciones visuales excesivas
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

export function useOptimizedDashboard(token: string | null) {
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
  
  // Ref para evitar loops infinitos
  const isInitialLoad = useRef(true);
  const lastUpdateTime = useRef<number>(0);
  
  // Función optimizada para cargar stats
  const loadStats = useCallback(async (isAutoUpdate = false) => {
    if (!token) {
      console.log('⚠️ [DASHBOARD] No hay token disponible');
      return;
    }

    // Evitar actualizaciones muy frecuentes
    const now = Date.now();
    if (isAutoUpdate && now - lastUpdateTime.current < 30000) {
      console.log('⏰ [DASHBOARD] Saltando actualización automática - muy reciente');
      return;
    }

    try {
      console.log('🔄 [DASHBOARD] Cargando estadísticas...', { isAutoUpdate });
      
      // Solo mostrar indicadores visuales en la carga inicial
      if (!isAutoUpdate && isInitialLoad.current) {
        setIsUpdating(true);
        setUpdateStatus('updating');
      }

      const response = await dashboardService.getStats(token);
      
      if (response.success && response.data) {
        console.log('📊 Datos recibidos del dashboard service:', response.data);
        
        // Verificar si los datos han cambiado para evitar actualizaciones visuales innecesarias
        const hasChanged = JSON.stringify(stats) !== JSON.stringify(response.data);
        
        if (hasChanged) {
          console.log('📊 Datos han cambiado, actualizando estado');
          setStats(response.data);
          lastUpdateTime.current = now;
          
          // Solo mostrar indicadores de éxito en carga inicial
          if (!isAutoUpdate && isInitialLoad.current) {
            setUpdateStatus('success');
            setTimeout(() => setUpdateStatus('idle'), 1000);
          }
        } else {
          console.log('📊 Datos sin cambios, no actualizando estado visual');
          if (!isAutoUpdate && isInitialLoad.current) {
            setUpdateStatus('idle');
          }
        }
      } else {
        console.error('❌ Error en respuesta del dashboard service:', response);
        if (!isAutoUpdate && isInitialLoad.current) {
          setUpdateStatus('error');
          setTimeout(() => setUpdateStatus('idle'), 3000);
        }
      }
    } catch (error) {
      console.error('Error al cargar stats:', error);
      if (!isAutoUpdate && isInitialLoad.current) {
        setUpdateStatus('error');
        setTimeout(() => setUpdateStatus('idle'), 3000);
      }
    } finally {
      setLoadingStats(false);
      setIsUpdating(false);
      isInitialLoad.current = false;
    }
  }, [token, stats]);

  // Cargar datos inicialmente
  useEffect(() => {
    if (token) {
      loadStats();
    }
  }, [token]);

  // Actualización automática silenciosa
  useEffect(() => {
    if (!token) return;

    const interval = setInterval(() => {
      console.log('🔄 Actualizando stats del dashboard silenciosamente...');
      loadStats(true); // Actualización automática silenciosa
    }, 60000); // 60 segundos

    return () => clearInterval(interval);
  }, [token, loadStats]);

  return {
    stats,
    loadingStats,
    isUpdating,
    updateStatus,
    loadStats
  };
}
