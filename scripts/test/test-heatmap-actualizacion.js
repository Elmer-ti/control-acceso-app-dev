/**
 * Script de prueba para verificar la actualización automática del heatmap
 * Ejecutar con: node test-heatmap-actualizacion.js
 */

const fetch = require('node-fetch');

async function testHeatmapAPI() {
  console.log('🧪 [TEST] Iniciando prueba de actualización automática del heatmap...');
  
  try {
    // Simular token de autenticación (reemplazar con token real)
    const token = 'test-token-123';
    
    // Probar endpoint del heatmap
    const response = await fetch('http://localhost:3000/api/heatmap?days=7', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache'
      }
    });
    
    console.log('📡 [TEST] Respuesta HTTP:', response.status, response.statusText);
    
    if (!response.ok) {
      throw new Error(`Error HTTP: ${response.status}`);
    }
    
    const result = await response.json();
    console.log('📊 [TEST] Resultado de la API:', {
      success: result.success,
      dataLength: result.data?.length || 0,
      totalAccesos: result.stats?.totalAccesos || 0,
      ultimaActualizacion: result.meta?.ultimaActualizacion
    });
    
    // Verificar estructura de datos
    if (result.success && result.data) {
      console.log('✅ [TEST] Estructura de datos verificada:');
      
      // Verificar que tenemos 42 celdas (7 días x 6 bloques)
      const expectedCells = 7 * 6; // 42 celdas
      if (result.data.length === expectedCells) {
        console.log(`✅ [TEST] Número correcto de celdas: ${result.data.length}/${expectedCells}`);
      } else {
        console.log(`❌ [TEST] Número incorrecto de celdas: ${result.data.length}/${expectedCells}`);
      }
      
      // Verificar estructura de cada celda
      const sampleCell = result.data[0];
      console.log('🔍 [TEST] Estructura de celda de muestra:', {
        day: sampleCell.day,
        timeBlock: sampleCell.timeBlock,
        activity: sampleCell.activity,
        period: sampleCell.period,
        accesos: sampleCell.accesos
      });
      
      // Verificar que los días están en el formato correcto
      const diasEsperados = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
      const diasEncontrados = [...new Set(result.data.map(cell => cell.day))];
      const diasCorrectos = diasEsperados.every(dia => diasEncontrados.includes(dia));
      
      if (diasCorrectos) {
        console.log('✅ [TEST] Días de la semana correctos:', diasEncontrados);
      } else {
        console.log('❌ [TEST] Días de la semana incorrectos:', diasEncontrados);
      }
      
      // Verificar que los bloques horarios están en el formato correcto
      const bloquesEsperados = [
        '00:00-03:59', '04:00-07:59', '08:00-11:59',
        '12:00-15:59', '16:00-19:59', '20:00-23:59'
      ];
      const bloquesEncontrados = [...new Set(result.data.map(cell => cell.period))];
      const bloquesCorrectos = bloquesEsperados.every(bloque => bloquesEncontrados.includes(bloque));
      
      if (bloquesCorrectos) {
        console.log('✅ [TEST] Bloques horarios correctos:', bloquesEncontrados);
      } else {
        console.log('❌ [TEST] Bloques horarios incorrectos:', bloquesEncontrados);
      }
      
      // Mostrar celdas con actividad
      const celdasConActividad = result.data.filter(cell => cell.activity > 0);
      console.log(`📊 [TEST] Celdas con actividad: ${celdasConActividad.length}/${result.data.length}`);
      
      if (celdasConActividad.length > 0) {
        console.log('🔍 [TEST] Primeras 5 celdas con actividad:');
        celdasConActividad.slice(0, 5).forEach((cell, index) => {
          console.log(`   ${index + 1}. ${cell.day} ${cell.period}: ${cell.activity} accesos`);
        });
      }
      
      // Verificar estadísticas
      if (result.stats) {
        console.log('📊 [TEST] Estadísticas:', {
          totalAccesos: result.stats.totalAccesos,
          picoActividad: result.stats.picoActividad,
          promedioDiario: result.stats.promedioDiario
        });
      }
      
    } else {
      console.log('❌ [TEST] Error en la respuesta:', result.error);
    }
    
    console.log('✅ [TEST] Prueba completada exitosamente');
    
  } catch (error) {
    console.error('❌ [TEST] Error en la prueba:', error.message);
  }
}

// Ejecutar prueba
testHeatmapAPI();
