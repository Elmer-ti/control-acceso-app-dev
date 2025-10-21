/**
 * API Route: Heat Map Data
 * Endpoint específico para obtener datos del mapa de calor
 * Utiliza timestamps reales de la base de datos
 */

import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/lib/supabase';

export async function GET(_request: NextRequest) {
  try {
    const { searchParams } = new URL(_request.url);
    const days = parseInt(searchParams.get('days') || '7');
    
    console.log('🔄 Obteniendo datos del heat map para los últimos', days, 'días...');
    
    const supabase = supabaseAdmin();
    
    // Obtener datos de los últimos N días
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    console.log('📅 Rango de fechas:', startDate.toISOString(), 'a', new Date().toISOString());
    
    // Obtener datos de accesos reales de la tabla entradasalida
    const { data: accesos, error: accesosError } = await supabase
      .from('entradasalida')
      .select('id, rut, fecha, i_o, created_at')
      .gte('created_at', startDate.toISOString())
      .order('created_at', { ascending: false });
    
    if (accesosError) {
      console.error('❌ Error al obtener accesos:', accesosError);
    }
    
    console.log('📊 Datos obtenidos:');
    console.log(`   🚪 Accesos totales: ${accesos?.length || 0}`);
    
    // Debug: Mostrar algunos accesos para verificar
    if (accesos && accesos.length > 0) {
      console.log('🔍 Primeros 3 accesos:');
      accesos.slice(0, 3).forEach((acceso, index) => {
        console.log(`   ${index + 1}. ID: ${acceso.id}, RUT: ${acceso.rut}, Fecha: ${acceso.fecha}, Created: ${acceso.created_at}, I/O: ${acceso.i_o}`);
      });
    } else {
      console.log('⚠️ No se encontraron accesos en el rango de fechas');
    }
    
    // Procesar datos para el heat map usando datos reales de accesos
    const heatMapData = processHeatMapDataFromAccesos(accesos || []);
    
    // Calcular estadísticas
    const stats = calculateHeatMapStats(heatMapData);
    
    console.log('✅ Heat map generado con', heatMapData.length, 'celdas');
    
    return NextResponse.json({
      success: true,
      data: heatMapData,
      stats,
      meta: {
        days,
        startDate: startDate.toISOString(),
        endDate: new Date().toISOString(),
        totalAccesos: accesos?.length || 0
      }
    });
    
  } catch (error) {
    console.error('❌ Error en GET /api/heatmap:', error);
    return NextResponse.json({ 
      success: false, 
      message: 'Error interno del servidor',
      error: error instanceof Error ? error.message : 'Error desconocido'
    }, { status: 500 });
  }
}

/**
 * Procesar datos de accesos reales para generar el heat map
 */
function processHeatMapDataFromAccesos(accesos: any[]): any[] {
  const days = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  const timeBlocks = [
    { start: 0, end: 4, period: '00:00-03:59' },
    { start: 4, end: 8, period: '04:00-07:59' },
    { start: 8, end: 12, period: '08:00-11:59' },
    { start: 12, end: 16, period: '12:00-15:59' },
    { start: 16, end: 20, period: '16:00-19:59' },
    { start: 20, end: 24, period: '20:00-23:59' },
  ];

  const heatMapData: any[] = [];

  // Inicializar contadores para cada celda
  timeBlocks.forEach((block) => {
    days.forEach((day) => {
      heatMapData.push({
        day,
        timeBlock: block.period,
        activity: 0,
        period: block.period,
        accesos: 0
      });
    });
  });

  // Procesar accesos reales usando timestamps de la tabla entradasalida
  accesos.forEach((acceso, index) => {
    // Usar created_at como timestamp principal, con fallback a fecha
    const timestamp = new Date(acceso.created_at || acceso.fecha);
    const dayOfWeek = timestamp.getDay(); // 0 = Domingo, 1 = Lunes, etc.
    const hour = timestamp.getHours();
    
    // Debug: Mostrar los primeros 5 accesos procesados
    if (index < 5) {
      console.log(`🔍 Procesando acceso ${index + 1}: ${acceso.rut} - ${timestamp.toISOString()} - Día: ${dayOfWeek}, Hora: ${hour}`);
    }
    
    // Convertir día de la semana (0-6) a índice del array (0-6)
    const dayIndex = dayOfWeek === 0 ? 6 : dayOfWeek - 1; // Domingo = 6, Lunes = 0
    
    // Encontrar el bloque de tiempo correspondiente
    const blockIndex = timeBlocks.findIndex(block => hour >= block.start && hour < block.end);
    
    if (blockIndex !== -1) {
      const cellIndex = dayIndex * timeBlocks.length + blockIndex;
      if (heatMapData[cellIndex]) {
        heatMapData[cellIndex].accesos++;
        heatMapData[cellIndex].activity++;
        
        // Debug: Mostrar cuando se agrega actividad
        if (index < 5) {
          console.log(`   ✅ Agregado a celda: ${heatMapData[cellIndex].day} ${heatMapData[cellIndex].period} (índice: ${cellIndex})`);
        }
      }
    } else {
      // Debug: Mostrar si no se encuentra bloque
      if (index < 5) {
        console.log(`   ⚠️ No se encontró bloque para hora ${hour}`);
      }
    }
  });

  // Log de resultados para debugging
  console.log('📊 Resultados del heat map con datos reales:');
  heatMapData.forEach((cell) => {
    if (cell.activity > 0) {
      console.log(`📈 ${cell.day} ${cell.period}: ${cell.activity} accesos`);
    }
  });

  return heatMapData;
}


/**
 * Calcular estadísticas del heat map
 */
function calculateHeatMapStats(heatMapData: any[]): any {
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
