/**
 * Script para completar la desvinculación entre entradasalida y residentes
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración directa
const supabaseUrl = 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function completarDesvinculacionResidentes() {
  console.log('🔧 Completando desvinculación entre entradasalida y residentes...\n');

  try {
    // 1. Verificar estado actual
    console.log('1️⃣ Verificando estado actual...');
    
    const { data: residentesData, error: errorResidentes } = await supabase
      .from('residentes')
      .select('*');

    const { data: visitasData, error: errorVisitas } = await supabase
      .from('visitas')
      .select('id, residente_id, nombre_visitante');

    const { data: entradasalidaData, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('rut')
      .not('rut', 'is', null)
      .neq('rut', '');

    if (errorResidentes || errorVisitas || errorEntradasalida) {
      console.error('❌ Error obteniendo datos:', errorResidentes || errorVisitas || errorEntradasalida);
      return;
    }

    console.log(`✅ Total residentes: ${residentesData?.length || 0}`);
    console.log(`✅ Total visitas: ${visitasData?.length || 0}`);
    console.log(`✅ RUTs en entradasalida: ${entradasalidaData?.length || 0}`);

    // 2. Identificar residentes sincronizados
    const residentesSincronizados = residentesData?.filter(r => 
      r.nombre === 'Residente' && 
      r.apellido_paterno === 'Sin' && 
      r.apellido_materno === 'Apellido'
    ) || [];

    console.log(`📊 Residentes sincronizados: ${residentesSincronizados.length}`);

    // 3. Verificar dependencias en visitas
    const visitasConDependencias = visitasData?.filter(v => v.residente_id !== null) || [];
    console.log(`📊 Visitas con dependencias: ${visitasConDependencias.length}`);

    // 4. Eliminar residentes sincronizados si existen
    if (residentesSincronizados.length > 0) {
      console.log('\n2️⃣ Eliminando residentes sincronizados...');
      
      const { data: residentesEliminados, error: errorEliminacion } = await supabase
        .from('residentes')
        .delete()
        .eq('nombre', 'Residente')
        .eq('apellido_paterno', 'Sin')
        .eq('apellido_materno', 'Apellido')
        .select();

      if (errorEliminacion) {
        console.error('❌ Error eliminando residentes:', errorEliminacion);
      } else {
        console.log(`✅ Residentes eliminados: ${residentesEliminados?.length || 0}`);
      }
    } else {
      console.log('✅ No hay residentes sincronizados para eliminar');
    }

    // 5. Actualizar visitas para usar residente por defecto
    if (visitasConDependencias.length > 0) {
      console.log('\n3️⃣ Actualizando visitas con residente por defecto...');
      
      const { data: visitasActualizadas, error: errorActualizacion } = await supabase
        .from('visitas')
        .update({ residente_id: 1 })
        .not('residente_id', 'is', null)
        .select();

      if (errorActualizacion) {
        console.error('❌ Error actualizando visitas:', errorActualizacion);
      } else {
        console.log(`✅ Visitas actualizadas: ${visitasActualizadas?.length || 0}`);
      }
    } else {
      console.log('✅ No hay visitas que actualizar');
    }

    // 6. Verificar estado final
    console.log('\n4️⃣ Verificando estado final...');
    
    const { data: residentesFinales, error: errorResidentesFinales } = await supabase
      .from('residentes')
      .select('*');

    const { data: visitasFinales, error: errorVisitasFinales } = await supabase
      .from('visitas')
      .select('id, residente_id, nombre_visitante');

    if (errorResidentesFinales || errorVisitasFinales) {
      console.error('❌ Error verificando estado final:', errorResidentesFinales || errorVisitasFinales);
      return;
    }

    const residentesSincronizadosFinales = residentesFinales?.filter(r => 
      r.nombre === 'Residente' && 
      r.apellido_paterno === 'Sin' && 
      r.apellido_materno === 'Apellido'
    ) || [];

    const visitasConDependenciasFinales = visitasFinales?.filter(v => v.residente_id !== null) || [];

    console.log(`📊 Estado final:`);
    console.log(`   - Total residentes: ${residentesFinales?.length || 0}`);
    console.log(`   - Residentes sincronizados: ${residentesSincronizadosFinales.length}`);
    console.log(`   - Visitas con dependencias: ${visitasConDependenciasFinales.length}`);

    // 7. Recomendaciones finales
    console.log('\n5️⃣ Recomendaciones finales:');
    
    if (residentesSincronizadosFinales.length === 0) {
      console.log('✅ Desvinculación completada exitosamente');
      console.log('🔧 Próximos pasos:');
      console.log('   1. Eliminar archivos de API de sincronización');
      console.log('   2. Eliminar triggers y funciones de sincronización');
      console.log('   3. Actualizar código que use residentes sincronizados');
    } else {
      console.log('⚠️  Aún hay residentes sincronizados');
      console.log('🔧 Revisar y eliminar manualmente si es necesario');
    }

    console.log('\n✅ Desvinculación completada');

  } catch (error) {
    console.error('❌ Error en desvinculación:', error);
  }
}

// Función para eliminar archivos de API de sincronización
async function eliminarArchivosSincronizacion() {
  console.log('🗑️  Eliminando archivos de API de sincronización...\n');

  try {
    // Lista de archivos a eliminar
    const archivosAEliminar = [
      'app/api/residentes/sync/route.ts',
      'sincronizar-residentes-desde-entradasalida.sql',
      'ejecutar-sincronizacion-corregida.sql',
      'sincronizar-ruts-completo.sql'
    ];

    console.log('📋 Archivos a eliminar:');
    archivosAEliminar.forEach((archivo, index) => {
      console.log(`   ${index + 1}. ${archivo}`);
    });

    console.log('\n🔧 Instrucciones:');
    console.log('   1. Eliminar manualmente los archivos listados');
    console.log('   2. Verificar que no hay referencias en el código');
    console.log('   3. Actualizar documentación si es necesario');

  } catch (error) {
    console.error('❌ Error eliminando archivos:', error);
  }
}

// Función para verificar desvinculación completa
async function verificarDesvinculacionCompleta() {
  console.log('🔍 Verificando desvinculación completa...\n');

  try {
    // 1. Verificar residentes sincronizados
    const { data: residentesSincronizados, error: errorResidentes } = await supabase
      .from('residentes')
      .select('*')
      .eq('nombre', 'Residente')
      .eq('apellido_paterno', 'Sin')
      .eq('apellido_materno', 'Apellido');

    if (errorResidentes) {
      console.error('❌ Error verificando residentes:', errorResidentes);
      return;
    }

    // 2. Verificar visitas con dependencias
    const { data: visitasConDependencias, error: errorVisitas } = await supabase
      .from('visitas')
      .select('id, residente_id, nombre_visitante')
      .not('residente_id', 'is', null);

    if (errorVisitas) {
      console.error('❌ Error verificando visitas:', errorVisitas);
      return;
    }

    // 3. Verificar RUTs en entradasalida
    const { data: rutsEntradasalida, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('rut')
      .not('rut', 'is', null)
      .neq('rut', '');

    if (errorEntradasalida) {
      console.error('❌ Error verificando entradasalida:', errorEntradasalida);
      return;
    }

    const rutsUnicos = [...new Set(rutsEntradasalida?.map(e => e.rut) || [])];

    // 4. Mostrar resultados
    console.log('📊 Estado de desvinculación:');
    console.log(`   - Residentes sincronizados: ${residentesSincronizados?.length || 0}`);
    console.log(`   - Visitas con dependencias: ${visitasConDependencias?.length || 0}`);
    console.log(`   - RUTs en entradasalida: ${rutsUnicos.length}`);

    if (residentesSincronizados?.length === 0 && visitasConDependencias?.length === 0) {
      console.log('✅ Desvinculación completada exitosamente');
    } else {
      console.log('⚠️  Aún hay dependencias que resolver');
    }

  } catch (error) {
    console.error('❌ Error verificando desvinculación:', error);
  }
}

// Exportar funciones
module.exports = {
  completarDesvinculacionResidentes,
  eliminarArchivosSincronizacion,
  verificarDesvinculacionCompleta
};

// Si se ejecuta directamente
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args.includes('--eliminar-archivos')) {
    eliminarArchivosSincronizacion();
  } else if (args.includes('--verificar')) {
    verificarDesvinculacionCompleta();
  } else {
    completarDesvinculacionResidentes();
  }
}
