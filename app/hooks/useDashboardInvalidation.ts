/**
 * Hook para invalidar el caché del dashboard cuando se realicen cambios
 * ControlAcceso V2
 */

import { useEffect } from 'react';
import { dashboardService } from '@/app/services/dashboard.service';

/**
 * Hook que invalida el caché del dashboard cuando se detectan cambios
 * @param dependencies - Array de dependencias que cuando cambien invalidarán el caché
 */
export function useDashboardInvalidation(dependencies: any[] = []) {
  useEffect(() => {
    // Invalidar caché del dashboard cuando cambien las dependencias
    dashboardService.invalidateStatsCache();
  }, dependencies);
}

/**
 * Hook específico para invalidar después de operaciones CRUD
 * @param operation - Tipo de operación realizada
 * @param entity - Entidad afectada (visitas, entregas, etc.)
 */
export function useDashboardInvalidationAfterOperation(
  operation: 'create' | 'update' | 'delete',
  entity: 'visitas' | 'entregas' | 'residentes' | 'usuarios'
) {
  useEffect(() => {
    console.log(`🔄 Invalidando dashboard después de ${operation} en ${entity}`);
    dashboardService.invalidateStatsCache();
  }, [operation, entity]);
}

