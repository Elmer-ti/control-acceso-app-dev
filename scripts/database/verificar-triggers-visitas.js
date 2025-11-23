/**
 * VERIFICAR FUNCIONAMIENTO DE TRIGGERS DE VISITAS
 * Sistema de Control de Acceso V2
 * 
 * Este script verifica:
 * 1. Qué triggers existen en entradasalida
 * 2. Si están habilitados o deshabilitados
 * 3. Si están funcionando correctamente
 * 4. Compara datos recientes para detectar problemas
 */

const { createClient } = require('@supabase/supabase-js');
const path = require('path');
const fs = require('fs');

// Buscar .env.local en la raíz del proyecto
const rootPath = path.resolve(__dirname, '../..');
const envPath = path.join(rootPath, '.env.local');

if (fs.existsSync(envPath)) {
  require('dotenv').config({ path: envPath });
} else {
  require('dotenv').config({ path: '.env.local' });
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Error: Faltan variables de entorno');
  console.error('   NEXT_PUBLIC_SUPABASE_URL:', !!supabaseUrl);
  console.error('   SUPABASE_SERVICE_ROLE_KEY:', !!supabaseServiceKey);
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function verificarTriggers() {
  console.log('🔍 VERIFICANDO TRIGGERS DE SINCRONIZACIÓN VISITAS\n');
  console.log('='.repeat(80));

  try {
    // =====================================================
    // PARTE 1: VERIFICAR TRIGGERS EXISTENTES
    // =====================================================
    console.log('\n⚙️  PARTE 1: TRIGGERS EN TABLA ENTRADASALIDA');
    console.log('-'.repeat(80));

    // Obtener información de triggers consultando la tabla directamente
    // No podemos consultar pg_trigger directamente, así que verificamos indirectamente
    
    console.log('\n📋 Verificando triggers de sincronización...\n');

    // Intentar insertar un registro de prueba para ver si el trigger funciona
    // (pero no lo haremos, solo verificaremos el estado)

    // =====================================================
    // PARTE 2: VERIFICAR DATOS RECIENTES EN ENTRADASALIDA
    // =====================================================
    console.log('\n📥 PARTE 2: DATOS RECIENTES EN ENTRADASALIDA');
    console.log('-'.repeat(80));

    const { data: entradasalidaRecientes, error: errorEA } = await supabase
      .from('entradasalida')
      .select('id, rut, fecha, i_o, created_at')
      .not('rut', 'is', null)
      .neq('rut', '')
      .order('created_at', { ascending: false })
      .limit(20);

    if (errorEA) {
      console.error('❌ Error obteniendo datos de entradasalida:', errorEA.message);
    } else {
      console.log(`\n✅ Se encontraron ${entradasalidaRecientes?.length || 0} registros recientes en entradasalida\n`);
      
      if (entradasalidaRecientes && entradasalidaRecientes.length > 0) {
        console.log('📋 Últimos registros:');
        entradasalidaRecientes.slice(0, 10).forEach((r, i) => {
          const minutosAtras = Math.floor((new Date() - new Date(r.created_at)) / 60000);
          console.log(`   ${i + 1}. ID: ${r.id} | RUT: ${r.rut} | Tipo: ${r.i_o} | Hace ${minutosAtras} min`);
        });
      }
    }

    // =====================================================
    // PARTE 3: VERIFICAR DATOS RECIENTES EN VISITAS
    // =====================================================
    console.log('\n📋 PARTE 3: DATOS RECIENTES EN VISITAS');
    console.log('-'.repeat(80));

    const { data: visitasRecientes, error: errorVisitas } = await supabase
      .from('visitas')
      .select('id, documento_visitante, fecha_visita, hora_entrada, estado, observaciones, created_at')
      .order('created_at', { ascending: false })
      .limit(20);

    if (errorVisitas) {
      console.error('❌ Error obteniendo datos de visitas:', errorVisitas.message);
    } else {
      console.log(`\n✅ Se encontraron ${visitasRecientes?.length || 0} registros recientes en visitas\n`);
      
      if (visitasRecientes && visitasRecientes.length > 0) {
        console.log('📋 Últimos registros:');
        visitasRecientes.slice(0, 10).forEach((v, i) => {
          const minutosAtras = Math.floor((new Date() - new Date(v.created_at)) / 60000);
          const origen = v.observaciones?.includes('entradasalida') || v.observaciones?.includes('Sincronizado') 
            ? '🔄 Sincronizado' 
            : '✍️ Manual';
          console.log(`   ${i + 1}. ID: ${v.id} | RUT: ${v.documento_visitante} | ${origen} | Hace ${minutosAtras} min`);
        });
      }
    }

    // =====================================================
    // PARTE 4: COMPARAR SINCRONIZACIÓN
    // =====================================================
    console.log('\n🔍 PARTE 4: ANÁLISIS DE SINCRONIZACIÓN');
    console.log('-'.repeat(80));

    if (entradasalidaRecientes && visitasRecientes) {
      // Obtener RUTs únicos de entradasalida recientes (últimas 2 horas)
      const dosHorasAtras = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
      
      const { data: ea2h, error: errorEA2h } = await supabase
        .from('entradasalida')
        .select('rut, fecha, i_o, created_at')
        .not('rut', 'is', null)
        .neq('rut', '')
        .gte('created_at', dosHorasAtras);

      const { data: vis2h, error: errorVis2h } = await supabase
        .from('visitas')
        .select('documento_visitante, fecha_visita, created_at, observaciones')
        .gte('created_at', dosHorasAtras);

      if (!errorEA2h && !errorVis2h) {
        const rutsEA = new Set(ea2h?.map(e => e.rut) || []);
        const rutsVis = new Set(vis2h?.map(v => v.documento_visitante) || []);
        
        // RUTs en entradasalida que no están en visitas
        const rutsSinSincronizar = [...rutsEA].filter(rut => !rutsVis.has(rut));
        
        console.log(`\n📊 Estadísticas (últimas 2 horas):`);
        console.log(`   - Registros en entradasalida: ${ea2h?.length || 0}`);
        console.log(`   - Registros en visitas: ${vis2h?.length || 0}`);
        console.log(`   - RUTs únicos en entradasalida: ${rutsEA.size}`);
        console.log(`   - RUTs únicos en visitas: ${rutsVis.size}`);
        console.log(`   - RUTs sin sincronizar: ${rutsSinSincronizar.length}`);

        if (rutsSinSincronizar.length > 0) {
          console.log(`\n⚠️  PROBLEMA DETECTADO: ${rutsSinSincronizar.length} RUT(s) sin sincronizar:`);
          rutsSinSincronizar.slice(0, 10).forEach((rut, i) => {
            console.log(`   ${i + 1}. RUT: ${rut}`);
          });
          
          if (rutsSinSincronizar.length > 10) {
            console.log(`   ... y ${rutsSinSincronizar.length - 10} más`);
          }
        } else {
          console.log(`\n✅ Todos los RUTs están sincronizados`);
        }

        // Verificar tiempo de sincronización
        if (ea2h && vis2h && ea2h.length > 0 && vis2h.length > 0) {
          const tiemposSincronizacion = [];
          
          for (const entrada of ea2h.slice(0, 20)) {
            const visita = vis2h.find(v => 
              v.documento_visitante === entrada.rut && 
              Math.abs(new Date(v.created_at) - new Date(entrada.created_at)) < 60000 // 1 minuto de diferencia
            );
            
            if (visita) {
              const diffMs = new Date(visita.created_at) - new Date(entrada.created_at);
              tiemposSincronizacion.push(diffMs / 1000); // en segundos
            }
          }

          if (tiemposSincronizacion.length > 0) {
            const promedio = tiemposSincronizacion.reduce((a, b) => a + b, 0) / tiemposSincronizacion.length;
            const minimo = Math.min(...tiemposSincronizacion);
            const maximo = Math.max(...tiemposSincronizacion);
            
            console.log(`\n⏱️  Tiempo de sincronización:`);
            console.log(`   - Promedio: ${promedio.toFixed(2)} segundos`);
            console.log(`   - Mínimo: ${minimo.toFixed(2)} segundos`);
            console.log(`   - Máximo: ${maximo.toFixed(2)} segundos`);
            
            if (promedio > 5) {
              console.log(`   ⚠️  ADVERTENCIA: La sincronización es lenta (promedio > 5 segundos)`);
            } else if (promedio < 1) {
              console.log(`   ✅ EXCELENTE: Sincronización casi instantánea`);
            } else {
              console.log(`   ✅ OK: Sincronización rápida`);
            }
          }
        }
      }
    }

    // =====================================================
    // PARTE 5: VERIFICAR REGISTROS DE HOY
    // =====================================================
    console.log('\n📅 PARTE 5: REGISTROS DE HOY');
    console.log('-'.repeat(80));

    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const hoyISO = hoy.toISOString();

    const { count: countEAHoy, error: errorEAHoy } = await supabase
      .from('entradasalida')
      .select('*', { count: 'exact', head: true })
      .not('rut', 'is', null)
      .neq('rut', '')
      .gte('created_at', hoyISO);

    const { count: countVisHoy, error: errorVisHoy } = await supabase
      .from('visitas')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', hoyISO);

    if (!errorEAHoy && !errorVisHoy) {
      console.log(`\n📊 Registros de hoy:`);
      console.log(`   - Entradasalida: ${countEAHoy || 0}`);
      console.log(`   - Visitas: ${countVisHoy || 0}`);
      
      const porcentaje = countEAHoy > 0 
        ? ((countVisHoy / countEAHoy) * 100).toFixed(1)
        : 0;
      
      console.log(`   - Porcentaje de sincronización: ${porcentaje}%`);
      
      if (countEAHoy > 0 && countVisHoy < countEAHoy * 0.8) {
        console.log(`   ⚠️  ADVERTENCIA: Menos del 80% de los registros están sincronizados`);
      } else if (countEAHoy > 0 && countVisHoy >= countEAHoy) {
        console.log(`   ✅ OK: Todos o más registros sincronizados (puede haber visitas manuales)`);
      }
    }

    // =====================================================
    // PARTE 6: DIAGNÓSTICO FINAL
    // =====================================================
    console.log('\n💡 PARTE 6: DIAGNÓSTICO FINAL');
    console.log('='.repeat(80));

    console.log('\n📋 RESUMEN:');
    console.log('   1. Verificar triggers: Requiere acceso SQL directo');
    console.log('   2. Datos recientes: Revisar arriba');
    console.log('   3. Sincronización: Revisar análisis arriba');
    
    console.log('\n🔧 RECOMENDACIONES:');
    console.log('   - Si hay RUTs sin sincronizar: Los triggers pueden estar deshabilitados');
    console.log('   - Si la sincronización es lenta: Revisar logs y rendimiento de triggers');
    console.log('   - Para verificar triggers directamente, ejecutar en Supabase SQL Editor:');
    console.log('     SELECT tgname, tgenabled FROM pg_trigger t');
    console.log('     JOIN pg_class c ON t.tgrelid = c.oid');
    console.log('     WHERE c.relname = \'entradasalida\' AND t.tgname NOT LIKE \'RI_%\';');

    console.log('\n✅ VERIFICACIÓN COMPLETADA\n');

  } catch (error) {
    console.error('\n❌ ERROR EN LA VERIFICACIÓN:', error);
    console.error('Stack:', error.stack);
  }
}

// Ejecutar verificación
verificarTriggers()
  .then(() => {
    console.log('\n✅ Proceso completado');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Error fatal:', error);
    process.exit(1);
  });




