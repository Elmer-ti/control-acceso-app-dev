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
        console.error('❌ Dashboard Service: Error al obtener estadísticas:', err);
        // Invalidar caché en caso de error para evitar datos incorrectos
        this.invalidateCache(cacheKey);
        this.requestCache.delete(cacheKey);
        throw err;
      });

    this.requestCache.set(cacheKey, requestPromise);
    return requestPromise;
  }

  private async _fetchStats(_token: string) {
    try {
      const supabase = supabaseAdmin;
      
      // 🔧 CORRECCIÓN: Calcular fecha de hoy sin conversión UTC
      // El problema era que toISOString() convierte a UTC, causando desfase de fecha
      const hoy = new Date();
      const año = hoy.getFullYear();
      const mes = String(hoy.getMonth() + 1).padStart(2, '0');
      const dia = String(hoy.getDate()).padStart(2, '0');
      
      // Usar fecha en formato YYYY-MM-DD sin conversión UTC (evita problemas de zona horaria)
      const startDateStr = `${año}-${mes}-${dia}`;
      
      // 🔧 CORRECCIÓN: Contar SOLO visitas de hoy (fecha local)
      // No sumar visitas de ayer - si hoy no hay visitas, debe mostrar 0
      let totalVisitasHoy = 0;
      console.log('🔍 Dashboard: Obteniendo visitas de hoy...');
      console.log('🔍 Dashboard: Fecha de hoy (startDateStr):', startDateStr);
      
      try {
        // Contar SOLO visitas de hoy (fecha local del cliente)
        const { data: visitasHoyData, error: visitasHoyError } = await supabase
          .from('visitas')
          .select('documento_visitante, fecha_visita')
          .eq('fecha_visita', startDateStr);
        
        console.log('🔍 Dashboard: Visitas de hoy:', {
          cantidad: visitasHoyData?.length || 0,
          error: visitasHoyError
        });
        
        if (!visitasHoyError && visitasHoyData) {
          // Contar visitantes únicos por RUT y fecha para evitar duplicados
          const visitantesUnicos = new Set(
            visitasHoyData.map(v => `${v.documento_visitante}-${v.fecha_visita}`)
          );
          
          totalVisitasHoy = visitantesUnicos.size;
          console.log('✅ Dashboard: Total visitas de hoy (sin duplicados):', totalVisitasHoy);
        } else {
          console.error('❌ Dashboard: Error al obtener visitas de hoy:', visitasHoyError);
          totalVisitasHoy = 0;
        }
      } catch (error) {
        console.error('❌ Error al obtener visitas de hoy:', error);
        totalVisitasHoy = 0;
      }

      // 🚀 OPTIMIZACIÓN: Consultas directas a Supabase para mejor rendimiento
      // 🔧 CORRECCIÓN: Contar SOLO entregas de hoy (fecha local)
      // No sumar entregas de ayer - si hoy no hay entregas, debe mostrar 0
      const { count: totalEntregasHoy, error: errorEntregas } = await supabase
        .from('entregas_servicios')
        .select('*', { count: 'exact', head: true })
        .eq('fecha_entrada', startDateStr);
      
      const [usuariosResult, residentesResult, visitasActivasResult, visitasExternasActivasResult] = await Promise.all([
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
        
        // Entregas y servicios activos
        supabase
          .from('entregas_servicios')
          .select('*', { count: 'exact' })
          .eq('estado', 'activa')
      ]);
      
      // Logs de debugging para entregas y servicios
      console.log('🔍 Dashboard: Entregas y Servicios de hoy:', {
        fecha_buscada: startDateStr,
        count: totalEntregasHoy || 0,
        error: errorEntregas
      });
      
      console.log('🔍 Dashboard: Entregas y Servicios activos:', {
        count: visitasExternasActivasResult.count,
        error: visitasExternasActivasResult.error
      });
      
      // Validar y convertir todos los valores a números
      const stats: DashboardStats = {
        totalUsuarios: Number(usuariosResult.count) || 0,
        totalResidentes: Number(residentesResult.count) || 0,
        visitasHoy: Number(totalVisitasHoy) || 0, // Total sin duplicados (visitas + entradasalida no sincronizadas)
        visitasActivas: Number(visitasActivasResult.count) || 0,
        visitasExternasHoy: Number(totalEntregasHoy) || 0, // Total de entregas de hoy Y ayer (para manejar desfase de zona horaria)
        visitasExternasActivas: Number(visitasExternasActivasResult.count) || 0,
      };
      
      // Validar que todos los valores sean números válidos
      const isValid = Object.values(stats).every(val => typeof val === 'number' && !isNaN(val));
      if (!isValid) {
        console.error('❌ Dashboard: Stats inválidos detectados:', stats);
      }
      
      console.log('📊 Dashboard: Estadísticas finales:', {
        visitasHoy: stats.visitasHoy,
        visitasActivas: stats.visitasActivas,
        visitasExternasHoy: stats.visitasExternasHoy,
        visitasExternasActivas: stats.visitasExternasActivas,
        totalUsuarios: stats.totalUsuarios,
        totalResidentes: stats.totalResidentes
      });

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

