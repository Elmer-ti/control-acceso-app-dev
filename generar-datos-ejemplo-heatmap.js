/**
 * Script para generar datos de ejemplo realistas para el heat map
 * Simula patrones de actividad típicos de un sistema de control de acceso
 */

/**
 * Generar datos de ejemplo para el heat map
 */
function generateSampleHeatMapData() {
  const days = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  const timeBlocks = [
    { start: 0, end: 4, period: '00:00-03:59' },
    { start: 4, end: 8, period: '04:00-07:59' },
    { start: 8, end: 12, period: '08:00-11:59' },
    { start: 12, end: 16, period: '12:00-15:59' },
    { start: 16, end: 20, period: '16:00-19:59' },
    { start: 20, end: 24, period: '20:00-23:59' },
  ];

  const heatMapData = [];

  // Patrones de actividad realistas basados en comportamiento típico
  const activityPatterns = {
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

  console.log('🔄 Generando datos de ejemplo para el heat map...');

  timeBlocks.forEach((block) => {
    days.forEach((day, dayIndex) => {
      // Determinar si es día laboral o fin de semana
      const isWeekend = dayIndex >= 5; // Sáb (5) y Dom (6)
      const pattern = isWeekend ? activityPatterns.weekend : activityPatterns.weekday;
      
      // Obtener datos del patrón
      const data = pattern[block.period] || { visitas: 0, entregas: 0, residentes: 0 };
      
      // Agregar variación aleatoria realista (±15%)
      const variation = 0.85 + Math.random() * 0.3; // 0.85 a 1.15
      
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

  return heatMapData;
}

/**
 * Mostrar estadísticas de los datos generados
 */
function showStatistics(heatMapData) {
  console.log('\n📊 Estadísticas de los datos de ejemplo:');
  
  const totalAccesos = heatMapData.reduce((sum, item) => sum + item.activity, 0);
  const totalVisitas = heatMapData.reduce((sum, item) => sum + item.visitas, 0);
  const totalEntregas = heatMapData.reduce((sum, item) => sum + item.entregas, 0);
  const totalResidentes = heatMapData.reduce((sum, item) => sum + item.residentes, 0);
  
  console.log(`📈 Total de accesos: ${totalAccesos}`);
  console.log(`👥 Visitas: ${totalVisitas}`);
  console.log(`📦 Entregas: ${totalEntregas}`);
  console.log(`🏠 Residentes: ${totalResidentes}`);
  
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
  
  console.log(`🔥 Pico de actividad: ${picoActividad.dia} ${picoActividad.hora} (${picoActividad.accesos} accesos)`);
  
  // Mostrar distribución por días
  console.log('\n📅 Distribución por días:');
  const days = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  days.forEach(day => {
    const dayData = heatMapData.filter(item => item.day === day);
    const dayTotal = dayData.reduce((sum, item) => sum + item.activity, 0);
    console.log(`   ${day}: ${dayTotal} accesos`);
  });
}

/**
 * Mostrar datos detallados del heat map
 */
function showDetailedData(heatMapData) {
  console.log('\n📋 Datos detallados del heat map:');
  console.log('Día\t\tHorario\t\t\tAccesos\tVisitas\tEntregas\tResidentes');
  console.log('─'.repeat(80));
  
  heatMapData.forEach((cell) => {
    if (cell.activity > 0) {
      console.log(`${cell.day}\t\t${cell.period}\t\t${cell.activity}\t${cell.visitas}\t${cell.entregas}\t\t${cell.residentes}`);
    }
  });
}

/**
 * Generar datos de ejemplo y mostrarlos
 */
function main() {
  console.log('🚀 Generador de datos de ejemplo para Heat Map');
  console.log('=' .repeat(50));
  
  const heatMapData = generateSampleHeatMapData();
  
  showStatistics(heatMapData);
  showDetailedData(heatMapData);
  
  console.log('\n✅ Datos de ejemplo generados exitosamente!');
  console.log('💡 Estos datos se pueden usar para rellenar el heat map del dashboard');
}

// Ejecutar si es llamado directamente
if (require.main === module) {
  main();
}

module.exports = {
  generateSampleHeatMapData,
  showStatistics,
  showDetailedData
};


