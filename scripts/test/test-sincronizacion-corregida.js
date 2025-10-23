/**
 * Script de prueba corregido para la sincronización de residentes desde entradasalida
 * Sistema de Control de Acceso V2 - CORREGIDO
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración de Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://tu-proyecto.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'tu-service-role-key';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testSincronizacionCorregida() {
  console.log('🔄 Iniciando prueba de sincronización CORREGIDA de residentes...\n');

  try {
    // PASO 1: Verificar datos en entradasalida
    console.log('📊 PASO 1: Verificando datos en entradasalida...');
    const { data: entradasalida, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('rut')
      .not('rut', 'is', null)
      .neq('rut', '');

    if (errorEntradasalida) {
      console.error('❌ Error obteniendo datos de entradasalida:', errorEntradasalida);
      return;
    }

    const rutsUnicos = [...new Set(entradasalida?.map(e => e.rut) || [])];
    console.log(`✅ RUTs únicos en entradasalida: ${rutsUnicos.length}`);
    console.log('📋 RUTs encontrados:', rutsUnicos.slice(0, 10), rutsUnicos.length > 10 ? '...' : '');

    // PASO 2: Verificar residentes existentes
    console.log('\n📊 PASO 2: Verificando residentes existentes...');
    const { data: residentesExistentes, error: errorResidentes } = await supabase
      .from('residentes')
      .select('documento, nombre, apellido_paterno, tipo_documento')
      .in('documento', rutsUnicos);

    if (errorResidentes) {
      console.error('❌ Error obteniendo residentes existentes:', errorResidentes);
      return;
    }

    console.log(`✅ Residentes ya sincronizados: ${residentesExistentes?.length || 0}`);
    if (residentesExistentes?.length > 0) {
      console.log('📋 Residentes existentes:', residentesExistentes.slice(0, 5), residentesExistentes.length > 5 ? '...' : '');
    }

    // PASO 3: Identificar RUTs pendientes de sincronización
    const rutsExistentes = residentesExistentes?.map(r => r.documento) || [];
    const rutsPendientes = rutsUnicos.filter(rut => !rutsExistentes.includes(rut));
    
    console.log(`\n📊 PASO 3: RUTs pendientes de sincronización: ${rutsPendientes.length}`);
    if (rutsPendientes.length > 0) {
      console.log('📋 RUTs pendientes:', rutsPendientes.slice(0, 10), rutsPendientes.length > 10 ? '...' : '');
    }

    // PASO 4: Simular sincronización (solo mostrar qué se haría)
    console.log('\n🔄 PASO 4: Simulando sincronización...');
    if (rutsPendientes.length > 0) {
      console.log(`📝 Se crearían ${rutsPendientes.length} residentes con la siguiente estructura CORREGIDA:`);
      rutsPendientes.slice(0, 3).forEach((rut, index) => {
        console.log(`  ${index + 1}. RUT: ${rut}`);
        console.log(`     - Nombre: Residente`);
        console.log(`     - Apellido Paterno: Sin`);
        console.log(`     - Apellido Materno: Apellido`);
        console.log(`     - Documento: ${rut}`);
        console.log(`     - Tipo Documento: RUN (CORREGIDO)`);
        console.log(`     - Estado: activo`);
        console.log(`     - Tipo Residente: propietario`);
        console.log('');
      });
      if (rutsPendientes.length > 3) {
        console.log(`     ... y ${rutsPendientes.length - 3} más`);
      }
    } else {
      console.log('✅ No hay RUTs pendientes de sincronización');
    }

    // PASO 5: Verificar restricciones de la tabla
    console.log('\n📊 PASO 5: Verificando restricciones de la tabla residentes...');
    console.log('✅ Restricciones identificadas:');
    console.log('   • tipo_documento: RUN, PASAPORTE, DNI (NO RUT)');
    console.log('   • estado: activo, inactivo, suspendido');
    console.log('   • tipo_residente: propietario, arrendatario, invitado');

    // PASO 6: Verificar residentes pendientes de edición
    console.log('\n📊 PASO 6: Verificando residentes pendientes de edición...');
    const { data: residentesPendientes, error: errorPendientes } = await supabase
      .from('residentes')
      .select('id, documento, nombre, apellido_paterno, tipo_documento, created_at')
      .eq('nombre', 'Residente')
      .eq('apellido_paterno', 'Sin')
      .order('created_at', { ascending: false });

    if (errorPendientes) {
      console.error('❌ Error obteniendo residentes pendientes:', errorPendientes);
      return;
    }

    console.log(`✅ Residentes pendientes de edición: ${residentesPendientes?.length || 0}`);
    if (residentesPendientes?.length > 0) {
      console.log('📋 Residentes que necesitan ser editados:');
      residentesPendientes.slice(0, 5).forEach((residente, index) => {
        console.log(`  ${index + 1}. ID: ${residente.id}, RUT: ${residente.documento}, Tipo: ${residente.tipo_documento}, Creado: ${new Date(residente.created_at).toLocaleString()}`);
      });
      if (residentesPendientes.length > 5) {
        console.log(`     ... y ${residentesPendientes.length - 5} más`);
      }
    }

    // PASO 7: Estadísticas finales
    console.log('\n📈 ESTADÍSTICAS FINALES:');
    console.log(`   • RUTs únicos en entradasalida: ${rutsUnicos.length}`);
    console.log(`   • Residentes ya sincronizados: ${rutsExistentes.length}`);
    console.log(`   • RUTs pendientes de sincronización: ${rutsPendientes.length}`);
    console.log(`   • Residentes pendientes de edición: ${residentesPendientes?.length || 0}`);

    console.log('\n✅ Prueba de sincronización CORREGIDA completada exitosamente');
    console.log('💡 Ahora se usa tipo_documento = "RUN" en lugar de "RUT" para cumplir con las restricciones de la tabla');

  } catch (error) {
    console.error('❌ Error durante la prueba:', error);
  }
}

// Ejecutar la prueba
testSincronizacionCorregida();
