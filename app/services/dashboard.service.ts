/**
 * Servicio de Dashboard
 * Funciones para obtener estadísticas y datos del dashboard
 * 🚀 OPTIMIZACIÓN: Sistema de caché para evitar requests duplicadas
 */

// import { apiClient } from '@/app/lib/api-client'; // Comentado: imports no utilizados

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
  private readonly CACHE_TIME = 5 * 60 * 1000; // 5 minutos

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

  private async _fetchStats(token: string) {
    try {
      // 🚀 OPTIMIZACIÓN: Usar endpoints específicos para estadísticas
      const [usuarios, residentes, visitasHoy, visitasActivas, visitasExternasHoy, visitasExternasActivas] = await Promise.all([
        apiClient.get('/api/users?limit=1', token),
        apiClient.get('/api/residentes?limit=1', token),
        apiClient.get('/api/visitas?fecha_hoy=true&limit=1', token),
        apiClient.get('/api/visitas?estado=activa&limit=1', token),
        apiClient.get('/api/visitas-externas?fecha_hoy=true&limit=1', token),
        apiClient.get('/api/visitas-externas?estado=activa&limit=1', token),
      ]);

      // 🚀 OPTIMIZACIÓN: Usar totales de la respuesta en lugar de filtrar
      const stats: DashboardStats = {
        totalUsuarios: usuarios.data?.total || 0,
        totalResidentes: residentes.data?.total || 0,
        visitasHoy: visitasHoy.data?.total || 0,
        visitasActivas: visitasActivas.data?.total || 0,
        visitasExternasHoy: visitasExternasHoy.data?.total || 0,
        visitasExternasActivas: visitasExternasActivas.data?.total || 0,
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
    } else {
      this.cache.clear();
    }
  }
}

// 🚀 OPTIMIZACIÓN: Exportar instancia singleton
export const dashboardService = new DashboardService();

