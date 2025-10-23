/**
 * Script para diagnosticar la sincronización de visitas
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración - Cambiar por tus credenciales
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'tu-supabase-url';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'tu-service-role-key';
const supabase = createClient(supabaseUrl, supabaseKey);

async function diagnosticarSincronizacionVisitas() {
  console.log('🔍 Iniciando diagnóstico de sincronización de visitas...\n');

  try {
    // 1. Verificar estructura de tablas
    console.log('1️⃣ Verificando estructura de tablas...');
    
    const { data: columnasEntradasalida, error: errorEntradasalida } = await supabase
      .from('information_schema.columns')
      .select('column_name, data_type')
      .eq('table_name', 'entradasalida')
      .eq('table_schema', 'public');

    const { data: columnasVisitas, error: errorVisitas } = await supabase
      .from('information_schema.columns')
      .select('column_name, data_type')
      .eq('table_name', 'visitas')
      .eq('table_schema', 'public');

    if (errorEntradasalida || errorVisitas) {
      console.log('❌ Error verificando estructura de tablas');
      return;
    }

    console.log('✅ Estructura de tablas verificada');
    console.log(`   - entradasalida: ${columnasEntradasalida?.length || 0} columnas`);
    console.log(`   - visitas: ${columnasVisitas?.length || 0} columnas\n`);

    // 2. Verificar datos en entradasalida
    console.log('2️⃣ Verificando datos en entradasalida...');
    
    const { data: totalEntradasalida, error: errorTotal } = await supabase
      .from('entradasalida')
      .select('id', { count: 'exact' });

    const { data: rutsEntradasalida, error: errorRuts } = await supabase
      .from('entradasalida')
      .select('rut')
      .not('rut', 'is', null)
      .neq('rut', '');

    if (errorTotal || errorRuts) {
      console.log('❌ Error obteniendo datos de entradasalida');
      return;
    }

    const rutsUnicos = [...new Set(rutsEntradasalida?.map(e => e.rut) || [])];
    console.log(`✅ entradasalida: ${totalEntradasalida?.length || 0} registros totales`);
    console.log(`✅ RUTs únicos en entradasalida: ${rutsUnicos.length}\n`);

    // 3. Verificar datos en visitas
    console.log('3️⃣ Verificando datos en visitas...');
    
    const { data: totalVisitas, error: errorTotalVisitas } = await supabase
      .from('visitas')
      .select('id', { count: 'exact' });

    const { data: visitasSincronizadas, error: errorVisitasSync } = await supabase
      .from('visitas')
      .select('documento_visitante, nombre_visitante, observaciones')
      .eq('nombre_visitante', 'Visitante')
      .eq('observaciones', 'Sincronizado desde entradasalida');

    if (errorTotalVisitas || errorVisitasSync) {
      console.log('❌ Error obteniendo datos de visitas');
      return;
    }

    console.log(`✅ visitas: ${totalVisitas?.length || 0} registros totales`);
    console.log(`✅ Visitas sincronizadas: ${visitasSincronizadas?.length || 0}\n`);

    // 4. Verificar sincronización
    console.log('4️⃣ Verificando sincronización...');
    
    const rutsSincronizados = visitasSincronizadas?.map(v => v.documento_visitante) || [];
    const rutsPendientes = rutsUnicos.filter(rut => !rutsSincronizados.includes(rut));
    
    const porcentajeSincronizacion = rutsUnicos.length > 0 
      ? Math.round((rutsSincronizados.length / rutsUnicos.length) * 100)
      : 0;

    console.log(`📊 RUTs sincronizados: ${rutsSincronizados.length}/${rutsUnicos.length} (${porcentajeSincronizacion}%)`);
    console.log(`📊 RUTs pendientes de sincronización: ${rutsPendientes.length}`);
    
    if (rutsPendientes.length > 0) {
      console.log(`⚠️  RUTs pendientes: ${rutsPendientes.slice(0, 5).join(', ')}${rutsPendientes.length > 5 ? '...' : ''}`);
    }

    // 5. Verificar triggers
    console.log('\n5️⃣ Verificando triggers...');
    
    const { data: triggers, error: errorTriggers } = await supabase
      .from('information_schema.triggers')
      .select('trigger_name, event_manipulation, action_timing')
      .eq('event_object_table', 'entradasalida');

    if (errorTriggers) {
      console.log('❌ Error verificando triggers');
    } else {
      const triggersVisitas = triggers?.filter(t => t.trigger_name.includes('visita')) || [];
      console.log(`✅ Triggers encontrados: ${triggersVisitas.length}`);
      triggersVisitas.forEach(trigger => {
        console.log(`   - ${trigger.trigger_name}: ${trigger.action_timing} ${trigger.event_manipulation}`);
      });
    }

    // 6. Verificar funciones
    console.log('\n6️⃣ Verificando funciones...');
    
    const { data: funciones, error: errorFunciones } = await supabase
      .from('information_schema.routines')
      .select('routine_name, routine_type')
      .eq('routine_schema', 'public')
      .ilike('routine_name', '%visita%');

    if (errorFunciones) {
      console.log('❌ Error verificando funciones');
    } else {
      console.log(`✅ Funciones relacionadas con visitas: ${funciones?.length || 0}`);
      funciones?.forEach(funcion => {
        console.log(`   - ${funcion.routine_name} (${funcion.routine_type})`);
      });
    }

    // 7. Recomendaciones
    console.log('\n7️⃣ Recomendaciones:');
    
    if (rutsPendientes.length > 0) {
      console.log('🔧 Ejecutar sincronización manual:');
      console.log('   - Ejecutar el script actualizar-trigger-sincronizacion-visitas.sql');
      console.log('   - O usar la API: POST /api/visitas/sync');
    }
    
    if (triggersVisitas?.length === 0) {
      console.log('🔧 Crear triggers de sincronización:');
      console.log('   - Ejecutar el script actualizar-trigger-sincronizacion-visitas.sql');
    }
    
    if (porcentajeSincronizacion < 100) {
      console.log('🔧 Mejorar sincronización:');
      console.log('   - Verificar que los triggers estén funcionando');
      console.log('   - Ejecutar sincronización manual');
    }

    console.log('\n✅ Diagnóstico completado');

  } catch (error) {
    console.error('❌ Error en diagnóstico:', error);
  }
}

// Función para ejecutar sincronización manual
async function ejecutarSincronizacionManual() {
  console.log('🔄 Ejecutando sincronización manual...\n');

  try {
    // Llamar a la función de sincronización
    const { data, error } = await supabase.rpc('sincronizar_visitas_entradasalida');
    
    if (error) {
      console.error('❌ Error en sincronización:', error);
      return;
    }

    console.log('✅ Sincronización ejecutada:', data);
    
    // Verificar resultado
    await diagnosticarSincronizacionVisitas();

  } catch (error) {
    console.error('❌ Error ejecutando sincronización:', error);
  }
}

// Función para verificar sincronización en tiempo real
async function verificarSincronizacionTiempoReal() {
  console.log('⏱️  Verificando sincronización en tiempo real...\n');

  try {
    // Insertar un registro de prueba en entradasalida
    const rutPrueba = `TEST_${Date.now()}`;
    
    const { data: entradaPrueba, error: errorInsercion } = await supabase
      .from('entradasalida')
      .insert({
        rut: rutPrueba,
        fecha: new Date().toISOString(),
        i_o: 'I'
      })
      .select()
      .single();

    if (errorInsercion) {
      console.error('❌ Error insertando registro de prueba:', errorInsercion);
      return;
    }

    console.log('✅ Registro de prueba insertado:', entradaPrueba);

    // Esperar un momento para que se ejecute el trigger
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Verificar si se creó la visita automáticamente
    const { data: visitaCreada, error: errorVisita } = await supabase
      .from('visitas')
      .select('*')
      .eq('documento_visitante', rutPrueba)
      .single();

    if (errorVisita) {
      console.log('⚠️  No se creó visita automáticamente - el trigger no está funcionando');
    } else {
      console.log('✅ Visita creada automáticamente:', visitaCreada);
    }

    // Limpiar datos de prueba
    await supabase.from('visitas').delete().eq('documento_visitante', rutPrueba);
    await supabase.from('entradasalida').delete().eq('rut', rutPrueba);
    
    console.log('🧹 Datos de prueba eliminados');

  } catch (error) {
    console.error('❌ Error en verificación de tiempo real:', error);
  }
}

// Exportar funciones
module.exports = {
  diagnosticarSincronizacionVisitas,
  ejecutarSincronizacionManual,
  verificarSincronizacionTiempoReal
};

// Si se ejecuta directamente
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args.includes('--sync')) {
    ejecutarSincronizacionManual();
  } else if (args.includes('--realtime')) {
    verificarSincronizacionTiempoReal();
  } else {
    diagnosticarSincronizacionVisitas();
  }
}
