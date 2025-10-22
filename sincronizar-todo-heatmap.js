/**
 * Script para sincronizar todos los datos del heatmap
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración de Supabase (reemplazar con tus valores)
const supabaseUrl = 'https://your-project.supabase.co';
const supabaseKey = 'your-service-role-key';

if (!supabaseUrl || !supabaseKey || supabaseUrl.includes('your-project') || supabaseKey.includes('your-service-role-key')) {
  console.error('❌ Por favor configura las variables de Supabase en el script');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function sincronizarTodoHeatmap() {
  console.log('🔄 SINCRONIZANDO TODOS LOS DATOS DEL HEATMAP\n');
  console.log('=' .repeat(60));

  try {
    // 1. Obtener todos los RUTs de entradasalida
    console.log('1️⃣ Obteniendo RUTs de entradasalida...');
    const { data: entradasalida, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('id, rut, fecha, i_o, created_at')
      .not('rut', 'is', null)
      .neq('rut', '')
      .order('created_at', { ascending: false });

    if (errorEntradasalida) {
      console.error('❌ Error obteniendo datos de entradasalida:', errorEntradasalida);
      return;
    }

    const rutsUnicos = [...new Set(entradasalida?.map(e => e.rut) || [])];
    console.log(`✅ RUTs únicos encontrados: ${rutsUnicos.length}`);

    // 2. Sincronizar con visitas
    console.log('\n2️⃣ Sincronizando con visitas...');
    await sincronizarConVisitas(rutsUnicos, entradasalida);

    // 3. Sincronizar con entregas
    console.log('\n3️⃣ Sincronizando con entregas...');
    await sincronizarConEntregas(rutsUnicos, entradasalida);

    // 4. Verificar sincronización final
    console.log('\n4️⃣ Verificando sincronización final...');
    await verificarSincronizacionFinal();

    console.log('\n✅ Sincronización completada');

  } catch (error) {
    console.error('❌ Error en la sincronización:', error);
  }
}

async function sincronizarConVisitas(rutsUnicos, entradasalida) {
  try {
    // Obtener visitas existentes
    const { data: visitasExistentes, error: errorVisitas } = await supabase
      .from('visitas')
      .select('documento')
      .in('documento', rutsUnicos);

    if (errorVisitas) {
      console.error('❌ Error obteniendo visitas existentes:', errorVisitas);
      return;
    }

    const documentosExistentes = visitasExistentes?.map(v => v.documento) || [];
    const rutsPendientes = rutsUnicos.filter(rut => !documentosExistentes.includes(rut));

    console.log(`📊 RUTs ya en visitas: ${documentosExistentes.length}`);
    console.log(`📊 RUTs pendientes: ${rutsPendientes.length}`);

    if (rutsPendientes.length === 0) {
      console.log('✅ No hay RUTs pendientes de sincronización con visitas');
      return;
    }

    // Crear visitas para RUTs pendientes
    const visitasParaCrear = rutsPendientes.map(rut => {
      const entradaOriginal = entradasalida?.find(e => e.rut === rut);
      return {
        residente_id: 1, // ID temporal
        nombre_completo: 'Visitante',
        documento: rut,
        tipo_documento: 'RUN',
        telefono_visitante: '',
        fecha_entrada: entradaOriginal?.fecha ? new Date(entradaOriginal.fecha).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        hora_entrada: entradaOriginal?.fecha ? new Date(entradaOriginal.fecha).toTimeString().split(' ')[0] : new Date().toTimeString().split(' ')[0],
        estado: 'activa',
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
      return;
    }

    console.log(`✅ ${visitasCreadas?.length || 0} visitas creadas`);

  } catch (error) {
    console.error('❌ Error sincronizando con visitas:', error);
  }
}

async function sincronizarConEntregas(rutsUnicos, entradasalida) {
  try {
    // Obtener entregas existentes
    const { data: entregasExistentes, error: errorEntregas } = await supabase
      .from('entregas_servicios')
      .select('documento')
      .in('documento', rutsUnicos);

    if (errorEntregas) {
      console.error('❌ Error obteniendo entregas existentes:', errorEntregas);
      return;
    }

    const documentosExistentes = entregasExistentes?.map(e => e.documento) || [];
    const rutsPendientes = rutsUnicos.filter(rut => !documentosExistentes.includes(rut));

    console.log(`📊 RUTs ya en entregas: ${documentosExistentes.length}`);
    console.log(`📊 RUTs pendientes: ${rutsPendientes.length}`);

    if (rutsPendientes.length === 0) {
      console.log('✅ No hay RUTs pendientes de sincronización con entregas');
      return;
    }

    // Crear entregas para RUTs pendientes
    const entregasParaCrear = rutsPendientes.map(rut => {
      const entradaOriginal = entradasalida?.find(e => e.rut === rut);
      return {
        nombre_completo: 'Visitante',
        documento: rut,
        tipo_documento: 'RUN',
        empresa: 'Sin especificar',
        fecha_entrada: entradaOriginal?.fecha ? new Date(entradaOriginal.fecha).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        hora_entrada: entradaOriginal?.fecha ? new Date(entradaOriginal.fecha).toTimeString().split(' ')[0] : new Date().toTimeString().split(' ')[0],
        estado: 'activa',
        observaciones: 'Sincronizado desde entradasalida',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
    });

    const { data: entregasCreadas, error: errorCreacion } = await supabase
      .from('entregas_servicios')
      .insert(entregasParaCrear)
      .select();

    if (errorCreacion) {
      console.error('❌ Error creando entregas:', errorCreacion);
      return;
    }

    console.log(`✅ ${entregasCreadas?.length || 0} entregas creadas`);

  } catch (error) {
    console.error('❌ Error sincronizando con entregas:', error);
  }
}

async function verificarSincronizacionFinal() {
  try {
    // Obtener estadísticas finales
    const { data: entradasalida, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('rut')
      .not('rut', 'is', null)
      .neq('rut', '');

    const { data: visitas, error: errorVisitas } = await supabase
      .from('visitas')
      .select('documento')
      .not('documento', 'is', null)
      .neq('documento', '');

    const { data: entregas, error: errorEntregas } = await supabase
      .from('entregas_servicios')
      .select('documento')
      .not('documento', 'is', null)
      .neq('documento', '');

    if (errorEntradasalida || errorVisitas || errorEntregas) {
      console.error('❌ Error obteniendo estadísticas finales');
      return;
    }

    const rutsUnicos = [...new Set(entradasalida?.map(e => e.rut) || [])];
    const documentosVisitas = [...new Set(visitas?.map(v => v.documento) || [])];
    const documentosEntregas = [...new Set(entregas?.map(e => e.documento) || [])];

    const rutsEnVisitas = rutsUnicos.filter(rut => documentosVisitas.includes(rut));
    const rutsEnEntregas = rutsUnicos.filter(rut => documentosEntregas.includes(rut));

    console.log('📊 ESTADÍSTICAS FINALES:');
    console.log(`   - RUTs únicos en entradasalida: ${rutsUnicos.length}`);
    console.log(`   - RUTs sincronizados con visitas: ${rutsEnVisitas.length}/${rutsUnicos.length} (${Math.round((rutsEnVisitas.length/rutsUnicos.length)*100)}%)`);
    console.log(`   - RUTs sincronizados con entregas: ${rutsEnEntregas.length}/${rutsUnicos.length} (${Math.round((rutsEnEntregas.length/rutsUnicos.length)*100)}%)`);

    if (rutsEnVisitas.length === rutsUnicos.length && rutsEnEntregas.length === rutsUnicos.length) {
      console.log('✅ ¡Sincronización completa!');
    } else {
      console.log('⚠️ Aún hay RUTs pendientes de sincronización');
    }

  } catch (error) {
    console.error('❌ Error verificando sincronización final:', error);
  }
}

// Ejecutar sincronización
sincronizarTodoHeatmap();
