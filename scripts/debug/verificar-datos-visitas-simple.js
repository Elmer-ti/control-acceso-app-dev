/**
 * Script simple para verificar datos en visitas y entradasalida
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración directa
const supabaseUrl = 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function verificarDatosVisitas() {
  console.log('🔍 Verificando datos en visitas y entradasalida...\n');

  try {
    // 1. Verificar datos en entradasalida
    console.log('1️⃣ Verificando datos en entradasalida...');
    
    const { data: entradasalidaData, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('*')
      .limit(5);

    if (errorEntradasalida) {
      console.error('❌ Error obteniendo datos de entradasalida:', errorEntradasalida);
      return;
    }

    console.log(`✅ Registros en entradasalida: ${entradasalidaData?.length || 0}`);
    
    if (entradasalidaData && entradasalidaData.length > 0) {
      console.log('📋 Muestra de datos en entradasalida:');
      entradasalidaData.forEach((registro, index) => {
        console.log(`   ${index + 1}. ID: ${registro.id}, RUT: ${registro.rut || 'N/A'}, Fecha: ${registro.fecha || 'N/A'}, I/O: ${registro.i_o || 'N/A'}`);
      });
    } else {
      console.log('⚠️  No hay datos en entradasalida');
      return;
    }

    // 2. Verificar datos en visitas
    console.log('\n2️⃣ Verificando datos en visitas...');
    
    const { data: visitasData, error: errorVisitas } = await supabase
      .from('visitas')
      .select('*')
      .limit(5);

    if (errorVisitas) {
      console.error('❌ Error obteniendo datos de visitas:', errorVisitas);
      return;
    }

    console.log(`✅ Registros en visitas: ${visitasData?.length || 0}`);
    
    if (visitasData && visitasData.length > 0) {
      console.log('📋 Muestra de datos en visitas:');
      visitasData.forEach((visita, index) => {
        console.log(`   ${index + 1}. ID: ${visita.id}, RUT: ${visita.documento_visitante || 'N/A'}, Nombre: ${visita.nombre_visitante || 'N/A'}, Estado: ${visita.estado || 'N/A'}`);
      });
    } else {
      console.log('⚠️  No hay datos en visitas');
    }

    // 3. Verificar RUTs con datos
    console.log('\n3️⃣ Verificando RUTs con datos...');
    
    const { data: rutsEntradasalida, error: errorRuts } = await supabase
      .from('entradasalida')
      .select('rut')
      .not('rut', 'is', null)
      .neq('rut', '');

    if (errorRuts) {
      console.error('❌ Error obteniendo RUTs de entradasalida:', errorRuts);
      return;
    }

    const { data: rutsVisitas, error: errorRutsVisitas } = await supabase
      .from('visitas')
      .select('documento_visitante')
      .not('documento_visitante', 'is', null)
      .neq('documento_visitante', '');

    if (errorRutsVisitas) {
      console.error('❌ Error obteniendo RUTs de visitas:', errorRutsVisitas);
      return;
    }

    const rutsUnicosEntradasalida = [...new Set(rutsEntradasalida?.map(e => e.rut) || [])];
    const rutsUnicosVisitas = [...new Set(rutsVisitas?.map(v => v.documento_visitante) || [])];
    
    console.log(`📊 RUTs únicos en entradasalida: ${rutsUnicosEntradasalida.length}`);
    console.log(`📊 RUTs únicos en visitas: ${rutsUnicosVisitas.length}`);

    // 4. Verificar coincidencias
    console.log('\n4️⃣ Verificando coincidencias...');
    
    const rutsCoincidentes = rutsUnicosEntradasalida.filter(rut => 
      rutsUnicosVisitas.includes(rut)
    );
    
    const rutsPendientes = rutsUnicosEntradasalida.filter(rut => 
      !rutsUnicosVisitas.includes(rut)
    );

    console.log(`📊 RUTs coincidentes: ${rutsCoincidentes.length}`);
    console.log(`📊 RUTs pendientes de sincronización: ${rutsPendientes.length}`);

    if (rutsPendientes.length > 0) {
      console.log('⚠️  RUTs pendientes de sincronización:');
      rutsPendientes.slice(0, 5).forEach((rut, index) => {
        console.log(`   ${index + 1}. ${rut}`);
      });
    }

    // 5. Probar sincronización manual
    console.log('\n5️⃣ Probando sincronización manual...');
    
    if (rutsPendientes.length > 0) {
      const rutPrueba = rutsPendientes[0];
      console.log(`🔄 Sincronizando RUT: ${rutPrueba}`);
      
      const { data: entradaOriginal, error: errorEntrada } = await supabase
        .from('entradasalida')
        .select('fecha')
        .eq('rut', rutPrueba)
        .limit(1)
        .single();

      if (errorEntrada) {
        console.error('❌ Error obteniendo entrada original:', errorEntrada);
        return;
      }

      const { data: visitaCreada, error: errorCreacion } = await supabase
        .from('visitas')
        .insert({
          residente_id: 1,
          nombre_visitante: 'Visitante',
          documento_visitante: rutPrueba,
          tipo_documento: 'RUN',
          telefono_visitante: '',
          fecha_visita: entradaOriginal?.fecha ? new Date(entradaOriginal.fecha).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
          hora_entrada: entradaOriginal?.fecha ? new Date(entradaOriginal.fecha).toTimeString().split(' ')[0] : new Date().toTimeString().split(' ')[0],
          estado: 'programada',
          observaciones: 'Sincronizado manualmente desde script',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single();

      if (errorCreacion) {
        console.error('❌ Error creando visita:', errorCreacion);
      } else {
        console.log('✅ Visita creada exitosamente:', visitaCreada);
      }
    } else {
      console.log('✅ No hay RUTs pendientes de sincronización');
    }

    // 6. Recomendaciones
    console.log('\n6️⃣ Recomendaciones:');
    
    if (rutsPendientes.length > 0) {
      console.log('🔧 Acciones necesarias:');
      console.log('   1. Ejecutar sincronización manual completa');
      console.log('   2. Verificar que los triggers estén funcionando');
      console.log('   3. Usar la API: POST /api/visitas/sync');
    } else {
      console.log('✅ La sincronización está funcionando correctamente');
    }

    console.log('\n✅ Verificación completada');

  } catch (error) {
    console.error('❌ Error en verificación:', error);
  }
}

// Función para ejecutar sincronización manual completa
async function ejecutarSincronizacionManual() {
  console.log('🔄 Ejecutando sincronización manual completa...\n');

  try {
    // Obtener todos los RUTs de entradasalida
    const { data: rutsEntradasalida, error: errorRuts } = await supabase
      .from('entradasalida')
      .select('rut, fecha')
      .not('rut', 'is', null)
      .neq('rut', '');

    if (errorRuts) {
      console.error('❌ Error obteniendo RUTs:', errorRuts);
      return;
    }

    // Obtener RUTs que ya existen en visitas
    const { data: rutsExistentes, error: errorExistentes } = await supabase
      .from('visitas')
      .select('documento_visitante');

    if (errorExistentes) {
      console.error('❌ Error obteniendo RUTs existentes:', errorExistentes);
      return;
    }

    const rutsExistentesSet = new Set(rutsExistentes?.map(v => v.documento_visitante) || []);
    const rutsUnicos = [...new Set(rutsEntradasalida?.map(e => e.rut) || [])]
      .filter(rut => !rutsExistentesSet.has(rut));

    console.log(`📊 RUTs únicos para sincronizar: ${rutsUnicos.length}`);

    if (rutsUnicos.length === 0) {
      console.log('✅ No hay RUTs pendientes de sincronización');
      return;
    }

    // Crear visitas para los RUTs únicos
    const visitasParaCrear = rutsUnicos.map(rut => {
      const entradaOriginal = rutsEntradasalida?.find(e => e.rut === rut);
      return {
        residente_id: 1,
        nombre_visitante: 'Visitante',
        documento_visitante: rut,
        tipo_documento: 'RUN',
        telefono_visitante: '',
        fecha_visita: entradaOriginal?.fecha ? new Date(entradaOriginal.fecha).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        hora_entrada: entradaOriginal?.fecha ? new Date(entradaOriginal.fecha).toTimeString().split(' ')[0] : new Date().toTimeString().split(' ')[0],
        estado: 'programada',
        observaciones: 'Sincronizado desde entradasalida',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
    });

    const { data: visitasCreadas, error: errorCreacion } = await supabase
      .from('visitas')
      .insert(visitasParaCrear)
      .select();

    if (errorCreacion) {
      console.error('❌ Error creando visitas:', errorCreacion);
    } else {
      console.log(`✅ Visitas creadas exitosamente: ${visitasCreadas?.length || 0}`);
    }

  } catch (error) {
    console.error('❌ Error en sincronización:', error);
  }
}

// Exportar funciones
module.exports = {
  verificarDatosVisitas,
  ejecutarSincronizacionManual
};

// Si se ejecuta directamente
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args.includes('--sync')) {
    ejecutarSincronizacionManual();
  } else {
    verificarDatosVisitas();
  }
}
