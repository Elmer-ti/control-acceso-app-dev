/**
 * API para gestionar el servicio de sincronización automática
 */

import { NextRequest, NextResponse } from 'next/server';
import { syncAutomaticoService } from '@/app/services/sync-automatico.service';

export async function GET() {
  try {
    const stats = syncAutomaticoService.getStats();
    
    return NextResponse.json({
      success: true,
      data: {
        stats,
        message: 'Estadísticas del servicio de sincronización'
      }
    });
  } catch (error) {
    console.error('Error obteniendo estadísticas de sincronización:', error);
    return NextResponse.json(
      { success: false, error: 'Error obteniendo estadísticas' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action } = body;

    switch (action) {
      case 'start':
        await syncAutomaticoService.iniciar();
        return NextResponse.json({
          success: true,
          message: 'Servicio de sincronización iniciado'
        });

      case 'stop':
        await syncAutomaticoService.detener();
        return NextResponse.json({
          success: true,
          message: 'Servicio de sincronización detenido'
        });

      case 'sync':
        await syncAutomaticoService.forzarSincronizacion();
        return NextResponse.json({
          success: true,
          message: 'Sincronización forzada ejecutada'
        });

      default:
        return NextResponse.json(
          { success: false, error: 'Acción no válida' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Error ejecutando acción de sincronización:', error);
    return NextResponse.json(
      { success: false, error: 'Error ejecutando acción' },
      { status: 500 }
    );
  }
}
