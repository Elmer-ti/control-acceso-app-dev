/**
 * Inicializador del Servicio de Sincronización Automática
 * Solo se ejecuta en el servidor en producción
 */

import { syncAutomaticoService } from '@/app/services/sync-automatico.service';

let isInitialized = false;

export async function initializeSyncService() {
  // Solo ejecutar en producción y no durante el build
  if (process.env.NODE_ENV !== 'production' || process.env.NEXT_PHASE) {
    return;
  }

  if (isInitialized) {
    console.log('⚠️ El servicio de sincronización ya está inicializado');
    return;
  }

  try {
    console.log('🚀 Inicializando servicio de sincronización automática...');
    
    // Iniciar el servicio de sincronización automática
    await syncAutomaticoService.iniciar();
    
    isInitialized = true;
    console.log('✅ Servicio de sincronización automática inicializado correctamente');
    
    // Mostrar estadísticas cada 5 minutos
    setInterval(() => {
      const stats = syncAutomaticoService.getStats();
      console.log(`\n📊 [SYNC] Estadísticas del sincronizador:`);
      console.log(`   🔄 Sincronizaciones totales: ${stats.totalSyncs}`);
      console.log(`   ✅ Visitas creadas: ${stats.visitasCreadas}`);
      console.log(`   ✅ Visitas actualizadas: ${stats.visitasActualizadas}`);
      console.log(`   ❌ Errores: ${stats.errores}`);
      console.log(`   🕐 Última sincronización: ${stats.lastSync ? stats.lastSync.toLocaleString() : 'Nunca'}`);
    }, 300000); // 5 minutos

  } catch (error) {
    console.error('❌ Error inicializando servicio de sincronización:', error);
  }
}

// Inicializar automáticamente solo en producción
if (typeof window === 'undefined' && process.env.NODE_ENV === 'production' && !process.env.NEXT_PHASE) {
  // Solo ejecutar en el servidor en producción, no durante el build
  initializeSyncService().catch(console.error);
}
