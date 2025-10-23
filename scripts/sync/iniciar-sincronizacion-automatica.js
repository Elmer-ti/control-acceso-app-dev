/**
 * Script para iniciar el sistema de sincronización automática de forma independiente
 * Útil para ejecutar en un servidor separado o como servicio
 */

const { SincronizadorAutomatico } = require('./sistema-sincronizacion-automatica');

async function main() {
  console.log('🚀 Iniciando sistema de sincronización automática independiente...');
  
  const sincronizador = new SincronizadorAutomatico();
  
  try {
    // Iniciar el sincronizador
    await sincronizador.iniciar();
    
    console.log('✅ Sistema de sincronización automática iniciado correctamente');
    console.log('📊 El sistema se ejecutará cada 30 segundos');
    console.log('🛑 Presiona Ctrl+C para detener');
    
    // Mantener el proceso activo
    process.stdin.resume();
    
  } catch (error) {
    console.error('❌ Error iniciando sincronizador:', error);
    process.exit(1);
  }
}

// Manejar señales de terminación
process.on('SIGINT', async () => {
  console.log('\n🛑 Deteniendo sistema de sincronización automática...');
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n🛑 Deteniendo sistema de sincronización automática...');
  process.exit(0);
});

// Ejecutar
main().catch(console.error);

