/**
 * Script para sincronizar entregas desde entradasalida
 * Sistema de Control de Acceso V2
 * Aplica la misma lógica que el SQL existente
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

async function sincronizarEntregasDesdeEntradasalida() {
  console.log('🔄 SINCRONIZANDO ENTREGAS DESDE ENTRADASALIDA\n');
  console.log('=' .repeat(60));

  try {
    // PASO 1: Obtener RUTs únicos de entradasalida
    console.log('1️⃣ Obteniendo RUTs de entradasalida...');
    const { data: entradasalida, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('rut, fecha')
      .not('rut', 'is', null)
      .neq('rut', '')
      .order('fecha', { ascending: false });

    if (errorEntradasalida) {
      console.error('❌ Error obteniendo datos de entradasalida:', errorEntradasalida);
      return;
    }

    const rutsUnicos = [...new Set(entradasalida?.map(e => e.rut) || [])];
    console.log(`✅ RUTs únicos encontrados: ${rutsUnicos.length}`);

    // PASO 2: Verificar RUTs existentes en entregas
    console.log('\n2️⃣ Verificando RUTs existentes en entregas...');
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
      console.log('✅ No hay RUTs pendientes de sincronización');
      return;
    }

    // PASO 3: Crear entregas para RUTs pendientes
    console.log('\n3️⃣ Creando entregas para RUTs pendientes...');
    
    const entregasParaCrear = rutsPendientes.map(rut => {
      const entradaOriginal = entradasalida?.find(e => e.rut === rut);
      const fecha = entradaOriginal?.fecha ? new Date(entradaOriginal.fecha) : new Date();
      
      return {
        nombre_completo: 'Visitante',
        documento: rut,
        tipo_documento: 'RUN',
        telefono: '',
        email: '',
        empresa: 'Sin especificar',
        motivo_visita: 'Sincronizado desde entradasalida',
        ubicacion_destino: 'Sin especificar',
        fecha_entrada: fecha.toISOString().split('T')[0],
        hora_entrada: fecha.toTimeString().split(' ')[0],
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

    // PASO 4: Verificar estadísticas finales
    console.log('\n4️⃣ Verificando estadísticas finales...');
    
    const { data: estadisticas, error: errorStats } = await supabase
      .from('entregas_servicios')
      .select('documento, nombre_completo, observaciones')
      .eq('nombre_completo', 'Visitante')
      .eq('observaciones', 'Sincronizado desde entradasalida');

    if (errorStats) {
      console.error('❌ Error obteniendo estadísticas:', errorStats);
      return;
    }

    console.log(`📊 Total entregas sincronizadas: ${estadisticas?.length || 0}`);
    console.log(`📊 RUTs únicos en entradasalida: ${rutsUnicos.length}`);
    console.log(`📊 RUTs sincronizados: ${rutsUnicos.length - rutsPendientes.length + (entregasCreadas?.length || 0)}`);

    // PASO 5: Mostrar entregas creadas
    if (entregasCreadas && entregasCreadas.length > 0) {
      console.log('\n📋 Entregas creadas:');
      entregasCreadas.forEach((entrega, index) => {
        console.log(`   ${index + 1}. RUT: ${entrega.documento}, Fecha: ${entrega.fecha_entrada} ${entrega.hora_entrada}`);
      });
    }

    console.log('\n✅ Sincronización de entregas completada');

  } catch (error) {
    console.error('❌ Error en la sincronización:', error);
  }
}

// Ejecutar sincronización
sincronizarEntregasDesdeEntradasalida();
