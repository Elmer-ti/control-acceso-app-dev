/**
 * API Route: Heat Map Data
 * Endpoint específico para obtener datos del mapa de calor
 * Utiliza timestamps reales de la base de datos
 */

import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/lib/supabase';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get('days') || '7');
    
    console.log('🔄 Obteniendo datos del heat map para los últimos', days, 'días...');
    
    const supabase = supabaseAdmin();
    
    // Obtener datos de los últimos N días
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    console.log('📅 Rango de fechas:', startDate.toISOString(), 'a', new Date().toISOString());
    
    // Obtener visitas de los últimos días
    const { data: visitas, error: visitasError } = await supabase
      .from('visitas')
      .select('id, created_at, updated_at')
      .gte('created_at', startDate.toISOString())
      .order('created_at', { ascending: false });
    
    if (visitasError) {
      console.error('❌ Error al obtener visitas:', visitasError);
    }
    
    // Obtener entregas de los últimos días
    const { data: entregas, error: entregasError } = await supabase
      .from('entregas_servicios')
      .select('id, created_at, updated_at')
      .gte('created_at', startDate.toISOString())
      .order('created_at', { ascending: false });
    
    if (entregasError) {
      console.error('❌ Error al obtener entregas:', entregasError);
    }
    
    // Obtener residentes de los últimos días
    const { data: residentes, error: residentesError } = await supabase
      .from('residentes')
      .select('id, created_at, updated_at')
      .gte('created_at', startDate.toISOString())
      .order('created_at', { ascending: false });
    
    if (residentesError) {
      console.error('❌ Error al obtener residentes:', residentesError);
    }
    
    console.log('📊 Datos obtenidos:');
    console.log(`   📋 Visitas: ${visitas?.length || 0}`);
    console.log(`   📦 Entregas: ${entregas?.length || 0}`);
    console.log(`   👥 Residentes: ${residentes?.length || 0}`);
    
    // Procesar datos para el heat map
    const heatMapData = processHeatMapData(visitas || [], entregas || [], residentes || []);
    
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
        totalVisitas: visitas?.length || 0,
        totalEntregas: entregas?.length || 0,
        totalResidentes: residentes?.length || 0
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
 * Procesar datos para generar el heat map
 */
function processHeatMapData(visitas: any[], entregas: any[], residentes: any[]): any[] {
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
        visitas: 0,
        entregas: 0,
        residentes: 0
      });
    });
  });

  // Procesar visitas usando timestamps reales
  visitas.forEach((visita) => {
    const timestamp = new Date(visita.created_at || visita.updated_at);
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
  });

  // Procesar entregas usando timestamps reales
  entregas.forEach((entrega) => {
    const timestamp = new Date(entrega.created_at || entrega.updated_at);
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
  });

  // Procesar residentes usando timestamps reales
  residentes.forEach((residente) => {
    const timestamp = new Date(residente.created_at || residente.updated_at);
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
  });

  // Log de resultados para debugging
  console.log('📊 Resultados del heat map:');
  heatMapData.forEach((cell) => {
    if (cell.activity > 0) {
      console.log(`📈 ${cell.day} ${cell.period}: ${cell.activity} accesos (${cell.visitas} visitas, ${cell.entregas} entregas, ${cell.residentes} residentes)`);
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
