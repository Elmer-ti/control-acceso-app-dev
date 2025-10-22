/**
 * Script para verificar y ejecutar la desvinculación entre entradasalida y residentes
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración directa
const supabaseUrl = 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function verificarDesvinculacionResidentes() {
  console.log('🔍 Verificando desvinculación entre entradasalida y residentes...\n');

  try {
    // 1. Verificar datos en entradasalida
    console.log('1️⃣ Verificando datos en entradasalida...');
    
    const { data: entradasalidaData, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('rut')
      .not('rut', 'is', null)
      .neq('rut', '');

    if (errorEntradasalida) {
      console.error('❌ Error obteniendo datos de entradasalida:', errorEntradasalida);
      return;
    }

    const rutsUnicos = [...new Set(entradasalidaData?.map(e => e.rut) || [])];
    console.log(`✅ RUTs únicos en entradasalida: ${rutsUnicos.length}`);

    // 2. Verificar datos en residentes
    console.log('\n2️⃣ Verificando datos en residentes...');
    
    const { data: residentesData, error: errorResidentes } = await supabase
      .from('residentes')
      .select('*');

    if (errorResidentes) {
      console.error('❌ Error obteniendo datos de residentes:', errorResidentes);
      return;
    }

    console.log(`✅ Total residentes: ${residentesData?.length || 0}`);

    // 3. Identificar residentes sincronizados
    console.log('\n3️⃣ Identificando residentes sincronizados...');
    
    const residentesSincronizados = residentesData?.filter(r => 
      r.nombre === 'Residente' && 
      r.apellido_paterno === 'Sin' && 
      r.apellido_materno === 'Apellido'
    ) || [];

    console.log(`📊 Residentes sincronizados: ${residentesSincronizados.length}`);
    
    if (residentesSincronizados.length > 0) {
      console.log('📋 Residentes sincronizados encontrados:');
      residentesSincronizados.slice(0, 5).forEach((residente, index) => {
        console.log(`   ${index + 1}. ID: ${residente.id}, RUT: ${residente.documento}, Creado: ${residente.created_at}`);
      });
    }

    // 4. Verificar dependencias en visitas
    console.log('\n4️⃣ Verificando dependencias en visitas...');
    
    const { data: visitasData, error: errorVisitas } = await supabase
      .from('visitas')
      .select('id, residente_id, nombre_visitante')
      .not('residente_id', 'is', null);

    if (errorVisitas) {
      console.error('❌ Error obteniendo datos de visitas:', errorVisitas);
      return;
    }

    console.log(`📊 Visitas con residente_id: ${visitasData?.length || 0}`);
    
    if (visitasData && visitasData.length > 0) {
      console.log('📋 Visitas con dependencias:');
      visitasData.slice(0, 5).forEach((visita, index) => {
        console.log(`   ${index + 1}. ID: ${visita.id}, Residente ID: ${visita.residente_id}, Visitante: ${visita.nombre_visitante}`);
      });
    }

    // 5. Verificar coincidencias entre tablas
    console.log('\n5️⃣ Verificando coincidencias entre tablas...');
    
    const rutsCoincidentes = rutsUnicos.filter(rut => 
      residentesSincronizados.some(r => r.documento === rut)
    );

    console.log(`📊 RUTs coincidentes: ${rutsCoincidentes.length}`);
    console.log(`📊 RUTs únicos en entradasalida: ${rutsUnicos.length}`);
    console.log(`📊 Residentes sincronizados: ${residentesSincronizados.length}`);

    // 6. Recomendaciones
    console.log('\n6️⃣ Recomendaciones:');
    
    if (residentesSincronizados.length > 0) {
      console.log('🔧 Acciones necesarias:');
      console.log('   1. Eliminar residentes sincronizados si no son necesarios');
      console.log('   2. Eliminar triggers de sincronización');
      console.log('   3. Eliminar funciones de sincronización');
      console.log('   4. Eliminar vistas relacionadas');
      console.log('   5. Eliminar API routes de sincronización');
    }
    
    if (visitasData && visitasData.length > 0) {
      console.log('⚠️  Advertencia: Hay visitas que dependen de residentes');
      console.log('   - Revisar si estas dependencias son necesarias');
      console.log('   - Considerar actualizar las visitas antes de eliminar residentes');
    }

    // 7. Estadísticas finales
    console.log('\n7️⃣ Estadísticas finales:');
    console.log(`📊 RUTs en entradasalida: ${rutsUnicos.length}`);
    console.log(`📊 Total residentes: ${residentesData?.length || 0}`);
    console.log(`📊 Residentes sincronizados: ${residentesSincronizados.length}`);
    console.log(`📊 Visitas con dependencias: ${visitasData?.length || 0}`);
    console.log(`📊 RUTs coincidentes: ${rutsCoincidentes.length}`);

    return {
      rutsEntradasalida: rutsUnicos.length,
      totalResidentes: residentesData?.length || 0,
      residentesSincronizados: residentesSincronizados.length,
      visitasConDependencias: visitasData?.length || 0,
      rutsCoincidentes: rutsCoincidentes.length
    };

  } catch (error) {
    console.error('❌ Error en verificación:', error);
    return null;
  }
}

// Función para eliminar residentes sincronizados
async function eliminarResidentesSincronizados() {
  console.log('🗑️  Eliminando residentes sincronizados...\n');

  try {
    // 1. Verificar residentes sincronizados
    const { data: residentesSincronizados, error: errorResidentes } = await supabase
      .from('residentes')
      .select('id, documento, nombre, apellido_paterno, apellido_materno')
      .eq('nombre', 'Residente')
      .eq('apellido_paterno', 'Sin')
      .eq('apellido_materno', 'Apellido');

    if (errorResidentes) {
      console.error('❌ Error obteniendo residentes sincronizados:', errorResidentes);
      return;
    }

    console.log(`📊 Residentes sincronizados encontrados: ${residentesSincronizados?.length || 0}`);

    if (!residentesSincronizados || residentesSincronizados.length === 0) {
      console.log('✅ No hay residentes sincronizados para eliminar');
      return;
    }

    // 2. Verificar dependencias en visitas
    const { data: visitasConDependencias, error: errorVisitas } = await supabase
      .from('visitas')
      .select('id, residente_id, nombre_visitante')
      .in('residente_id', residentesSincronizados.map(r => r.id));

    if (errorVisitas) {
      console.error('❌ Error verificando dependencias:', errorVisitas);
      return;
    }

    if (visitasConDependencias && visitasConDependencias.length > 0) {
      console.log(`⚠️  Advertencia: ${visitasConDependencias.length} visitas dependen de estos residentes`);
      console.log('📋 Visitas con dependencias:');
      visitasConDependencias.forEach((visita, index) => {
        console.log(`   ${index + 1}. ID: ${visita.id}, Residente ID: ${visita.residente_id}, Visitante: ${visita.nombre_visitante}`);
      });
      
      console.log('\n🔧 Opciones:');
      console.log('   1. Actualizar visitas para usar residente_id = 1 (por defecto)');
      console.log('   2. Eliminar visitas dependientes');
      console.log('   3. Cancelar operación');
      
      return;
    }

    // 3. Eliminar residentes sincronizados
    const { data: residentesEliminados, error: errorEliminacion } = await supabase
      .from('residentes')
      .delete()
      .eq('nombre', 'Residente')
      .eq('apellido_paterno', 'Sin')
      .eq('apellido_materno', 'Apellido')
      .select();

    if (errorEliminacion) {
      console.error('❌ Error eliminando residentes:', errorEliminacion);
      return;
    }

    console.log(`✅ Residentes eliminados: ${residentesEliminados?.length || 0}`);

  } catch (error) {
    console.error('❌ Error eliminando residentes:', error);
  }
}

// Función para actualizar visitas con residente por defecto
async function actualizarVisitasConResidentePorDefecto() {
  console.log('🔄 Actualizando visitas con residente por defecto...\n');

  try {
    // 1. Obtener visitas que necesitan actualización
    const { data: visitasData, error: errorVisitas } = await supabase
      .from('visitas')
      .select('id, residente_id, nombre_visitante')
      .not('residente_id', 'is', null);

    if (errorVisitas) {
      console.error('❌ Error obteniendo visitas:', errorVisitas);
      return;
    }

    console.log(`📊 Visitas encontradas: ${visitasData?.length || 0}`);

    if (!visitasData || visitasData.length === 0) {
      console.log('✅ No hay visitas que actualizar');
      return;
    }

    // 2. Actualizar visitas con residente_id = 1 (por defecto)
    const { data: visitasActualizadas, error: errorActualizacion } = await supabase
      .from('visitas')
      .update({ residente_id: 1 })
      .not('residente_id', 'is', null)
      .select();

    if (errorActualizacion) {
      console.error('❌ Error actualizando visitas:', errorActualizacion);
      return;
    }

    console.log(`✅ Visitas actualizadas: ${visitasActualizadas?.length || 0}`);

  } catch (error) {
    console.error('❌ Error actualizando visitas:', error);
  }
}

// Exportar funciones
module.exports = {
  verificarDesvinculacionResidentes,
  eliminarResidentesSincronizados,
  actualizarVisitasConResidentePorDefecto
};

// Si se ejecuta directamente
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args.includes('--eliminar')) {
    eliminarResidentesSincronizados();
  } else if (args.includes('--actualizar-visitas')) {
    actualizarVisitasConResidentePorDefecto();
  } else {
    verificarDesvinculacionResidentes();
  }
}
