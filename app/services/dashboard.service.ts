/**
 * Servicio de Dashboard
 * Funciones para obtener estadísticas y datos del dashboard
 */

import { apiClient } from '@/app/lib/api-client';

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

export const dashboardService = {
  /**
   * Obtener estadísticas generales del dashboard
   */
  async getStats(token: string) {
    try {
      // Obtener datos de múltiples endpoints
      const [usuarios, residentes, visitas, visitasExternas] = await Promise.all([
        apiClient.get('/api/users?limit=1', token),
        apiClient.get('/api/residentes?limit=1', token),
        apiClient.get('/api/visitas?limit=100', token),
        apiClient.get('/api/visitas-externas?limit=100', token),
      ]);

      const today = new Date().toISOString().split('T')[0];

      // Calcular estadísticas
      const stats: DashboardStats = {
        totalUsuarios: usuarios.data?.total || 0,
        totalResidentes: residentes.data?.total || 0,
        visitasHoy: visitas.data?.data?.filter((v: any) => 
          v.fecha_visita?.startsWith(today)
        ).length || 0,
        visitasActivas: visitas.data?.data?.filter((v: any) => 
          v.estado === 'activa'
        ).length || 0,
        visitasExternasHoy: visitasExternas.data?.data?.filter((v: any) => 
          v.fecha_entrada?.startsWith(today)
        ).length || 0,
        visitasExternasActivas: visitasExternas.data?.data?.filter((v: any) => 
          v.estado === 'activa'
        ).length || 0,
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
  },

  /**
   * Obtener actividad reciente
   */
  async getActividad(token: string, limit = 10) {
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
  },
};

