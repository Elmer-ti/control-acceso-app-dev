/**
 * Servicio de Dashboard
 * Funciones para obtener estadísticas y datos del dashboard
 * 🚀 OPTIMIZACIÓN: Sistema de caché para evitar requests duplicadas
 */

import { apiClient } from '@/app/lib/api-client';
import { supabaseAdmin } from '@/app/lib/supabase';

export interface DashboardStats {
  totalUsuarios: number;
  totalResidentes: number;
  visitasHoy: number;
  visitasActivas: number;
  visitasExternasHoy: number;
  visitasExternasActivas: number;
}

export interface ActividadReciente {
  id: number;
  tipo: 'entrada' | 'salida' | 'visita' | 'registro';
  descripcion: string;
  usuario?: string;
  fecha: string;
  hora: string;
}

/**
 * 🚀 OPTIMIZACIÓN: Clase con sistema de caché para evitar requests duplicadas
 */
class DashboardService {
  private cache = new Map<string, { data: any; timestamp: number }>();
  private requestCache = new Map<string, Promise<any>>();
  private readonly CACHE_TIME = 5 * 1000; // 5 segundos para actualizaciones más inmediatas

  /**
   * Obtener estadísticas generales del dashboard
   */
  async getStats(token: string) {
    const cacheKey = 'stats';
    
    // 🚀 OPTIMIZACIÓN: Retornar si está en caché y es válido
    if (this.cache.has(cacheKey)) {
      const { data, timestamp } = this.cache.get(cacheKey)!;
      if (Date.now() - timestamp < this.CACHE_TIME) {
        return data;
      }
    }

    // 🚀 OPTIMIZACIÓN: Deduplicación - si ya hay una request en progreso, esperarla
    if (this.requestCache.has(cacheKey)) {
      return this.requestCache.get(cacheKey);
    }

    // Hacer la request
    const requestPromise = this._fetchStats(token)
      .then(data => {
        // Verificar si los datos han cambiado para evitar actualizaciones innecesarias
        const previousData = this.cache.get(cacheKey)?.data;
        const hasChanged = !previousData || JSON.stringify(previousData) !== JSON.stringify(data);
        
        if (hasChanged) {
          this.cache.set(cacheKey, { data, timestamp: Date.now() });
        }
        
        this.requestCache.delete(cacheKey);
        return data;
      })
      .catch(err => {
        console.error('Error al obtener estadísticas del dashboard:', err);
        this.requestCache.delete(cacheKey);
        throw err;
      });

    this.requestCache.set(cacheKey, requestPromise);
    return requestPromise;
  }

