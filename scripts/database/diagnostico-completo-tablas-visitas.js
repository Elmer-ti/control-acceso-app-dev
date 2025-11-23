/**
 * DIAGNÓSTICO COMPLETO: TABLAS Y VISTAS DE VISITAS
 * Sistema de Control de Acceso V2
 * 
 * Este script Node.js revisa toda la estructura de la base de datos
 * relacionada con visitas para identificar problemas y simplificar
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Error: Faltan variables de entorno');
  console.error('   NEXT_PUBLIC_SUPABASE_URL:', !!supabaseUrl);
  console.error('   SUPABASE_SERVICE_ROLE_KEY:', !!supabaseServiceKey);
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function diagnosticarTablasVisitas() {
  console.log('🔍 INICIANDO DIAGNÓSTICO COMPLETO DE TABLAS Y VISTAS DE VISITAS\n');
  console.log('='.repeat(80));

  try {
    // =====================================================
    // PARTE 1: LISTAR TODAS LAS TABLAS Y VISTAS RELACIONADAS CON VISITAS
    // =====================================================
    console.log('\n📋 PARTE 1: TABLAS Y VISTAS EXISTENTES');
    console.log('-'.repeat(80));

    const { data: tablas, error: errorTablas } = await supabase.rpc('exec_sql', {
      query: `
        SELECT 
          table_name,
          table_type,
          CASE 
            WHEN table_type = 'VIEW' THEN 'VISTA'
            WHEN table_type = 'BASE TABLE' THEN 'TABLA'
            ELSE table_type
          END as tipo
        FROM information_schema.tables
        WHERE table_schema = 'public'
          AND (
            table_name LIKE '%visita%' 
            OR table_name LIKE '%entradasalida%'
            OR table_name LIKE '%origen%'
            OR table_name LIKE '%dashboard%'
            OR table_name LIKE '%sincronizacion%'
          )
        ORDER BY table_type, table_name;
      `
    });

    if (errorTablas) {
      // Si no existe la función exec_sql, usar query directa
      const { data: tablasDirect, error } = await supabase
        .from('information_schema.tables')
        .select('*')
        .eq('table_schema', 'public')
        .or('table_name.ilike.%visita%,table_name.ilike.%entradasalida%,table_name.ilike.%origen%');

      if (error) {
        console.log('⚠️  No se pudo listar tablas directamente. Usando método alternativo...\n');
        await listarTablasAlternativo();
      } else {
        mostrarTablas(tablasDirect || []);
      }
    } else {
      mostrarTablas(tablas || []);
    }

    // =====================================================
    // PARTE 2: VERIFICAR ESTRUCTURA DE LA TABLA VISITAS
    // =====================================================
    console.log('\n📊 PARTE 2: ESTRUCTURA DE LA TABLA VISITAS');
    console.log('-'.repeat(80));

    const { data: columnas, error: errorColumnas } = await supabase
      .from('visitas')
      .select('*')
      .limit(0);

    if (errorColumnas) {
      console.error('❌ Error accediendo a la tabla visitas:', errorColumnas.message);
    } else {
      console.log('✅ La tabla visitas existe y es accesible');
      
      // Obtener estructura real
      const { data: estructura } = await supabase.rpc('exec_sql', {
        query: `
          SELECT 
            column_name,
            data_type,
            is_nullable,
            column_default
          FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name = 'visitas'
          ORDER BY ordinal_position;
        `
      });

      if (estructura) {
        console.log('\nColumnas de la tabla visitas:');
        estructura.forEach(col => {
          console.log(`  - ${col.column_name} (${col.data_type}) ${col.is_nullable === 'YES' ? 'NULL' : 'NOT NULL'}`);
        });
      }
    }

    // =====================================================
    // PARTE 3: VERIFICAR VISTAS Y SU DEFINICIÓN
    // =====================================================
    console.log('\n🔍 PARTE 3: VISTAS RELACIONADAS CON VISITAS');
    console.log('-'.repeat(80));

    const vistas = [
      'vista_origen_visitas',
      'vista_dashboard_visitas',
      'vista_visitas_sin_hora_entrada',
      'vista_sincronizacion_visitas',
      'visitas_pendientes_edicion'
    ];

    for (const vistaNombre of vistas) {
      const { data: vistaInfo } = await supabase.rpc('exec_sql', {
        query: `
          SELECT 
            table_name,
            view_definition
          FROM information_schema.views
          WHERE table_schema = 'public'
            AND table_name = '${vistaNombre}';
        `
      });

      if (vistaInfo && vistaInfo.length > 0) {
        console.log(`\n✅ Vista encontrada: ${vistaNombre}`);
        console.log(`   Definición (primeros 200 caracteres):`);
        console.log(`   ${vistaInfo[0].view_definition.substring(0, 200)}...`);
      } else {
        console.log(`❌ Vista NO existe: ${vistaNombre}`);
      }
    }

    // =====================================================
    // PARTE 4: VERIFICAR TRIGGERS EN VISITAS Y ENTRADASALIDA
    // =====================================================
    console.log('\n⚙️  PARTE 4: TRIGGERS RELACIONADOS');
    console.log('-'.repeat(80));

    const { data: triggers } = await supabase.rpc('exec_sql', {
      query: `
        SELECT 
          t.tgname as trigger_name,
          c.relname as table_name,
          CASE 
            WHEN t.tgenabled = 'O' THEN '✅ HABILITADO'
            WHEN t.tgenabled = 'D' THEN '❌ DESHABILITADO'
            ELSE '⚠️  ' || t.tgenabled
          END as estado,
          p.proname as funcion
        FROM pg_trigger t
        JOIN pg_class c ON t.tgrelid = c.oid
        JOIN pg_proc p ON t.tgfoid = p.oid
        WHERE c.relname IN ('visitas', 'entradasalida')
          AND t.tgname NOT LIKE 'RI_%'
        ORDER BY c.relname, t.tgname;
      `
    });

    if (triggers && triggers.length > 0) {
      console.log('\nTriggers encontrados:');
      triggers.forEach(trigger => {
        console.log(`  - ${trigger.trigger_name} en ${trigger.table_name}: ${trigger.estado} (función: ${trigger.funcion})`);
      });
    } else {
      console.log('⚠️  No se pudieron obtener los triggers (puede requerir permisos especiales)');
    }

    // =====================================================
    // PARTE 5: VERIFICAR FUNCIONES RELACIONADAS
    // =====================================================
    console.log('\n🔧 PARTE 5: FUNCIONES RELACIONADAS');
    console.log('-'.repeat(80));

    const { data: funciones } = await supabase.rpc('exec_sql', {
      query: `
        SELECT 
          routine_name,
          routine_type
        FROM information_schema.routines
        WHERE routine_schema = 'public'
          AND (
            routine_name LIKE '%visita%'
            OR routine_name LIKE '%sync%'
            OR routine_name LIKE '%sincronizar%'
            OR routine_name LIKE '%entradasalida%'
          )
        ORDER BY routine_name;
      `
    });

    if (funciones && funciones.length > 0) {
      console.log('\nFunciones encontradas:');
      funciones.forEach(func => {
        console.log(`  - ${func.routine_name} (${func.routine_type})`);
      });
    }

    // =====================================================
    // PARTE 6: CONTAR REGISTROS EN CADA TABLA/VISTA
    // =====================================================
    console.log('\n📈 PARTE 6: CONTEO DE REGISTROS');
    console.log('-'.repeat(80));

    // Contar en tabla visitas
    const { count: countVisitas } = await supabase
      .from('visitas')
      .select('*', { count: 'exact', head: true });

    console.log(`\n✅ Tabla visitas: ${countVisitas || 0} registros`);

    // Intentar contar en entradasalida
    const { count: countEntradasalida } = await supabase
      .from('entradasalida')
      .select('*', { count: 'exact', head: true });

    console.log(`✅ Tabla entradasalida: ${countEntradasalida || 0} registros`);

    // Intentar contar en vistas (puede fallar si no existen)
    for (const vistaNombre of ['vista_origen_visitas']) {
      try {
        const { count } = await supabase
          .from(vistaNombre)
          .select('*', { count: 'exact', head: true });
        console.log(`✅ Vista ${vistaNombre}: ${count || 0} registros`);
      } catch (error) {
        console.log(`❌ Vista ${vistaNombre}: No accesible o no existe`);
      }
    }

    // =====================================================
    // PARTE 7: VERIFICAR INSERCIONES RECIENTES
    // =====================================================
    console.log('\n🕐 PARTE 7: REGISTROS RECIENTES EN VISITAS');
    console.log('-'.repeat(80));

    const { data: visitasRecientes, error: errorRecientes } = await supabase
      .from('visitas')
      .select('id, documento_visitante, nombre_visitante, fecha_visita, estado, observaciones, created_at')
      .order('created_at', { ascending: false })
      .limit(10);

    if (errorRecientes) {
      console.error('❌ Error obteniendo visitas recientes:', errorRecientes.message);
    } else {
      console.log(`\nÚltimas ${visitasRecientes?.length || 0} visitas creadas:`);
      visitasRecientes?.forEach((v, i) => {
        console.log(`  ${i + 1}. ID: ${v.id} | RUT: ${v.documento_visitante} | Fecha: ${v.fecha_visita} | Estado: ${v.estado}`);
        if (v.observaciones) {
          console.log(`     Observaciones: ${v.observaciones.substring(0, 60)}...`);
        }
      });
    }

    // =====================================================
    // PARTE 8: RESUMEN Y RECOMENDACIONES
    // =====================================================
    console.log('\n💡 PARTE 8: RESUMEN Y RECOMENDACIONES');
    console.log('='.repeat(80));

    console.log('\n✅ ESTRUCTURA CORRECTA:');
    console.log('   - Tabla visitas: ÚNICA fuente de verdad para visitas');
    console.log('   - Tabla entradasalida: Fuente de datos de entrada/salida');
    console.log('   - Triggers: Sincronizan automáticamente entradasalida → visitas');

    console.log('\n⚠️  VISTAS (SOLO PARA CONSULTA, NO PARA INSERCIÓN):');
    console.log('   - vista_origen_visitas: Solo lectura, clasifica origen de visitas');
    console.log('   - vista_dashboard_visitas: Solo lectura, estadísticas');
    console.log('   - vista_visitas_sin_hora_entrada: Solo lectura, diagnóstico');
    console.log('   ⚠️  IMPORTANTE: Las vistas NO deben usarse para INSERT/UPDATE/DELETE');

    console.log('\n🔧 ACCIONES RECOMENDADAS:');
    console.log('   1. Verificar que TODO el código inserte solo en la tabla visitas');
    console.log('   2. Eliminar vistas innecesarias si no se usan');
    console.log('   3. Asegurar que los triggers estén habilitados');
    console.log('   4. Simplificar la estructura eliminando duplicaciones');

    console.log('\n✅ DIAGNÓSTICO COMPLETADO\n');

  } catch (error) {
    console.error('\n❌ ERROR EN EL DIAGNÓSTICO:', error);
    console.error('Stack:', error.stack);
  }
}

async function listarTablasAlternativo() {
  console.log('📋 Tablas y vistas relacionadas con visitas (método alternativo):\n');
  
  const nombresEsperados = [
    'visitas',
    'entradasalida',
    'vista_origen_visitas',
    'vista_dashboard_visitas',
    'vista_visitas_sin_hora_entrada',
    'vista_sincronizacion_visitas',
    'visitas_pendientes_edicion'
  ];

  for (const nombre of nombresEsperados) {
    try {
      const { data, error } = await supabase
        .from(nombre)
        .select('*')
        .limit(0);
      
      if (!error) {
        console.log(`  ✅ ${nombre} - Existe y es accesible`);
      } else if (error.code === 'PGRST116') {
        console.log(`  ❌ ${nombre} - No existe`);
      } else {
        console.log(`  ⚠️  ${nombre} - Error: ${error.message}`);
      }
    } catch (err) {
      console.log(`  ❌ ${nombre} - Error al verificar: ${err.message}`);
    }
  }
}

function mostrarTablas(tablas) {
  if (!tablas || tablas.length === 0) {
    console.log('⚠️  No se encontraron tablas/vistas relacionadas');
    return;
  }

  const tablasReales = tablas.filter(t => t.table_type === 'BASE TABLE');
  const vistas = tablas.filter(t => t.table_type === 'VIEW');

  console.log('\n📊 TABLAS REALES:');
  if (tablasReales.length > 0) {
    tablasReales.forEach(t => {
      console.log(`  ✅ ${t.table_name} (${t.tipo})`);
    });
  } else {
    console.log('  ⚠️  No se encontraron tablas');
  }

  console.log('\n👁️  VISTAS:');
  if (vistas.length > 0) {
    vistas.forEach(v => {
      console.log(`  ✅ ${v.table_name} (${v.tipo}) - ⚠️  SOLO LECTURA`);
    });
  } else {
    console.log('  ℹ️  No se encontraron vistas');
  }
}

// Ejecutar diagnóstico
diagnosticarTablasVisitas()
  .then(() => {
    console.log('\n✅ Proceso completado');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Error fatal:', error);
    process.exit(1);
  });




