/**
 * Servicio para obtener datos del mapa de calor
 * Combina datos de visitas y entregas para mostrar actividad por día y hora
 */

// import { apiClient } from '@/app/lib/api-client'; // TODO: Implementar cuando se necesite
import { 
  // HEATMAP_SAMPLE_CONFIG, // TODO: Usar cuando se implemente configuración personalizada
  TIME_BLOCKS, 
  DAYS_OF_WEEK, 
  generateVariation, 
  // isWeekend, // TODO: Usar cuando se implemente lógica de fines de semana
  getActivityPattern 
} from '@/app/lib/heatmap-sample-data';

export interface HeatMapData {
  day: string;
  timeBlock: string;
  activity: number;
  period: string;
  visitas: number;
  entregas: number;
  residentes: number;
}

export interface HeatMapStats {
  totalAccesos: number;
  picoActividad: {
    dia: string;
    hora: string;
    accesos: number;
  };
  promedioDiario: number;
}

export const heatmapService = {
  /**
   * Obtener datos del mapa de calor con actualización automática
   * Implementa la lógica exacta especificada en los requerimientos
   */
  async getHeatMapData(token: string): Promise<{ success: boolean; data?: HeatMapData[]; stats?: HeatMapStats; error?: string }> {
    try {
      console.log('🔄 [HEATMAP SERVICE] Obteniendo datos actualizados del heat map...');
      console.log('🔍 [HEATMAP SERVICE] Token recibido:', token ? 'presente' : 'ausente');
      
      // Llamar a la API optimizada para obtener datos del mapa de calor
      // Agregar timestamp para evitar caché y forzar actualización
      const timestamp = Date.now();
      const response = await fetch(`/api/heatmap?days=7&t=${timestamp}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0'
        }
      });

      console.log('📡 [HEATMAP SERVICE] Respuesta HTTP:', response.status, response.statusText);

      if (!response.ok) {
        throw new Error(`Error HTTP: ${response.status}`);
      }

      const result = await response.json();
      console.log('📊 [HEATMAP SERVICE] Resultado de la API:', result);
      
      if (result.success && result.data) {
        console.log('✅ [HEATMAP SERVICE] Heat map actualizado con datos reales:', result.data.length, 'celdas');
        console.log('📊 [HEATMAP SERVICE] Total de accesos:', result.stats?.totalAccesos || 0);
        console.log('🕐 [HEATMAP SERVICE] Última actualización:', result.meta?.ultimaActualizacion);
        
        return {
          success: true,
          data: result.data,
          stats: result.stats
        };
      } else {
        console.error('❌ [HEATMAP SERVICE] Error en la respuesta de la API:', result.error);
        return { success: false, error: result.error || 'Error al obtener datos del mapa de calor' };
      }
    } catch (error) {
      console.error('❌ [HEATMAP SERVICE] Error al obtener datos del mapa de calor:', error);
      return { success: false, error: `Error interno del servidor: ${error instanceof Error ? error.message : 'Error desconocido'}` };
    }
  },

  /**
   * Generar datos de ejemplo realistas para el heat map
   */
  generateSampleHeatMapData(): HeatMapData[] {
    const heatMapData: HeatMapData[] = [];

    TIME_BLOCKS.forEach((block) => {
      DAYS_OF_WEEK.forEach((day, dayIndex) => {
        // Obtener patrón de actividad según el día
        const pattern = getActivityPattern(dayIndex);
        
        // Obtener datos del patrón
        const data = pattern[block.period] || { visitas: 0, entregas: 0, residentes: 0 };
        
        // Agregar variación aleatoria realista
        const variation = generateVariation();
        
        const visitas = Math.round(data.visitas * variation);
        const entregas = Math.round(data.entregas * variation);
        const residentes = Math.round(data.residentes * variation);
        const activity = visitas + entregas + residentes;

        heatMapData.push({
          day,
          timeBlock: block.period,
          activity,
          period: block.period,
          visitas,
          entregas,
          residentes
        });
      });
    });

    console.log('📊 Datos de ejemplo generados:');
    heatMapData.forEach((cell) => {
      if (cell.activity > 0) {
        console.log(`📈 ${cell.day} ${cell.period}: ${cell.activity} accesos (${cell.visitas} visitas, ${cell.entregas} entregas, ${cell.residentes} residentes)`);
      }
    });

    return heatMapData;
  },

  /**
   * Procesar datos usando timestamps reales de la base de datos
   */
  processHeatMapDataWithTimestamps(visitas: any[], entregas: any[], residentes: any[]): HeatMapData[] {
    const days = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    const timeBlocks = [
      { start: 0, end: 4, period: '00:00-03:59' },
      { start: 4, end: 8, period: '04:00-07:59' },
      { start: 8, end: 12, period: '08:00-11:59' },
      { start: 12, end: 16, period: '12:00-15:59' },
      { start: 16, end: 20, period: '16:00-19:59' },
      { start: 20, end: 24, period: '20:00-23:59' },
    ];

    const heatMapData: HeatMapData[] = [];

    // Obtener fecha de hace 7 días para mostrar la semana completa
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - 7);

    console.log('📅 Rango de fechas:', startDate.toISOString(), 'a', endDate.toISOString());

    // Inicializar contadores para cada celda
    timeBlocks.forEach((block) => {
      days.forEach((day) => {
        heatMapData.push({
          day,
          timeBlock: block.period,
          activity: 0,
          period: block.period,
          visitas: 0,
          entregas: 0,
          residentes: 0
        });
      });
    });

    // Procesar visitas usando timestamps reales
    visitas.forEach((visita) => {
      const timestamp = new Date(visita.created_at || visita.updated_at);
      if (timestamp >= startDate && timestamp <= endDate) {
        const dayOfWeek = timestamp.getDay(); // 0 = Domingo, 1 = Lunes, etc.
        const hour = timestamp.getHours();
        
        // Convertir día de la semana (0-6) a índice del array (0-6)
        const dayIndex = dayOfWeek === 0 ? 6 : dayOfWeek - 1; // Domingo = 6, Lunes = 0
        
        // Encontrar el bloque de tiempo correspondiente
        const blockIndex = timeBlocks.findIndex(block => hour >= block.start && hour < block.end);
        
        if (blockIndex !== -1) {
          const cellIndex = dayIndex * timeBlocks.length + blockIndex;
          if (heatMapData[cellIndex]) {
            heatMapData[cellIndex].visitas++;
            heatMapData[cellIndex].activity++;
          }
        }
      }
    });

    // Procesar entregas usando timestamps reales
    entregas.forEach((entrega) => {
      const timestamp = new Date(entrega.created_at || entrega.updated_at);
      if (timestamp >= startDate && timestamp <= endDate) {
        const dayOfWeek = timestamp.getDay();
        const hour = timestamp.getHours();
        
        const dayIndex = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
        const blockIndex = timeBlocks.findIndex(block => hour >= block.start && hour < block.end);
        
        if (blockIndex !== -1) {
          const cellIndex = dayIndex * timeBlocks.length + blockIndex;
          if (heatMapData[cellIndex]) {
            heatMapData[cellIndex].entregas++;
            heatMapData[cellIndex].activity++;
          }
        }
      }
    });

    // Procesar residentes usando timestamps reales
    residentes.forEach((residente) => {
      const timestamp = new Date(residente.created_at || residente.updated_at);
      if (timestamp >= startDate && timestamp <= endDate) {
        const dayOfWeek = timestamp.getDay();
        const hour = timestamp.getHours();
        
        const dayIndex = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
        const blockIndex = timeBlocks.findIndex(block => hour >= block.start && hour < block.end);
        
        if (blockIndex !== -1) {
          const cellIndex = dayIndex * timeBlocks.length + blockIndex;
          if (heatMapData[cellIndex]) {
            heatMapData[cellIndex].residentes++;
            heatMapData[cellIndex].activity++;
          }
        }
      }
    });

    // Log de resultados para debugging
    console.log('📊 Resultados del heat map con timestamps reales:');
    heatMapData.forEach((cell) => {
      if (cell.activity > 0) {
        console.log(`📈 ${cell.day} ${cell.period}: ${cell.activity} accesos (${cell.visitas} visitas, ${cell.entregas} entregas, ${cell.residentes} residentes)`);
      }
    });

    return heatMapData;
  },

  /**
   * Procesar datos de visitas, entregas y residentes para generar mapa de calor (método anterior)
   */
  processHeatMapData(visitas: any[], entregas: any[], residentes: any[]): HeatMapData[] {
    const days = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    const timeBlocks = [
      { start: 0, end: 4, period: '00:00-03:59' },
      { start: 4, end: 8, period: '04:00-07:59' },
      { start: 8, end: 12, period: '08:00-11:59' },
      { start: 12, end: 16, period: '12:00-15:59' },
      { start: 16, end: 20, period: '16:00-19:59' },
      { start: 20, end: 24, period: '20:00-23:59' },
    ];

    const heatMapData: HeatMapData[] = [];

    // Obtener fecha de hace 7 días para mostrar la semana completa
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - 7);

    // Distribuir todos los datos existentes en el heat map
    timeBlocks.forEach((block, blockIndex) => {
      days.forEach((day, dayIndex) => {
        // Calcular cuántos datos van en esta celda basado en el índice
        const totalVisitas = visitas.length;
        const totalEntregas = entregas.length;
        const totalResidentes = residentes.length;
        
        // Distribuir visitas proporcionalmente
        const visitasPorCelda = Math.floor(totalVisitas / (timeBlocks.length * days.length));
        const visitasDelDia = Math.min(visitasPorCelda, visitas.length - (blockIndex * days.length + dayIndex) * visitasPorCelda);
        
        // Distribuir entregas proporcionalmente
        const entregasPorCelda = Math.floor(totalEntregas / (timeBlocks.length * days.length));
        const entregasDelDia = Math.min(entregasPorCelda, entregas.length - (blockIndex * days.length + dayIndex) * entregasPorCelda);
        
        // Distribuir residentes proporcionalmente
        const residentesPorCelda = Math.floor(totalResidentes / (timeBlocks.length * days.length));
        const accesosResidentes = Math.min(residentesPorCelda, residentes.length - (blockIndex * days.length + dayIndex) * residentesPorCelda);
        
        console.log(`📊 Celda ${day} ${block.period}: ${visitasDelDia} visitas, ${entregasDelDia} entregas, ${accesosResidentes} residentes`);

        // Solo usar datos reales, sin simulaciones
        const totalAccesos = visitasDelDia + entregasDelDia + accesosResidentes;

        heatMapData.push({
          day,
          timeBlock: block.period,
          activity: totalAccesos,
          period: block.period,
          visitas: visitasDelDia,
          entregas: entregasDelDia,
          residentes: accesosResidentes
        });
      });
    });

    return heatMapData;
  },

  /**
   * Calcular estadísticas del mapa de calor
   */
  calculateStats(heatMapData: HeatMapData[]): HeatMapStats {
    const totalAccesos = heatMapData.reduce((sum, item) => sum + item.activity, 0);
    
    // Encontrar pico de actividad
    let picoActividad = { dia: '', hora: '', accesos: 0 };
    heatMapData.forEach(item => {
      if (item.activity > picoActividad.accesos) {
        picoActividad = {
          dia: item.day,
          hora: item.period,
          accesos: item.activity
        };
      }
    });

    const promedioDiario = totalAccesos / 7; // 7 días

    return {
      totalAccesos,
      picoActividad,
      promedioDiario: Math.round(promedioDiario * 100) / 100
    };
  }
};
