/**
 * Script para ejecutar la sincronización de residentes desde entradasalida
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración de Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://tu-proyecto.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'tu-service-role-key';

const supabase = createClient(supabaseUrl, supabaseKey);

async function ejecutarSincronizacion() {
  console.log('🔄 Ejecutando sincronización de residentes desde entradasalida...\n');

  try {
    // PASO 1: Obtener RUTs únicos de entradasalida
    console.log('📊 PASO 1: Obteniendo RUTs de entradasalida...');
    const { data: rutsEntradasalida, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('rut')
      .not('rut', 'is', null)
      .neq('rut', '');

    if (errorEntradasalida) {
      console.error('❌ Error obteniendo RUTs de entradasalida:', errorEntradasalida);
      return;
    }

    const rutsUnicos = [...new Set(rutsEntradasalida?.map(e => e.rut) || [])];
    console.log(`✅ RUTs únicos encontrados: ${rutsUnicos.length}`);

    // PASO 2: Obtener RUTs que ya existen en residentes
    console.log('\n📊 PASO 2: Verificando RUTs existentes en residentes...');
    const { data: rutsExistentes, error: errorResidentes } = await supabase
      .from('residentes')
      .select('documento')
      .in('documento', rutsUnicos);

    if (errorResidentes) {
      console.error('❌ Error obteniendo RUTs existentes:', errorResidentes);
      return;
    }

    const rutsExistentesSet = new Set(rutsExistentes?.map(r => r.documento) || []);
    const rutsParaSincronizar = rutsUnicos.filter(rut => !rutsExistentesSet.has(rut));
    
    console.log(`✅ RUTs ya sincronizados: ${rutsExistentesSet.size}`);
    console.log(`🔄 RUTs pendientes de sincronización: ${rutsParaSincronizar.length}`);

    if (rutsParaSincronizar.length === 0) {
      console.log('✅ No hay nuevos RUTs para sincronizar');
      return;
    }

    // PASO 3: Crear residentes para los RUTs pendientes
    console.log('\n🔄 PASO 3: Creando residentes...');
    const residentesParaCrear = rutsParaSincronizar.map(rut => ({
      nombre: 'Residente',
      apellido_paterno: 'Sin',
      apellido_materno: 'Apellido',
      documento: rut,
      tipo_documento: 'RUN',
      estado: 'activo',
      tipo_residente: 'propietario',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }));

    const { data: residentesCreados, error: errorCreacion } = await supabase
      .from('residentes')
      .insert(residentesParaCrear)
      .select();

    if (errorCreacion) {
      console.error('❌ Error creando residentes:', errorCreacion);
      return;
    }

    console.log(`✅ Residentes creados exitosamente: ${residentesCreados?.length || 0}`);

    // PASO 4: Obtener estadísticas de entradas para cada residente creado
    console.log('\n📊 PASO 4: Obteniendo estadísticas de entradas...');
    const estadisticasResidentes = await Promise.all(
      residentesCreados.map(async (residente) => {
        const { data: entradas, error: errorEntradas } = await supabase
          .from('entradasalida')
          .select('fecha, i_o')
          .eq('rut', residente.documento)
          .order('fecha', { ascending: false });

        if (errorEntradas) {
          console.error(`❌ Error obteniendo entradas para RUT ${residente.documento}:`, errorEntradas);
          return {
            ...residente,
            total_entradas: 0,
            ultima_entrada: null
          };
        }

        return {
          ...residente,
          total_entradas: entradas?.length || 0,
          ultima_entrada: entradas?.[0]?.fecha || null
        };
      })
    );

    // PASO 5: Mostrar resultados
    console.log('\n📈 RESULTADOS DE LA SINCRONIZACIÓN:');
    console.log(`   • RUTs procesados: ${rutsParaSincronizar.length}`);
    console.log(`   • Residentes creados: ${residentesCreados?.length || 0}`);
    console.log(`   • RUTs totales en entradasalida: ${rutsUnicos.length}`);
    console.log(`   • RUTs ya sincronizados: ${rutsExistentesSet.size}`);

    console.log('\n📋 DETALLES DE RESIDENTES CREADOS:');
    estadisticasResidentes.slice(0, 10).forEach((residente, index) => {
      console.log(`   ${index + 1}. RUT: ${residente.documento}`);
      console.log(`      - Total entradas: ${residente.total_entradas}`);
      console.log(`      - Última entrada: ${residente.ultima_entrada || 'N/A'}`);
      console.log('');
    });

    if (estadisticasResidentes.length > 10) {
      console.log(`      ... y ${estadisticasResidentes.length - 10} más`);
    }

    console.log('\n✅ Sincronización completada exitosamente');
    console.log('💡 Los residentes creados necesitan ser editados para completar su información');

  } catch (error) {
    console.error('❌ Error durante la sincronización:', error);
  }
}

// Ejecutar la sincronización
ejecutarSincronizacion();
