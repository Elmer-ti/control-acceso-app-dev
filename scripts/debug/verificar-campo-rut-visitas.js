/**
 * Script para verificar y agregar el campo rut en visitas
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración directa
const supabaseUrl = 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function verificarCampoRutVisitas() {
  console.log('🔍 Verificando campo rut en visitas...\n');

  try {
    // 1. Verificar estructura actual de visitas
    console.log('1️⃣ Verificando estructura actual de visitas...');
    
    const { data: visitasData, error: errorVisitas } = await supabase
      .from('visitas')
      .select('*')
      .limit(1);

    if (errorVisitas) {
      console.error('❌ Error obteniendo datos de visitas:', errorVisitas);
      return;
    }

    if (visitasData && visitasData.length > 0) {
      console.log('📋 Estructura actual de visitas:');
      const primerRegistro = visitasData[0];
      Object.keys(primerRegistro).forEach((campo, index) => {
        const valor = primerRegistro[campo];
        const tipo = typeof valor;
        console.log(`   ${index + 1}. ${campo}: ${valor} (${tipo})`);
      });

      // Verificar si existe el campo rut
      const tieneRut = primerRegistro.hasOwnProperty('rut');
      console.log(`\n📊 ¿Tiene campo 'rut'?: ${tieneRut ? '✅ Sí' : '❌ No'}`);
      
      if (!tieneRut) {
        console.log('⚠️  El campo "rut" no existe en la tabla visitas');
        console.log('🔧 Se necesita agregar el campo "rut" a la tabla visitas');
      }
    }

    // 2. Verificar estructura de entradasalida para comparar
    console.log('\n2️⃣ Verificando estructura de entradasalida...');
    
    const { data: entradasalidaData, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('*')
      .limit(1);

    if (errorEntradasalida) {
      console.error('❌ Error obteniendo datos de entradasalida:', errorEntradasalida);
      return;
    }

    if (entradasalidaData && entradasalidaData.length > 0) {
      console.log('📋 Estructura de entradasalida:');
      const primerRegistro = entradasalidaData[0];
      Object.keys(primerRegistro).forEach((campo, index) => {
        const valor = primerRegistro[campo];
        const tipo = typeof valor;
        console.log(`   ${index + 1}. ${campo}: ${valor} (${tipo})`);
      });
    }

    // 3. Verificar mapeo actual
    console.log('\n3️⃣ Verificando mapeo actual...');
    
    const { data: visitasConDocumento, error: errorDocumento } = await supabase
      .from('visitas')
      .select('documento_visitante, observaciones')
      .not('documento_visitante', 'is', null)
      .neq('documento_visitante', '')
      .limit(5);

    if (errorDocumento) {
      console.error('❌ Error obteniendo visitas con documento:', errorDocumento);
      return;
    }

    console.log(`📊 Visitas con documento_visitante: ${visitasConDocumento?.length || 0}`);
    
    if (visitasConDocumento && visitasConDocumento.length > 0) {
      console.log('📋 Muestra de visitas con documento:');
      visitasConDocumento.forEach((visita, index) => {
        console.log(`   ${index + 1}. documento_visitante: ${visita.documento_visitante}`);
        console.log(`      observaciones: ${visita.observaciones}`);
      });
    }

    // 4. Proponer solución
    console.log('\n4️⃣ Propuesta de solución...');
    
    console.log('🔧 Acciones necesarias:');
    console.log('   1. Agregar campo "rut" a la tabla visitas');
    console.log('   2. Migrar datos de "documento_visitante" a "rut"');
    console.log('   3. Actualizar sincronización para usar campo "rut"');
    console.log('   4. Mantener "documento_visitante" para compatibilidad');

    return {
      tieneRut: visitasData && visitasData.length > 0 ? visitasData[0].hasOwnProperty('rut') : false,
      camposVisitas: visitasData && visitasData.length > 0 ? Object.keys(visitasData[0]) : [],
      camposEntradasalida: entradasalidaData && entradasalidaData.length > 0 ? Object.keys(entradasalidaData[0]) : []
    };

  } catch (error) {
    console.error('❌ Error en verificación:', error);
    return null;
  }
}

// Función para agregar campo rut a visitas
async function agregarCampoRutVisitas() {
  console.log('🔧 Agregando campo rut a visitas...\n');

  try {
    // 1. Verificar si el campo ya existe
    const { data: visitasData, error: errorVisitas } = await supabase
      .from('visitas')
      .select('*')
      .limit(1);

    if (errorVisitas) {
      console.error('❌ Error verificando estructura:', errorVisitas);
      return;
    }

    if (visitasData && visitasData.length > 0 && visitasData[0].hasOwnProperty('rut')) {
      console.log('✅ El campo "rut" ya existe en la tabla visitas');
      return;
    }

    console.log('⚠️  El campo "rut" no existe. Se necesita agregarlo a la base de datos.');
    console.log('🔧 SQL necesario:');
    console.log('   ALTER TABLE visitas ADD COLUMN rut VARCHAR(20);');
    console.log('   CREATE INDEX idx_visitas_rut ON visitas(rut);');

    // 2. Proponer migración de datos
    console.log('\n📋 Migración de datos propuesta:');
    console.log('   1. Agregar campo "rut" a la tabla visitas');
    console.log('   2. Copiar datos de "documento_visitante" a "rut"');
    console.log('   3. Actualizar sincronización para usar "rut"');
    console.log('   4. Mantener "documento_visitante" para compatibilidad');

  } catch (error) {
    console.error('❌ Error agregando campo rut:', error);
  }
}

// Función para migrar datos existentes
async function migrarDatosRutVisitas() {
  console.log('🔄 Migrando datos de documento_visitante a rut...\n');

  try {
    // 1. Obtener visitas que necesitan migración
    const { data: visitasData, error: errorVisitas } = await supabase
      .from('visitas')
      .select('id, documento_visitante, rut')
      .not('documento_visitante', 'is', null)
      .neq('documento_visitante', '');

    if (errorVisitas) {
      console.error('❌ Error obteniendo visitas:', errorVisitas);
      return;
    }

    console.log(`📊 Visitas a migrar: ${visitasData?.length || 0}`);

    if (!visitasData || visitasData.length === 0) {
      console.log('✅ No hay visitas que migrar');
      return;
    }

    // 2. Verificar cuáles necesitan migración
    const visitasParaMigrar = visitasData.filter(visita => 
      visita.documento_visitante && !visita.rut
    );

    console.log(`📊 Visitas que necesitan migración: ${visitasParaMigrar.length}`);

    if (visitasParaMigrar.length === 0) {
      console.log('✅ Todas las visitas ya tienen el campo rut migrado');
      return;
    }

    // 3. Migrar datos
    let migradas = 0;
    let errores = 0;

    for (const visita of visitasParaMigrar) {
      try {
        const { error: errorUpdate } = await supabase
          .from('visitas')
          .update({ rut: visita.documento_visitante })
          .eq('id', visita.id);

        if (errorUpdate) {
          console.error(`❌ Error migrando visita ${visita.id}:`, errorUpdate);
          errores++;
        } else {
          migradas++;
        }
      } catch (error) {
        console.error(`❌ Error migrando visita ${visita.id}:`, error);
        errores++;
      }
    }

    console.log(`✅ Migración completada: ${migradas} migradas, ${errores} errores`);

  } catch (error) {
    console.error('❌ Error en migración:', error);
  }
}

// Exportar funciones
module.exports = {
  verificarCampoRutVisitas,
  agregarCampoRutVisitas,
  migrarDatosRutVisitas
};

// Si se ejecuta directamente
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args.includes('--agregar-campo')) {
    agregarCampoRutVisitas();
  } else if (args.includes('--migrar')) {
    migrarDatosRutVisitas();
  } else {
    verificarCampoRutVisitas();
  }
}
