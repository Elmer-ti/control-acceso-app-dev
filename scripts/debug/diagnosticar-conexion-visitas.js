/**
 * Script para diagnosticar la conexión entre entradasalida y visitas
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración directa (usar las credenciales del proyecto)
const supabaseUrl = 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function diagnosticarConexionVisitas() {
  console.log('🔍 Diagnosticando conexión entre entradasalida y visitas...\n');

  try {
    // 1. Verificar que las tablas existen
    console.log('1️⃣ Verificando existencia de tablas...');
    
    const { data: tablas, error: errorTablas } = await supabase
      .from('information_schema.tables')
      .select('table_name')
      .eq('table_schema', 'public')
      .in('table_name', ['entradasalida', 'visitas']);

    if (errorTablas) {
      console.error('❌ Error verificando tablas:', errorTablas);
      return;
    }

    const tablasExistentes = tablas?.map(t => t.table_name) || [];
    console.log(`✅ Tablas encontradas: ${tablasExistentes.join(', ')}`);

    if (!tablasExistentes.includes('entradasalida')) {
      console.error('❌ La tabla entradasalida no existe');
      return;
    }

    if (!tablasExistentes.includes('visitas')) {
      console.error('❌ La tabla visitas no existe');
      return;
    }

    // 2. Verificar datos en entradasalida
    console.log('\n2️⃣ Verificando datos en entradasalida...');
    
    const { data: totalEntradasalida, error: errorTotal } = await supabase
      .from('entradasalida')
      .select('id', { count: 'exact' });

    const { data: rutsEntradasalida, error: errorRuts } = await supabase
      .from('entradasalida')
      .select('rut, fecha, i_o')
      .not('rut', 'is', null)
      .neq('rut', '')
      .limit(10);

    if (errorTotal || errorRuts) {
      console.error('❌ Error obteniendo datos de entradasalida:', errorTotal || errorRuts);
      return;
    }

    console.log(`✅ Total registros en entradasalida: ${totalEntradasalida?.length || 0}`);
    console.log(`✅ Registros con RUT: ${rutsEntradasalida?.length || 0}`);
    
    if (rutsEntradasalida && rutsEntradasalida.length > 0) {
      console.log('📋 Muestra de RUTs en entradasalida:');
      rutsEntradasalida.slice(0, 5).forEach((registro, index) => {
        console.log(`   ${index + 1}. RUT: ${registro.rut}, Fecha: ${registro.fecha}, I/O: ${registro.i_o}`);
      });
    } else {
      console.log('⚠️  No hay registros con RUT en entradasalida');
      return;
    }

    // 3. Verificar datos en visitas
    console.log('\n3️⃣ Verificando datos en visitas...');
    
    const { data: totalVisitas, error: errorTotalVisitas } = await supabase
      .from('visitas')
      .select('id', { count: 'exact' });

    const { data: visitasConDocumento, error: errorVisitas } = await supabase
      .from('visitas')
      .select('documento_visitante, nombre_visitante, fecha_visita, estado, observaciones')
      .not('documento_visitante', 'is', null)
      .neq('documento_visitante', '')
      .limit(10);

    if (errorTotalVisitas || errorVisitas) {
      console.error('❌ Error obteniendo datos de visitas:', errorTotalVisitas || errorVisitas);
      return;
    }

    console.log(`✅ Total visitas: ${totalVisitas?.length || 0}`);
    console.log(`✅ Visitas con documento: ${visitasConDocumento?.length || 0}`);
    
    if (visitasConDocumento && visitasConDocumento.length > 0) {
      console.log('📋 Muestra de visitas:');
      visitasConDocumento.slice(0, 5).forEach((visita, index) => {
        console.log(`   ${index + 1}. RUT: ${visita.documento_visitante}, Nombre: ${visita.nombre_visitante}, Estado: ${visita.estado}`);
      });
    }

    // 4. Verificar coincidencias
    console.log('\n4️⃣ Verificando coincidencias entre tablas...');
    
    const rutsUnicosEntradasalida = [...new Set(rutsEntradasalida?.map(e => e.rut) || [])];
    const rutsUnicosVisitas = [...new Set(visitasConDocumento?.map(v => v.documento_visitante) || [])];
    
    const rutsCoincidentes = rutsUnicosEntradasalida.filter(rut => 
      rutsUnicosVisitas.includes(rut)
    );
    
    const rutsPendientes = rutsUnicosEntradasalida.filter(rut => 
      !rutsUnicosVisitas.includes(rut)
    );

    console.log(`📊 RUTs únicos en entradasalida: ${rutsUnicosEntradasalida.length}`);
    console.log(`📊 RUTs únicos en visitas: ${rutsUnicosVisitas.length}`);
    console.log(`📊 RUTs coincidentes: ${rutsCoincidentes.length}`);
    console.log(`📊 RUTs pendientes de sincronización: ${rutsPendientes.length}`);

    if (rutsPendientes.length > 0) {
      console.log('⚠️  RUTs pendientes de sincronización:');
      rutsPendientes.slice(0, 5).forEach((rut, index) => {
        console.log(`   ${index + 1}. ${rut}`);
      });
    }

    // 5. Verificar triggers
    console.log('\n5️⃣ Verificando triggers...');
    
    const { data: triggers, error: errorTriggers } = await supabase
      .from('information_schema.triggers')
      .select('trigger_name, event_manipulation, action_timing')
      .eq('event_object_table', 'entradasalida')
      .eq('trigger_schema', 'public');

    if (errorTriggers) {
      console.log('❌ Error verificando triggers:', errorTriggers);
    } else {
      console.log(`✅ Triggers encontrados: ${triggers?.length || 0}`);
      triggers?.forEach(trigger => {
        console.log(`   - ${trigger.trigger_name}: ${trigger.action_timing} ${trigger.event_manipulation}`);
      });
    }

    // 6. Probar sincronización manual
    console.log('\n6️⃣ Probando sincronización manual...');
    
    if (rutsPendientes.length > 0) {
      const rutPrueba = rutsPendientes[0];
      console.log(`🔄 Sincronizando RUT: ${rutPrueba}`);
      
      const entradaOriginal = rutsEntradasalida?.find(e => e.rut === rutPrueba);
      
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

    // 7. Verificar funciones de sincronización
    console.log('\n7️⃣ Verificando funciones de sincronización...');
    
    const { data: funciones, error: errorFunciones } = await supabase
      .from('information_schema.routines')
      .select('routine_name, routine_type')
      .eq('routine_schema', 'public')
      .ilike('routine_name', '%visita%');

    if (errorFunciones) {
      console.log('❌ Error verificando funciones:', errorFunciones);
    } else {
      console.log(`✅ Funciones relacionadas con visitas: ${funciones?.length || 0}`);
      funciones?.forEach(funcion => {
        console.log(`   - ${funcion.routine_name} (${funcion.routine_type})`);
      });
    }

    // 8. Recomendaciones
    console.log('\n8️⃣ Recomendaciones:');
    
    if (rutsPendientes.length > 0) {
      console.log('🔧 Acciones necesarias:');
      console.log('   1. Ejecutar sincronización manual completa');
      console.log('   2. Verificar que los triggers estén funcionando');
      console.log('   3. Usar la API: POST /api/visitas/sync');
    }
    
    if (triggers?.length === 0) {
      console.log('🔧 Crear triggers de sincronización:');
      console.log('   1. Ejecutar: actualizar-trigger-sincronizacion-visitas.sql');
      console.log('   2. Verificar que se crearon correctamente');
    }

    console.log('\n✅ Diagnóstico completado');

  } catch (error) {
    console.error('❌ Error en diagnóstico:', error);
  }
}

// Función para ejecutar sincronización manual completa
async function ejecutarSincronizacionCompleta() {
  console.log('🔄 Ejecutando sincronización completa...\n');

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
  diagnosticarConexionVisitas,
  ejecutarSincronizacionCompleta
};

// Si se ejecuta directamente
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args.includes('--sync')) {
    ejecutarSincronizacionCompleta();
  } else {
    diagnosticarConexionVisitas();
  }
}
