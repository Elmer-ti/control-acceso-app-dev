/**
 * Script para verificar los datos que está recibiendo el heatmap
 * Sistema de Control de Acceso V2
 */

const fetch = require('node-fetch');

async function verificarDatosHeatmap() {
  console.log('🔍 VERIFICANDO DATOS DEL HEATMAP\n');
  console.log('=' .repeat(60));

  try {
    // Simular una llamada a la API del heatmap
    const response = await fetch('http://localhost:3000/api/heatmap?days=7', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      }
    });

    if (!response.ok) {
      console.error(`❌ Error HTTP: ${response.status} ${response.statusText}`);
      return;
    }

    const data = await response.json();
    
    if (!data.success) {
      console.error('❌ Error en la respuesta de la API:', data.error);
      return;
    }

    console.log('✅ API del heatmap respondió correctamente\n');

    // Analizar los datos recibidos
    const heatMapData = data.data || [];
    const stats = data.stats || {};
    const meta = data.meta || {};

    console.log('📊 DATOS DEL HEATMAP:');
    console.log('-'.repeat(30));
    console.log(`📈 Total de celdas: ${heatMapData.length}`);
    console.log(`📊 Total de accesos: ${stats.totalAccesos || 0}`);
    console.log(`📅 Rango de fechas: ${meta.startDate} a ${meta.endDate}`);
    console.log(`🔄 Última actualización: ${meta.ultimaActualizacion}`);

    console.log('\n📋 FUENTES DE DATOS:');
    console.log('-'.repeat(30));
    console.log(`🚪 Accesos entradasalida: ${meta.accesosEntradaSalida || 0}`);
    console.log(`👥 Visitas: ${meta.visitas || 0}`);
    console.log(`📦 Entregas y servicios: ${meta.entregasServicios || 0}`);
    console.log(`📊 Total combinado: ${meta.totalAccesos || 0}`);

    // Mostrar celdas con actividad
    const celdasConActividad = heatMapData.filter(celda => celda.activity > 0);
    
    console.log('\n🎯 CELDAS CON ACTIVIDAD:');
    console.log('-'.repeat(30));
    
    if (celdasConActividad.length === 0) {
      console.log('❌ No hay celdas con actividad en el heatmap');
    } else {
      console.log(`✅ ${celdasConActividad.length} celdas con actividad:`);
      celdasConActividad.forEach((celda, index) => {
        console.log(`   ${index + 1}. ${celda.day} ${celda.timeBlock}: ${celda.activity} accesos`);
        if (celda.detalles) {
          console.log(`      - Entradasalida: ${celda.detalles.entradasalida || 0}`);
          console.log(`      - Visitas: ${celda.detalles.visita || 0}`);
          console.log(`      - Entregas: ${celda.detalles.entrega_servicio || 0}`);
        }
      });
    }

    // Verificar pico de actividad
    if (stats.picoActividad) {
      console.log('\n🔥 PICO DE ACTIVIDAD:');
      console.log('-'.repeat(30));
      console.log(`📅 Día: ${stats.picoActividad.dia}`);
      console.log(`⏰ Hora: ${stats.picoActividad.hora}`);
      console.log(`📊 Accesos: ${stats.picoActividad.accesos}`);
    }

    // Verificar promedio diario
    if (stats.promedioDiario) {
      console.log('\n📈 ESTADÍSTICAS:');
      console.log('-'.repeat(30));
      console.log(`📊 Promedio diario: ${stats.promedioDiario} accesos`);
    }

    // Análisis de sincronización
    console.log('\n🔄 ANÁLISIS DE SINCRONIZACIÓN:');
    console.log('-'.repeat(30));
    
    const totalEsperado = (meta.accesosEntradaSalida || 0) + (meta.visitas || 0) + (meta.entregasServicios || 0);
    const totalReal = meta.totalAccesos || 0;
    
    if (totalEsperado === totalReal) {
      console.log('✅ Los totales coinciden - sincronización correcta');
    } else {
      console.log(`❌ Discrepancia en totales:`);
      console.log(`   - Esperado: ${totalEsperado}`);
      console.log(`   - Real: ${totalReal}`);
      console.log(`   - Diferencia: ${Math.abs(totalEsperado - totalReal)}`);
    }

    // Verificar distribución por días
    console.log('\n📅 DISTRIBUCIÓN POR DÍAS:');
    console.log('-'.repeat(30));
    
    const dias = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    dias.forEach(dia => {
      const accesosDelDia = heatMapData
        .filter(celda => celda.day === dia)
        .reduce((sum, celda) => sum + celda.activity, 0);
      console.log(`${dia}: ${accesosDelDia} accesos`);
    });

    // Verificar distribución por bloques horarios
    console.log('\n⏰ DISTRIBUCIÓN POR BLOQUES HORARIOS:');
    console.log('-'.repeat(30));
    
    const bloques = ['00:00-03:59', '04:00-07:59', '08:00-11:59', '12:00-15:59', '16:00-19:59', '20:00-23:59'];
    bloques.forEach(bloque => {
      const accesosDelBloque = heatMapData
        .filter(celda => celda.timeBlock === bloque)
        .reduce((sum, celda) => sum + celda.activity, 0);
      console.log(`${bloque}: ${accesosDelBloque} accesos`);
    });

  } catch (error) {
    console.error('❌ Error verificando datos del heatmap:', error.message);
    console.log('\n💡 Posibles soluciones:');
    console.log('   1. Asegúrate de que el servidor esté ejecutándose (npm run dev)');
    console.log('   2. Verifica que la API /api/heatmap esté funcionando');
    console.log('   3. Revisa la configuración de Supabase');
  }
}

// Ejecutar verificación
verificarDatosHeatmap();