  private async _fetchStats(_token: string) {
    try {
      const supabase = supabaseAdmin;
      
      // Calcular fecha de hoy usando zona horaria local
      const hoy = new Date();
      const startDate = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 0, 0, 0, 0);
      
      // Usar fecha en formato YYYY-MM-DD para comparaciones de fecha (evita problemas de UTC)
      const startDateStr = startDate.toISOString().split('T')[0];

      // 🚀 OPTIMIZACIÓN: Usar función SQL para contar visitas sin duplicados
      // Primero intentar usar la función SQL optimizada
      let totalVisitasHoy = 0;
      try {
        const { data: visitasHoyData, error: visitasHoyError } = await supabase
          .rpc('get_total_visitas_hoy');
        
        if (!visitasHoyError && visitasHoyData !== null) {
          totalVisitasHoy = Number(visitasHoyData) || 0;
        } else {
          // Fallback: si la función no existe, usar consulta manual sin duplicados
          console.warn('Función get_total_visitas_hoy no disponible, usando fallback');
          const { count: visitasCount, error: visitasError } = await supabase
            .from('visitas')
            .select('*', { count: 'exact', head: true })
            .eq('fecha_visita', startDateStr);
          
          if (!visitasError) {
            totalVisitasHoy = visitasCount || 0;
          }
        }
      } catch (error) {
        console.error('Error al obtener visitas de hoy:', error);
        // Fallback a consulta simple
        const { count: visitasCount } = await supabase
          .from('visitas')
          .select('*', { count: 'exact', head: true })
          .eq('fecha_visita', startDateStr);
        totalVisitasHoy = visitasCount || 0;
      }

      // 🚀 OPTIMIZACIÓN: Consultas directas a Supabase para mejor rendimiento
      const [usuariosResult, residentesResult, visitasActivasResult, visitasExternasHoyResult, visitasExternasActivasResult] = await Promise.all([
        // Usuarios activos
        supabase
          .from('usuarios')
          .select('*', { count: 'exact' })
          .eq('is_active', true),
        
        // Residentes
        supabase
          .from('residentes')
          .select('*', { count: 'exact' }),
        
        // Visitas activas
        supabase
          .from('visitas')
          .select('*', { count: 'exact' })
          .eq('estado', 'activa'),
        
        // Entregas y servicios de hoy - usando fechas en formato YYYY-MM-DD
        supabase
          .from('entregas_servicios')
          .select('*', { count: 'exact' })
          .eq('fecha_entrada', startDateStr),
        
        // Entregas y servicios activos
        supabase
          .from('entregas_servicios')
          .select('*', { count: 'exact' })
          .eq('estado', 'activa')
      ]);
      
      const stats: DashboardStats = {
        totalUsuarios: usuariosResult.count || 0,
        totalResidentes: residentesResult.count || 0,
        visitasHoy: totalVisitasHoy, // Total sin duplicados (visitas + entradasalida no sincronizadas)
        visitasActivas: visitasActivasResult.count || 0,
        visitasExternasHoy: visitasExternasHoyResult.count || 0,
        visitasExternasActivas: visitasExternasActivasResult.count || 0,
      };

      return {
        success: true,
        data: stats,
      };
    } catch (error) {
      console.error('Error al obtener estadísticas:', error);
      return {
        success: false,
        error: 'Error al cargar estadísticas',
      };
    }
  }

  /**
   * Obtener actividad reciente
   */
  async getActividad(token: string, limit = 10) {
    const cacheKey = `actividad_${limit}`;
    
    // 🚀 OPTIMIZACIÓN: Retornar si está en caché y es válido
    if (this.cache.has(cacheKey)) {
      const { data, timestamp } = this.cache.get(cacheKey)!;
      if (Date.now() - timestamp < this.CACHE_TIME) {
        return data;
      }
    }

    // 🚀 OPTIMIZACIÓN: Deduplicación
    if (this.requestCache.has(cacheKey)) {
      return this.requestCache.get(cacheKey);
    }

    const requestPromise = this._fetchActividad(token, limit)
      .then(data => {
        this.cache.set(cacheKey, { data, timestamp: Date.now() });
        this.requestCache.delete(cacheKey);
        return data;
      })
      .catch(err => {
        this.requestCache.delete(cacheKey);
        throw err;
      });

    this.requestCache.set(cacheKey, requestPromise);
    return requestPromise;
  }

  private async _fetchActividad(token: string, limit: number) {
    try {
      const response = await apiClient.get(`/api/bitacora?limit=${limit}`, token);
      
      if (response.success && response.data?.data) {
        // Transformar datos de bitácora a formato de actividad
        const actividad: ActividadReciente[] = response.data.data.map((item: any) => ({
          id: item.id,
          tipo: item.accion?.includes('entrada') ? 'entrada' : 
                item.accion?.includes('salida') ? 'salida' : 
                item.accion?.includes('visita') ? 'visita' : 'registro',
          descripcion: item.descripcion || item.accion,
          usuario: item.usuario_nombre,
          fecha: item.fecha,
          hora: item.hora || '',
        }));

        return {
          success: true,
          data: actividad,
        };
      }

      return {
        success: false,
        data: [],
      };
    } catch (error) {
      console.error('Error al obtener actividad:', error);
      return {
        success: false,
        data: [],
      };
    }
  }

  /**
   * 🚀 OPTIMIZACIÓN: Invalidar caché cuando sea necesario
   */
  invalidateCache(key?: string) {
    if (key) {
      this.cache.delete(key);
      this.requestCache.delete(key);
    } else {
      this.cache.clear();
      this.requestCache.clear();
    }
  }

  /**
   * 🚀 OPTIMIZACIÓN: Invalidar caché automáticamente después de operaciones
   */
  invalidateStatsCache() {
    this.invalidateCache('stats');
  }
}

// 🚀 OPTIMIZACIÓN: Exportar instancia singleton
export const dashboardService = new DashboardService();

