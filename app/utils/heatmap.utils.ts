/**
 * Utilidades para el heatmap de accesos
 * Sistema de Control de Acceso V2
 */

// Determinar bloque horario desde hora (0-23)
export const obtenerBloqueHorario = (hora: number): string => {
  if (hora >= 0 && hora <= 3) return '00:00-03:59';
  if (hora >= 4 && hora <= 7) return '04:00-07:59';
  if (hora >= 8 && hora <= 11) return '08:00-11:59';
  if (hora >= 12 && hora <= 15) return '12:00-15:59';
  if (hora >= 16 && hora <= 19) return '16:00-19:59';
  if (hora >= 20 && hora <= 23) return '20:00-23:59';
  return '00:00-03:59'; // fallback
};

// Obtener día de la semana en formato español
export const obtenerDiaSemana = (fecha: Date): string => {
  const dias = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  const diaIndex = fecha.getDay(); // 0=Dom, 1=Lun, 2=Mar, 3=Mié, 4=Jue, 5=Vie, 6=Sáb
  // Mapear: 0=Dom->6, 1=Lun->0, 2=Mar->1, 3=Mié->2, 4=Jue->3, 5=Vie->4, 6=Sáb->5
  const mapeo = [6, 0, 1, 2, 3, 4, 5];
  return dias[mapeo[diaIndex]];
};

// Inicializar matriz vacía con todos los bloques en 0
export const inicializarMatriz = () => {
  const dias = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  const bloques = [
    '00:00-03:59', '04:00-07:59', '08:00-11:59',
    '12:00-15:59', '16:00-19:59', '20:00-23:59'
  ];
  
  const matriz: { [key: string]: { [key: string]: number } } = {};
  dias.forEach(dia => {
    matriz[dia] = {};
    bloques.forEach(bloque => {
      matriz[dia][bloque] = 0;
    });
  });
  return matriz;
};

// Función para colores del heatmap
export const obtenerClaseColor = (valor: number): string => {
  if (valor === 0) return 'color-0';
  if (valor <= 20) return 'color-20';
  if (valor <= 50) return 'color-50';
  if (valor <= 100) return 'color-100';
  if (valor <= 150) return 'color-150';
  return 'color-200';
};

// Función para obtener intensidad de color (0-1)
export const obtenerIntensidadColor = (activity: number, maxActivity: number): number => {
  if (maxActivity === 0) return 0;
  return Math.min(activity / maxActivity, 1);
};

// Calcular estadísticas del heatmap
export const calcularEstadisticasHeatmap = (heatMapData: any[]) => {
  const totalAccesos = heatMapData.reduce((sum, item) => sum + item.activity, 0);
  const celdasConActividad = heatMapData.filter(celda => celda.activity > 0).length;
  const maxActivity = Math.max(...heatMapData.map(celda => celda.activity), 0);
  
  return {
    totalAccesos,
    celdasConActividad,
    maxActivity,
    promedioPorCelda: totalAccesos / heatMapData.length
  };
};

// Calcular fechas de la semana actual
export const calcularFechasSemana = () => {
  const hoy = new Date();
  const diaSemana = hoy.getDay();
  const lunesEstaSemana = new Date(hoy);
  lunesEstaSemana.setDate(hoy.getDate() - (diaSemana === 0 ? 6 : diaSemana - 1));
  lunesEstaSemana.setHours(0, 0, 0, 0);
  
  const domingoEstaSemana = new Date(lunesEstaSemana);
  domingoEstaSemana.setDate(lunesEstaSemana.getDate() + 6);
  domingoEstaSemana.setHours(23, 59, 59, 999);
  
  return {
    fechaInicio: lunesEstaSemana,
    fechaFin: domingoEstaSemana,
    lunesEstaSemana
  };
};
