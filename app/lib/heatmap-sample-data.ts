/**
 * Configuración de datos de ejemplo para el heat map
 * Patrones realistas de actividad en un sistema de control de acceso
 */

export interface SampleDataConfig {
  weekday: Record<string, { visitas: number; entregas: number; residentes: number }>;
  weekend: Record<string, { visitas: number; entregas: number; residentes: number }>;
}

export const HEATMAP_SAMPLE_CONFIG: SampleDataConfig = {
  // Días laborales (Lun-Vie) - Mayor actividad
  weekday: {
    '00:00-03:59': { visitas: 2, entregas: 1, residentes: 1 }, // Madrugada - Mínima actividad
    '04:00-07:59': { visitas: 8, entregas: 5, residentes: 3 }, // Mañana temprano - Entrada de personal
    '08:00-11:59': { visitas: 25, entregas: 18, residentes: 12 }, // Mañana - Pico de actividad
    '12:00-15:59': { visitas: 22, entregas: 15, residentes: 10 }, // Tarde - Actividad media
    '16:00-19:59': { visitas: 28, entregas: 20, residentes: 15 }, // Tarde-noche - Pico máximo
    '20:00-23:59': { visitas: 12, entregas: 8, residentes: 6 } // Noche - Actividad reducida
  },
  // Fin de semana (Sáb-Dom) - Menor actividad
  weekend: {
    '00:00-03:59': { visitas: 1, entregas: 0, residentes: 1 }, // Madrugada - Mínima
    '04:00-07:59': { visitas: 3, entregas: 2, residentes: 2 }, // Mañana temprano - Mínima
    '08:00-11:59': { visitas: 15, entregas: 10, residentes: 8 }, // Mañana - Actividad moderada
    '12:00-15:59': { visitas: 18, entregas: 12, residentes: 9 }, // Tarde - Actividad moderada
    '16:00-19:59': { visitas: 20, entregas: 14, residentes: 11 }, // Tarde-noche - Pico del fin de semana
    '20:00-23:59': { visitas: 8, entregas: 5, residentes: 4 } // Noche - Actividad reducida
  }
};

export const TIME_BLOCKS = [
  { start: 0, end: 4, period: '00:00-03:59' },
  { start: 4, end: 8, period: '04:00-07:59' },
  { start: 8, end: 12, period: '08:00-11:59' },
  { start: 12, end: 16, period: '12:00-15:59' },
  { start: 16, end: 20, period: '16:00-19:59' },
  { start: 20, end: 24, period: '20:00-23:59' },
];

export const DAYS_OF_WEEK = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

/**
 * Generar variación aleatoria realista
 */
export function generateVariation(): number {
  // Variación entre 0.85 y 1.15 (±15%)
  return 0.85 + Math.random() * 0.3;
}

/**
 * Determinar si es fin de semana
 */
export function isWeekend(dayIndex: number): boolean {
  return dayIndex >= 5; // Sáb (5) y Dom (6)
}

/**
 * Obtener patrón de actividad según el día
 */
export function getActivityPattern(dayIndex: number): Record<string, { visitas: number; entregas: number; residentes: number }> {
  return isWeekend(dayIndex) ? HEATMAP_SAMPLE_CONFIG.weekend : HEATMAP_SAMPLE_CONFIG.weekday;
}


