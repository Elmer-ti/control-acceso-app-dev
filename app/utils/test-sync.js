/**
 * Script de prueba para verificar la sincronización de visitas
 * Sistema de Control de Acceso V2
 * 
 * Este script permite probar la sincronización sin afectar datos reales
 */

const testSync = async () => {
  console.log('🧪 Iniciando prueba de sincronización...');
  
  try {
    // Simular datos de entradasalida
    const mockEntradasalidaData = [
      {
        id: 1,
        rut: '12345678-9',
        fecha: '2024-01-15T08:30:00.000Z',
        i_o: 'I',
        created_at: '2024-01-15T08:30:00.000Z'
      },
      {
        id: 2,
        rut: '12345678-9',
        fecha: '2024-01-15T18:45:00.000Z',
        i_o: 'O',
        created_at: '2024-01-15T18:45:00.000Z'
      },
      {
        id: 3,
        rut: '98765432-1',
        fecha: '2024-01-16T09:15:00.000Z',
        i_o: 'I',
        created_at: '2024-01-16T09:15:00.000Z'
      }
    ];

    console.log('📊 Datos de prueba:', mockEntradasalidaData);

    // Probar utilidades de fechas
    const { parseEntradasalidaDate, getCurrentLocalDateTime } = require('./date.utils.ts');

    console.log('🕐 Probando utilidades de fechas...');
    
    mockEntradasalidaData.forEach((registro, index) => {
      const { fecha, hora } = parseEntradasalidaDate(registro.fecha);
      console.log(`   Registro ${index + 1}:`);
      console.log(`     Fecha original: ${registro.fecha}`);
      console.log(`     Fecha normalizada: ${fecha}`);
      console.log(`     Hora normalizada: ${hora}`);
      console.log(`     RUT: ${registro.rut}`);
      console.log(`     Tipo: ${registro.i_o}`);
      console.log('');
    });

    const { fecha: fechaActual, hora: horaActual } = getCurrentLocalDateTime();
    console.log('🕐 Fecha y hora actuales:');
    console.log(`   Fecha: ${fechaActual}`);
    console.log(`   Hora: ${horaActual}`);

    console.log('✅ Prueba de sincronización completada exitosamente');
    
  } catch (error) {
    console.error('❌ Error en prueba de sincronización:', error);
  }
};

// Ejecutar si se llama directamente
if (require.main === module) {
  testSync();
}

module.exports = { testSync };
