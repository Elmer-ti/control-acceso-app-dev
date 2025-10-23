/**
 * Script para migrar y agregar campo rut a visitas
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración directa
const supabaseUrl = 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function migrarCampoRutVisitas() {
  console.log('🔄 Migrando campo rut a visitas...\n');

  try {
    // 1. Verificar si el campo rut ya existe
    console.log('1️⃣ Verificando si el campo rut existe...');
    
    const { data: visitasData, error: errorVisitas } = await supabase
      .from('visitas')
      .select('*')
      .limit(1);

    if (errorVisitas) {
      console.error('❌ Error verificando visitas:', errorVisitas);
      return;
    }

    if (visitasData && visitasData.length > 0 && visitasData[0].hasOwnProperty('rut')) {
      console.log('✅ El campo "rut" ya existe en la tabla visitas');
    } else {
      console.log('⚠️  El campo "rut" no existe. Se necesita ejecutar el script SQL:');
      console.log('   ALTER TABLE visitas ADD COLUMN rut VARCHAR(20);');
      console.log('   CREATE INDEX idx_visitas_rut ON visitas(rut);');
      console.log('\n🔧 Ejecutar en Supabase SQL Editor: agregar-campo-rut-visitas.sql');
      return;
    }

    // 2. Verificar datos actuales
    console.log('\n2️⃣ Verificando datos actuales...');
    
    const { data: totalVisitas, error: errorTotal } = await supabase
      .from('visitas')
      .select('id', { count: 'exact' });

    const { data: visitasConRut, error: errorRut } = await supabase
      .from('visitas')
      .select('id, rut')
      .not('rut', 'is', null)
      .neq('rut', '');

    const { data: visitasConDocumento, error: errorDocumento } = await supabase
      .from('visitas')
      .select('id, documento_visitante')
      .not('documento_visitante', 'is', null)
      .neq('documento_visitante', '');

    if (errorTotal || errorRut || errorDocumento) {
      console.error('❌ Error verificando datos:', errorTotal || errorRut || errorDocumento);
      return;
    }

    console.log(`📊 Total visitas: ${totalVisitas?.length || 0}`);
    console.log(`📊 Visitas con rut: ${visitasConRut?.length || 0}`);
    console.log(`📊 Visitas con documento_visitante: ${visitasConDocumento?.length || 0}`);

    // 3. Migrar datos de documento_visitante a rut
    console.log('\n3️⃣ Migrando datos de documento_visitante a rut...');
    
    const { data: visitasParaMigrar, error: errorMigrar } = await supabase
      .from('visitas')
      .select('id, documento_visitante, rut')
      .not('documento_visitante', 'is', null)
      .neq('documento_visitante', '')
      .or('rut.is.null,rut.eq.');

    if (errorMigrar) {
      console.error('❌ Error obteniendo visitas para migrar:', errorMigrar);
      return;
    }

    console.log(`📊 Visitas que necesitan migración: ${visitasParaMigrar?.length || 0}`);

    if (!visitasParaMigrar || visitasParaMigrar.length === 0) {
      console.log('✅ Todas las visitas ya tienen el campo rut migrado');
      return;
    }

    // 4. Ejecutar migración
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

    // 5. Verificar migración final
    console.log('\n4️⃣ Verificando migración final...');
    
    const { data: visitasFinales, error: errorFinales } = await supabase
      .from('visitas')
      .select('id, documento_visitante, rut')
      .not('documento_visitante', 'is', null)
      .neq('documento_visitante', '');

    if (errorFinales) {
      console.error('❌ Error verificando migración final:', errorFinales);
      return;
    }

    const visitasMigradasCorrectamente = visitasFinales?.filter(v => 
      v.documento_visitante === v.rut
    ).length || 0;

    console.log(`📊 Visitas migradas correctamente: ${visitasMigradasCorrectamente}/${visitasFinales?.length || 0}`);

    // 6. Mostrar muestra de datos migrados
    console.log('\n5️⃣ Muestra de datos migrados:');
    
    const { data: muestraVisitas, error: errorMuestra } = await supabase
      .from('visitas')
      .select('id, nombre_visitante, documento_visitante, rut, estado')
      .not('rut', 'is', null)
      .neq('rut', '')
      .order('id', { ascending: false })
      .limit(5);

    if (errorMuestra) {
      console.error('❌ Error obteniendo muestra:', errorMuestra);
    } else if (muestraVisitas && muestraVisitas.length > 0) {
      muestraVisitas.forEach((visita, index) => {
        console.log(`   ${index + 1}. ID: ${visita.id}, Nombre: ${visita.nombre_visitante}`);
        console.log(`      documento_visitante: ${visita.documento_visitante}`);
        console.log(`      rut: ${visita.rut}`);
        console.log(`      estado: ${visita.estado}`);
        console.log('');
      });
    }

    console.log('✅ Migración del campo rut completada');

  } catch (error) {
    console.error('❌ Error en migración:', error);
  }
}

// Función para sincronizar con campo rut
async function sincronizarConCampoRut() {
  console.log('🔄 Sincronizando con campo rut...\n');

  try {
    // 1. Obtener datos de entradasalida
    const { data: entradasalidaData, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('*')
      .not('rut', 'is', null)
      .neq('rut', '');

    if (errorEntradasalida) {
      console.error('❌ Error obteniendo datos de entradasalida:', errorEntradasalida);
      return;
    }

    console.log(`📊 Registros en entradasalida: ${entradasalidaData?.length || 0}`);

    // 2. Verificar visitas ya sincronizadas
    const { data: visitasExistentes, error: errorVisitas } = await supabase
      .from('visitas')
      .select('rut')
      .not('rut', 'is', null)
      .neq('rut', '');

    if (errorVisitas) {
      console.error('❌ Error verificando visitas existentes:', errorVisitas);
      return;
    }

    const rutsExistentes = visitasExistentes?.map(v => v.rut) || [];
    const registrosParaSincronizar = entradasalidaData?.filter(registro => 
      !rutsExistentes.includes(registro.rut)
    ) || [];

    console.log(`📊 Visitas ya sincronizadas: ${rutsExistentes.length}`);
    console.log(`📊 Registros para sincronizar: ${registrosParaSincronizar.length}`);

    if (registrosParaSincronizar.length === 0) {
      console.log('✅ Todos los registros ya están sincronizados');
      return;
    }

    // 3. Crear visitas con campo rut
    const visitasParaCrear = registrosParaSincronizar.map(registro => {
      const fecha = new Date(registro.fecha);
      const fechaVisita = fecha.toISOString().split('T')[0];
      const horaEntrada = fecha.toTimeString().split(' ')[0];

      let estado = 'programada';
      if (registro.i_o === 'I' || registro.i_o === 'ENTRADA') {
        estado = 'activa';
      } else if (registro.i_o === 'O' || registro.i_o === 'SALIDA') {
        estado = 'completada';
      }

      return {
        residente_id: 1,
        nombre_visitante: `Visitante ${registro.rut}`,
        apellido_paterno: '',
        apellido_materno: '',
        documento_visitante: registro.rut,
        rut: registro.rut, // Campo rut agregado
        tipo_documento: 'RUN',
        telefono_visitante: '',
        fecha_visita: fechaVisita,
        hora_entrada: horaEntrada,
        estado: estado,
        observaciones: `Sincronizado desde entradasalida - ID: ${registro.id} - Tipo: ${registro.i_o}`,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
    });

    // 4. Insertar visitas
    const { data: visitasCreadas, error: errorCreacion } = await supabase
      .from('visitas')
      .insert(visitasParaCrear)
      .select();

    if (errorCreacion) {
      console.error('❌ Error creando visitas:', errorCreacion);
      return;
    }

    console.log(`✅ Visitas creadas con campo rut: ${visitasCreadas?.length || 0}`);

  } catch (error) {
    console.error('❌ Error en sincronización:', error);
  }
}

// Exportar funciones
module.exports = {
  migrarCampoRutVisitas,
  sincronizarConCampoRut
};

// Si se ejecuta directamente
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args.includes('--sincronizar')) {
    sincronizarConCampoRut();
  } else {
    migrarCampoRutVisitas();
  }
}
