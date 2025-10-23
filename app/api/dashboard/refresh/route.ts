/**
 * API para forzar la actualización del dashboard
 */

import { NextResponse } from 'next/server';
import { dashboardService } from '@/app/services/dashboard.service';

export async function POST() {
  try {
    // Invalidar caché del dashboard
    dashboardService.invalidateStatsCache();
    
    return NextResponse.json({
      success: true,
      message: 'Caché del dashboard invalidado correctamente'
    });
  } catch (error) {
    console.error('Error invalidando caché del dashboard:', error);
    return NextResponse.json(
      { success: false, error: 'Error invalidando caché' },
      { status: 500 }
    );
  }
}
