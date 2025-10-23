/**
 * Script para verificar que las visitas se muestran correctamente en el frontend
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración directa
const supabaseUrl = 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function verificarVisitasFrontend() {
  console.log('🔍 Verificando que las visitas se muestran correctamente...\n');

  try {
    // 1. Obtener todas las visitas ordenadas por fecha
    console.log('1️⃣ Obteniendo todas las visitas...');
    
    const { data: visitasData, error: errorVisitas } = await supabase
      .from('visitas')
      .select('*')
      .order('fecha_visita', { ascending: false })
      .order('hora_entrada', { ascending: false });

    if (errorVisitas) {
      console.error('❌ Error obteniendo visitas:', errorVisitas);
      return;
    }

    console.log(`📊 Total visitas: ${visitasData?.length || 0}`);

    // 2. Agrupar por documento_visitante
    console.log('\n2️⃣ Agrupando por documento_visitante...');
    
    const visitasPorDocumento = {};
    visitasData.forEach(visita => {
      const doc = visita.documento_visitante || 'SIN_DOCUMENTO';
      if (!visitasPorDocumento[doc]) {
        visitasPorDocumento[doc] = [];
      }
      visitasPorDocumento[doc].push(visita);
    });

    console.log(`📊 Documentos únicos: ${Object.keys(visitasPorDocumento).length}`);
    
    Object.entries(visitasPorDocumento).forEach(([doc, visitas]) => {
      console.log(`   ${doc}: ${visitas.length} visitas`);
    });

    // 3. Mostrar todas las visitas
    console.log('\n3️⃣ Todas las visitas:');
    
    visitasData.forEach((visita, index) => {
      console.log(`\n   Visita ${index + 1}:`);
      console.log(`     ID: ${visita.id}`);
      console.log(`     Nombre: ${visita.nombre_visitante}`);
      console.log(`     Documento: ${visita.documento_visitante}`);
      console.log(`     Estado: ${visita.estado}`);
      console.log(`     Fecha: ${visita.fecha_visita}`);
      console.log(`     Hora entrada: ${visita.hora_entrada}`);
      console.log(`     Hora salida: ${visita.hora_salida}`);
      console.log(`     Observaciones: ${visita.observaciones}`);
    });

    // 4. Verificar que todos los RUTs de entradasalida están en visitas
    console.log('\n4️⃣ Verificando sincronización con entradasalida...');
    
    const { data: entradasalidaData, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('rut')
      .not('rut', 'is', null)
      .neq('rut', '');

    if (errorEntradasalida) {
      console.error('❌ Error obteniendo entradasalida:', errorEntradasalida);
      return;
    }

    const rutsEntradasalida = [...new Set(entradasalidaData?.map(e => e.rut) || [])];
    const documentosVisitas = [...new Set(visitasData?.map(v => v.documento_visitante) || [])];

    console.log(`📊 RUTs en entradasalida: ${rutsEntradasalida.length}`);
    console.log(`📊 Documentos en visitas: ${documentosVisitas.length}`);

    const rutsFaltantes = rutsEntradasalida.filter(rut => 
      !documentosVisitas.includes(rut)
    );

    if (rutsFaltantes.length === 0) {
      console.log('✅ Todos los RUTs de entradasalida están en visitas');
    } else {
      console.log('⚠️  RUTs faltantes en visitas:');
      rutsFaltantes.forEach(rut => {
        console.log(`   ${rut}`);
      });
    }

    // 5. Verificar estados de las visitas
    console.log('\n5️⃣ Verificando estados de las visitas...');
    
    const estadosCount = {};
    visitasData.forEach(visita => {
      const estado = visita.estado || 'SIN_ESTADO';
      if (!estadosCount[estado]) {
        estadosCount[estado] = 0;
      }
      estadosCount[estado]++;
    });

    console.log('📊 Conteo por estado:');
    Object.entries(estadosCount).forEach(([estado, count]) => {
      console.log(`   ${estado}: ${count} visitas`);
    });

    // 6. Verificar fechas
    console.log('\n6️⃣ Verificando fechas...');
    
    const fechasCount = {};
    visitasData.forEach(visita => {
      const fecha = visita.fecha_visita || 'SIN_FECHA';
      if (!fechasCount[fecha]) {
        fechasCount[fecha] = 0;
      }
      fechasCount[fecha]++;
    });

    console.log('📊 Conteo por fecha:');
    Object.entries(fechasCount).forEach(([fecha, count]) => {
      console.log(`   ${fecha}: ${count} visitas`);
    });

    console.log('\n✅ Verificación completada');
    console.log('\n📋 RESUMEN:');
    console.log(`   - Total visitas: ${visitasData.length}`);
    console.log(`   - Documentos únicos: ${Object.keys(visitasPorDocumento).length}`);
    console.log(`   - RUTs de entradasalida: ${rutsEntradasalida.length}`);
    console.log(`   - Sincronización: ${rutsFaltantes.length === 0 ? '✅ Completa' : '⚠️  Parcial'}`);

  } catch (error) {
    console.error('❌ Error en verificación:', error);
  }
}

// Exportar función
module.exports = {
  verificarVisitasFrontend
};

// Si se ejecuta directamente
if (require.main === module) {
  verificarVisitasFrontend();
}
