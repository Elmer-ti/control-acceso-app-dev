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
  private readonly CACHE_TIME = 30 * 1000; // 30 segundos para evitar requests excesivas

  /**
   * Obtener estadísticas generales del dashboard
   */
  async getStats(token: string) {
    console.log('🔄 [DASHBOARD SERVICE] getStats llamado');
    const cacheKey = 'stats';
    
    // 🚀 OPTIMIZACIÓN: Retornar si está en caché y es válido
    if (this.cache.has(cacheKey)) {
      const { data, timestamp } = this.cache.get(cacheKey)!;
      if (Date.now() - timestamp < this.CACHE_TIME) {
        console.log('📊 [DASHBOARD SERVICE] Retornando datos desde caché');
        return data;
      }
    }

    // 🚀 OPTIMIZACIÓN: Deduplicación - si ya hay una request en progreso, esperarla
    if (this.requestCache.has(cacheKey)) {
      return this.requestCache.get(cacheKey);
    }

    // Hacer la request
    console.log('🔄 [DASHBOARD SERVICE] Ejecutando _fetchStats');
    const requestPromise = this._fetchStats(token)
      .then(data => {
        console.log('✅ [DASHBOARD SERVICE] _fetchStats completado, guardando en caché');
        
        // Verificar si los datos han cambiado para evitar actualizaciones innecesarias
        const previousData = this.cache.get(cacheKey)?.data;
        const hasChanged = !previousData || JSON.stringify(previousData) !== JSON.stringify(data);
        
        if (hasChanged) {
          console.log('📊 [DASHBOARD SERVICE] Datos han cambiado, actualizando caché');
          this.cache.set(cacheKey, { data, timestamp: Date.now() });
        } else {
          console.log('📊 [DASHBOARD SERVICE] Datos sin cambios, manteniendo caché existente');
          // NO actualizar timestamp si los datos no han cambiado para mantener caché más tiempo
        }
        
        this.requestCache.delete(cacheKey);
        return data;
      })
      .catch(err => {
        console.error('❌ [DASHBOARD SERVICE] Error en _fetchStats:', err);
        this.requestCache.delete(cacheKey);
        throw err;
      });

    this.requestCache.set(cacheKey, requestPromise);
    return requestPromise;
  }

  private async _fetchStats(_token: string) {
    try {
      const supabase = supabaseAdmin();
      
      // Calcular fechas de hoy usando zona horaria local
      const hoy = new Date();
      const startDate = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 0, 0, 0, 0);
      const endDate = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + 1, 0, 0, 0, 0);
      
      // Usar fechas en formato YYYY-MM-DD para comparaciones de fecha (evita problemas de UTC)
      const startDateStr = startDate.toISOString().split('T')[0];
      const endDateStr = endDate.toISOString().split('T')[0];

      console.log('📅 Fechas calculadas para dashboard:', { 
        startDate: startDateStr, 
        endDate: endDateStr,
        hoyLocal: hoy.toLocaleDateString(),
        hoyISO: hoy.toISOString(),
        startDateLocal: startDate.toLocaleString(),
        endDateLocal: endDate.toLocaleString()
      });

      // 🚀 OPTIMIZACIÓN: Consultas directas a Supabase para mejor rendimiento
      const [usuariosResult, residentesResult, visitasHoyResult, visitasActivasResult, visitasExternasHoyResult, visitasExternasActivasResult, accesosEntradasalidaHoyResult] = await Promise.all([
        // Usuarios activos
        supabase
          .from('usuarios')
          .select('*', { count: 'exact' })
          .eq('is_active', true),
        
        // Residentes
        supabase
          .from('residentes')
          .select('*', { count: 'exact' }),
        
        // Visitas de hoy - usando fechas en formato YYYY-MM-DD
        supabase
          .from('visitas')
          .select('*', { count: 'exact' })
          .eq('fecha_visita', startDateStr),
        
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
          .eq('estado', 'activa'),
        
        // Accesos de entradasalida de hoy - usando fechas con timestamp
        supabase
          .from('entradasalida')
          .select('*', { count: 'exact' })
          .gte('fecha', startDateStr + 'T00:00:00')
          .lt('fecha', endDateStr + 'T00:00:00')
      ]);

      // Log detallado para debugging
      console.log('📊 Resultados del dashboard:', {
        usuarios: usuariosResult.count,
        residentes: residentesResult.count,
        visitasHoy: visitasHoyResult.count,
        visitasActivas: visitasActivasResult.count,
        entregasHoy: visitasExternasHoyResult.count,
        entregasActivas: visitasExternasActivasResult.count,
        accesosEntradasalidaHoy: accesosEntradasalidaHoyResult.count
      });

      // Log detallado de cada consulta
      console.log('🔍 Detalles de consultas:', {
        visitasHoy: { count: visitasHoyResult.count, error: visitasHoyResult.error },
        entregasHoy: { count: visitasExternasHoyResult.count, error: visitasExternasHoyResult.error },
        accesosHoy: { count: accesosEntradasalidaHoyResult.count, error: accesosEntradasalidaHoyResult.error }
      });

      // 🚀 OPTIMIZACIÓN: Usar totales de las consultas directas
      // Calcular total de visitas incluyendo accesos de entradasalida
      const totalVisitasHoy = (visitasHoyResult.count || 0) + (accesosEntradasalidaHoyResult.count || 0);
      
      console.log('🔍 Desglose de visitas hoy:', {
        visitasManuales: visitasHoyResult.count || 0,
        accesosEntradasalida: accesosEntradasalidaHoyResult.count || 0,
        totalVisitasHoy: totalVisitasHoy,
        fechaConsulta: startDateStr
      });
      
      // Debug adicional: verificar errores en las consultas
      if (visitasHoyResult.error) {
        console.error('❌ Error en consulta de visitas:', visitasHoyResult.error);
      }
      if (accesosEntradasalidaHoyResult.error) {
        console.error('❌ Error en consulta de entradasalida:', accesosEntradasalidaHoyResult.error);
      }
      
      const stats: DashboardStats = {
        totalUsuarios: usuariosResult.count || 0,
        totalResidentes: residentesResult.count || 0,
        visitasHoy: totalVisitasHoy, // Incluir accesos de entradasalida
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
    console.log('🗑️ Caché invalidado:', key || 'todos');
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

