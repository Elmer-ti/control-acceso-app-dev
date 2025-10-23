/**
 * Script para ejecutar la sincronización COMPLETA de todos los RUTs
 * Sistema de Control de Acceso V2 - VERSIÓN COMPLETA
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración de Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://tu-proyecto.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'tu-service-role-key';

const supabase = createClient(supabaseUrl, supabaseKey);

async function ejecutarSincronizacionCompleta() {
  console.log('🔄 Ejecutando sincronización COMPLETA de todos los RUTs...\n');

  try {
    // PASO 1: Limpiar y normalizar datos en entradasalida
    console.log('📊 PASO 1: Limpiando y normalizando datos...');
    const { error: errorLimpieza } = await supabase
      .from('entradasalida')
      .update({ rut: supabase.rpc('trim', { text: 'rut' }) })
      .not('rut', 'is', null);

    if (errorLimpieza) {
      console.log('⚠️  No se pudo limpiar automáticamente, continuando...');
    } else {
      console.log('✅ Datos normalizados');
    }

    // PASO 2: Obtener todos los RUTs únicos válidos
    console.log('\n📊 PASO 2: Obteniendo todos los RUTs únicos...');
    const { data: entradasalida, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('rut')
      .not('rut', 'is', null)
      .neq('rut', '');

    if (errorEntradasalida) {
      console.error('❌ Error obteniendo datos de entradasalida:', errorEntradasalida);
      return;
    }

    // Filtrar RUTs válidos (no nulos, no vacíos, no solo espacios)
    const rutsValidos = entradasalida
      ?.map(e => e.rut?.trim())
      .filter(rut => rut && rut.length > 0) || [];

    const rutsUnicos = [...new Set(rutsValidos)];
    console.log(`✅ RUTs únicos válidos encontrados: ${rutsUnicos.length}`);
    console.log('📋 RUTs encontrados:', rutsUnicos.slice(0, 10), rutsUnicos.length > 10 ? '...' : '');

    // PASO 3: Verificar RUTs ya sincronizados
    console.log('\n📊 PASO 3: Verificando RUTs ya sincronizados...');
    const { data: rutsExistentes, error: errorExistentes } = await supabase
      .from('residentes')
      .select('documento')
      .in('documento', rutsUnicos);

    if (errorExistentes) {
      console.error('❌ Error obteniendo RUTs existentes:', errorExistentes);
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

    // PASO 4: Crear residentes en lotes para evitar timeouts
    console.log('\n🔄 PASO 4: Creando residentes en lotes...');
    const batchSize = 10; // Procesar de 10 en 10
    let residentesCreados = 0;
    let errores = 0;

    for (let i = 0; i < rutsParaSincronizar.length; i += batchSize) {
      const batch = rutsParaSincronizar.slice(i, i + batchSize);
      console.log(`📦 Procesando lote ${Math.floor(i / batchSize) + 1}/${Math.ceil(rutsParaSincronizar.length / batchSize)} (${batch.length} RUTs)...`);

      const residentesParaCrear = batch.map(rut => ({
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

      try {
        const { data: batchResult, error: errorBatch } = await supabase
          .from('residentes')
          .insert(residentesParaCrear)
          .select();

        if (errorBatch) {
          console.error(`❌ Error en lote ${Math.floor(i / batchSize) + 1}:`, errorBatch.message);
          errores += batch.length;
        } else {
          console.log(`✅ Lote ${Math.floor(i / batchSize) + 1} procesado exitosamente: ${batchResult?.length || 0} residentes creados`);
          residentesCreados += batchResult?.length || 0;
        }
      } catch (err) {
        console.error(`❌ Excepción en lote ${Math.floor(i / batchSize) + 1}:`, err.message);
        errores += batch.length;
      }

      // Pequeña pausa entre lotes para evitar sobrecarga
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    // PASO 5: Obtener estadísticas finales
    console.log('\n📊 PASO 5: Obteniendo estadísticas finales...');
    const { data: estadisticasFinales, error: errorEstadisticas } = await supabase
      .from('residentes')
      .select('id, documento, created_at')
      .eq('nombre', 'Residente')
      .eq('apellido_paterno', 'Sin')
      .gte('created_at', new Date(Date.now() - 60000).toISOString()) // Último minuto
      .order('created_at', { ascending: false });

    if (errorEstadisticas) {
      console.error('❌ Error obteniendo estadísticas:', errorEstadisticas);
    } else {
      console.log(`✅ Residentes creados en esta ejecución: ${estadisticasFinales?.length || 0}`);
    }

    // PASO 6: Mostrar resultados
    console.log('\n📈 RESULTADOS DE LA SINCRONIZACIÓN:');
    console.log(`   • RUTs únicos en entradasalida: ${rutsUnicos.length}`);
    console.log(`   • RUTs ya sincronizados: ${rutsExistentesSet.size}`);
    console.log(`   • RUTs procesados: ${rutsParaSincronizar.length}`);
    console.log(`   • Residentes creados exitosamente: ${residentesCreados}`);
    console.log(`   • Errores: ${errores}`);

    if (residentesCreados > 0) {
      console.log('\n📋 PRIMEROS RESIDENTES CREADOS:');
      estadisticasFinales?.slice(0, 10).forEach((residente, index) => {
        console.log(`   ${index + 1}. RUT: ${residente.documento}, Creado: ${new Date(residente.created_at).toLocaleString()}`);
      });
      if (estadisticasFinales && estadisticasFinales.length > 10) {
        console.log(`   ... y ${estadisticasFinales.length - 10} más`);
      }
    }

    // PASO 7: Verificar RUTs que no se pudieron sincronizar
    console.log('\n🔍 PASO 7: Verificando RUTs pendientes...');
    const { data: rutsPendientes, error: errorPendientes } = await supabase
      .from('entradasalida')
      .select('rut')
      .not('rut', 'is', null)
      .neq('rut', '')
      .not('rut', 'in', `(${rutsUnicos.join(',')})`);

    if (errorPendientes) {
      console.log('⚠️  No se pudieron verificar RUTs pendientes');
    } else {
      const rutsPendientesUnicos = [...new Set(rutsPendientes?.map(r => r.rut) || [])];
      console.log(`🔄 RUTs aún pendientes: ${rutsPendientesUnicos.length}`);
      if (rutsPendientesUnicos.length > 0) {
        console.log('📋 RUTs pendientes:', rutsPendientesUnicos.slice(0, 5), rutsPendientesUnicos.length > 5 ? '...' : '');
      }
    }

    console.log('\n✅ Sincronización completa finalizada');
    console.log('💡 Los residentes creados necesitan ser editados para completar su información');

  } catch (error) {
    console.error('❌ Error durante la sincronización:', error);
  }
}

// Ejecutar la sincronización completa
ejecutarSincronizacionCompleta();
