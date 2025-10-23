/**
 * Script para inicializar el servicio de sincronización automática
 * Se ejecuta solo en producción
 */

const { syncAutomaticoService } = require('../app/services/sync-automatico.service');

async function startSyncService() {
  try {
    console.log('🚀 Iniciando servicio de sincronización automática...');
    await syncAutomaticoService.iniciar();
    console.log('✅ Servicio de sincronización iniciado correctamente');
  } catch (error) {
    console.error('❌ Error iniciando servicio de sincronización:', error);
    process.exit(1);
  }
}

// Solo ejecutar si estamos en producción
if (process.env.NODE_ENV === 'production') {
  startSyncService();
} else {
  console.log('⚠️ El servicio de sincronización solo se ejecuta en producción');
}
