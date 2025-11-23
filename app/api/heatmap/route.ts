import { NextRequest, NextResponse } from 'next/server';
import { actualizarHeatmapAccesos } from '@/app/services/heatmap-update.service';

export async function GET(_request: NextRequest) {
  try {
    const result = await actualizarHeatmapAccesos();

    // Preparar respuesta con metadatos
    // 🔧 CORRECCIÓN: Incluir visitasHoy en stats para que coincida con la card
    const statsConVisitasHoy = {
      ...result.stats,
      visitasHoy: result.meta.visitasHoy || 0
    };
    
    const response = {
      success: true,
      data: result.heatMapData,
      stats: statsConVisitasHoy,
      meta: result.meta
    };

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
