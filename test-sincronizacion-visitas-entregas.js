/**
 * Script para probar la sincronización de visitas y entregas desde entradasalida
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración de Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testSincronizacionVisitasEntregas() {
  console.log('🔄 Probando sincronización de visitas y entregas desde entradasalida...\n');

  try {
    // PASO 1: Verificar datos en entradasalida
    console.log('📊 PASO 1: Verificando datos en entradasalida...');
    const { data: entradasalida, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('rut, fecha')
      .not('rut', 'is', null)
      .neq('rut', '');

    if (errorEntradasalida) {
      console.error('❌ Error obteniendo datos de entradasalida:', errorEntradasalida);
      return;
    }

    const rutsUnicos = [...new Set(entradasalida?.map(e => e.rut) || [])];
    console.log(`✅ RUTs únicos en entradasalida: ${rutsUnicos.length}`);
    console.log('📋 RUTs encontrados:', rutsUnicos);

    // PASO 2: Verificar visitas existentes
    console.log('\n📊 PASO 2: Verificando visitas existentes...');
    const { data: visitasExistentes, error: errorVisitas } = await supabase
      .from('visitas')
      .select('documento_visitante, nombre_visitante, observaciones')
      .in('documento_visitante', rutsUnicos);

    if (errorVisitas) {
      console.error('❌ Error obteniendo visitas existentes:', errorVisitas);
      return;
    }

    console.log(`✅ Visitas ya sincronizadas: ${visitasExistentes?.length || 0}`);
    if (visitasExistentes?.length > 0) {
      console.log('📋 Visitas existentes:', visitasExistentes.map(v => ({
        documento: v.documento_visitante,
        nombre: v.nombre_visitante,
        observaciones: v.observaciones
      })));
    }

    // PASO 3: Verificar entregas existentes
    console.log('\n📊 PASO 3: Verificando entregas existentes...');
    const { data: entregasExistentes, error: errorEntregas } = await supabase
      .from('entregas_servicios')
      .select('documento, nombre_completo, observaciones')
      .in('documento', rutsUnicos);

    if (errorEntregas) {
      console.error('❌ Error obteniendo entregas existentes:', errorEntregas);
      return;
    }

    console.log(`✅ Entregas ya sincronizadas: ${entregasExistentes?.length || 0}`);
    if (entregasExistentes?.length > 0) {
      console.log('📋 Entregas existentes:', entregasExistentes.map(e => ({
        documento: e.documento,
        nombre: e.nombre_completo,
        observaciones: e.observaciones
      })));
    }

    // PASO 4: Identificar RUTs pendientes para visitas
    console.log('\n📊 PASO 4: Identificando RUTs pendientes para visitas...');
    const rutsVisitasExistentes = visitasExistentes?.map(v => v.documento_visitante) || [];
    const rutsPendientesVisitas = rutsUnicos.filter(rut => !rutsVisitasExistentes.includes(rut));
    
    console.log(`🔄 RUTs pendientes para visitas: ${rutsPendientesVisitas.length}`);
    if (rutsPendientesVisitas.length > 0) {
      console.log('📋 RUTs pendientes para visitas:', rutsPendientesVisitas);
    }

    // PASO 5: Identificar RUTs pendientes para entregas
    console.log('\n📊 PASO 5: Identificando RUTs pendientes para entregas...');
    const rutsEntregasExistentes = entregasExistentes?.map(e => e.documento) || [];
    const rutsPendientesEntregas = rutsUnicos.filter(rut => !rutsEntregasExistentes.includes(rut));
    
    console.log(`🔄 RUTs pendientes para entregas: ${rutsPendientesEntregas.length}`);
    if (rutsPendientesEntregas.length > 0) {
      console.log('📋 RUTs pendientes para entregas:', rutsPendientesEntregas);
    }

    // PASO 6: Simular sincronización de visitas
    console.log('\n🔄 PASO 6: Simulando sincronización de visitas...');
    if (rutsPendientesVisitas.length > 0) {
      console.log(`📝 Se crearían ${rutsPendientesVisitas.length} visitas con la siguiente estructura:`);
      rutsPendientesVisitas.slice(0, 3).forEach((rut, index) => {
        console.log(`  ${index + 1}. RUT: ${rut}`);
        console.log(`     - Nombre: Visitante`);
        console.log(`     - Documento: ${rut}`);
        console.log(`     - Tipo Documento: RUN`);
        console.log(`     - Estado: programada`);
        console.log(`     - Observaciones: Sincronizado desde entradasalida`);
        console.log('');
      });
      if (rutsPendientesVisitas.length > 3) {
        console.log(`     ... y ${rutsPendientesVisitas.length - 3} más`);
      }
    } else {
      console.log('✅ No hay RUTs pendientes para visitas');
    }

    // PASO 7: Simular sincronización de entregas
    console.log('\n🔄 PASO 7: Simulando sincronización de entregas...');
    if (rutsPendientesEntregas.length > 0) {
      console.log(`📝 Se crearían ${rutsPendientesEntregas.length} entregas con la siguiente estructura:`);
      rutsPendientesEntregas.slice(0, 3).forEach((rut, index) => {
        console.log(`  ${index + 1}. RUT: ${rut}`);
        console.log(`     - Nombre: Visitante`);
        console.log(`     - Documento: ${rut}`);
        console.log(`     - Tipo Documento: RUN`);
        console.log(`     - Empresa: Sin especificar`);
        console.log(`     - Estado: activa`);
        console.log(`     - Observaciones: Sincronizado desde entradasalida`);
        console.log('');
      });
      if (rutsPendientesEntregas.length > 3) {
        console.log(`     ... y ${rutsPendientesEntregas.length - 3} más`);
      }
    } else {
      console.log('✅ No hay RUTs pendientes para entregas');
    }

    // PASO 8: Estadísticas finales
    console.log('\n📈 ESTADÍSTICAS FINALES:');
    console.log(`   • RUTs únicos en entradasalida: ${rutsUnicos.length}`);
    console.log(`   • Visitas ya sincronizadas: ${rutsVisitasExistentes.length}`);
    console.log(`   • RUTs pendientes para visitas: ${rutsPendientesVisitas.length}`);
    console.log(`   • Entregas ya sincronizadas: ${rutsEntregasExistentes.length}`);
    console.log(`   • RUTs pendientes para entregas: ${rutsPendientesEntregas.length}`);

    console.log('\n✅ Prueba de sincronización completada exitosamente');
    console.log('💡 Los registros creados necesitan ser editados para completar su información');

  } catch (error) {
    console.error('❌ Error durante la prueba:', error);
  }
}

// Ejecutar la prueba
testSincronizacionVisitasEntregas();
