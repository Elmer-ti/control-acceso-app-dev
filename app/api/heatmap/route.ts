import { NextRequest, NextResponse } from 'next/server';
import { actualizarHeatmapAccesos } from '@/app/services/heatmap-update.service';

export async function GET(request: NextRequest) {
  try {
    console.log('🔄 [HEATMAP API] Iniciando consulta de heatmap...');
    
    // Obtener parámetros de la URL
    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get('days') || '7');
    
    console.log(`📊 [HEATMAP API] Consultando datos de los últimos ${days} días`);
    
    // Verificar conexión a Supabase
    console.log('🔍 [HEATMAP API] Verificando conexión a Supabase...');
    
    // Usar el servicio de actualización del heatmap
    console.log('🔄 [HEATMAP API] Llamando a actualizarHeatmapAccesos...');
    const result = await actualizarHeatmapAccesos();
    
    console.log('✅ [HEATMAP API] Heat map actualizado con', result.heatMapData.length, 'celdas');

    // Preparar respuesta con metadatos
    const response = {
      success: true,
      data: result.heatMapData,
      stats: result.stats,
      meta: result.meta
    };

    console.log('📤 [HEATMAP API] Enviando respuesta exitosa');
    return NextResponse.json(response, {
      status: 200,
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      }
    });

  } catch (error) {
    console.error('❌ [HEATMAP API] Error detallado:', {
      message: error instanceof Error ? error.message : 'Error desconocido',
      stack: error instanceof Error ? error.stack : undefined,
      name: error instanceof Error ? error.name : undefined
    });
    
    return NextResponse.json(
      { 
        success: false, 
        error: 'Error interno del servidor',
        details: error instanceof Error ? error.message : 'Error desconocido',
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    );
  }
}