const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Colores para la consola
const colors = {
    reset: '\x1b[0m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    cyan: '\x1b[36m',
    magenta: '\x1b[35m'
};

function log(message, color = 'reset') {
    console.log(`${colors[color]}${message}${colors.reset}`);
}

function logSection(title) {
    console.log('\n' + '='.repeat(60));
    log(title, 'cyan');
    console.log('='.repeat(60));
}

async function diagnosticarTriggers() {
    logSection('🔍 DIAGNÓSTICO COMPLETO DE TRIGGERS EN entradasalida');

    try {
        // Mostrar queries SQL para ejecutar manualmente
        logSection('1️⃣ QUERIES SQL PARA EJECUTAR EN SUPABASE SQL EDITOR');
        mostrarQueriesSQL();

        // 2. Verificar funciones relacionadas
        logSection('2️⃣ VERIFICACIÓN DE FUNCIONES CONOCIDAS');
        await verificarFunciones();

        // 3. Verificar permisos y RLS
        logSection('3️⃣ PERMISOS Y RLS');
        await verificarPermisos();

        // 4. Probar inserción de prueba
        logSection('4️⃣ PRUEBA DE INSERCIÓN');
        await probarInsercion();

        // 5. Verificar registros recientes
        logSection('5️⃣ REGISTROS RECIENTES Y SINCRONIZACIÓN');
        await verificarRegistrosRecientes();

        // 6. Verificar logs de errores recientes
        logSection('6️⃣ RESUMEN Y RECOMENDACIONES');
        await mostrarRecomendaciones();

    } catch (error) {
        log(`\n❌ Error en el diagnóstico: ${error.message}`, 'red');
        console.error(error);
    }
}

function mostrarQueriesSQL() {
    const queries = [
        {
            titulo: 'A) Ver todos los triggers en entradasalida',
            query: `
SELECT 
    t.tgname as trigger_name,
    CASE 
        WHEN t.tgenabled = 'O' THEN '✅ HABILITADO'
        WHEN t.tgenabled = 'D' THEN '❌ DESHABILITADO'
        ELSE t.tgenabled
    END as estado,
    p.proname as funcion_ejecutada,
    CASE 
        WHEN t.tgtype::integer & 2 = 2 THEN 'BEFORE'
        WHEN t.tgtype::integer & 64 = 64 THEN 'INSTEAD OF'
        ELSE 'AFTER'
    END as cuando_ejecuta,
    CASE 
        WHEN t.tgtype::integer & 4 = 4 THEN 'INSERT'
        WHEN t.tgtype::integer & 8 = 8 THEN 'DELETE'
        WHEN t.tgtype::integer & 16 = 16 THEN 'UPDATE'
        WHEN t.tgtype::integer & 20 = 20 THEN 'INSERT, UPDATE'
        ELSE 'OTRO'
    END as evento,
    pg_get_triggerdef(t.oid) as definicion_completa
FROM pg_trigger t
JOIN pg_class c ON t.tgrelid = c.oid
JOIN pg_proc p ON t.tgfoid = p.oid
WHERE c.relname = 'entradasalida'
  AND t.tgname NOT LIKE 'RI_%'  -- Excluir triggers de foreign keys
ORDER BY t.tgname;
            `
        },
        {
            titulo: 'B) Verificar funciones de trigger y SECURITY DEFINER',
            query: `
SELECT 
    p.proname as funcion_nombre,
    CASE 
        WHEN p.prosecdef THEN '✅ SÍ'
        ELSE '❌ NO - PROBLEMA POTENCIAL'
    END as tiene_security_definer,
    p.prosecdef as valor_booleano
FROM pg_proc p
WHERE p.proname LIKE '%sync%entradasalida%'
   OR p.proname LIKE '%sincronizar%visita%'
   OR p.proname LIKE '%entradasalida%visita%'
ORDER BY p.proname;
            `
        },
        {
            titulo: 'C) Ver definición completa de funciones (para debug)',
            query: `
SELECT 
    p.proname as funcion_nombre,
    pg_get_functiondef(p.oid) as definicion_completa
FROM pg_proc p
WHERE p.proname LIKE '%sync%entradasalida%'
ORDER BY p.proname;
            `
        },
        {
            titulo: 'D) Verificar RLS en entradasalida',
            query: `
SELECT 
    schemaname,
    tablename,
    rowsecurity as rls_habilitado,
    CASE 
        WHEN rowsecurity THEN '⚠️ RLS HABILITADO - Los triggers deben usar SECURITY DEFINER'
        ELSE '✅ RLS DESHABILITADO'
    END as recomendacion
FROM pg_tables 
WHERE tablename = 'entradasalida';
            `
        },
        {
            titulo: 'E) Ver registros recientes sin visita correspondiente',
            query: `
SELECT 
    e.id,
    e.rut,
    e.fecha,
    e.i_o,
    e.created_at,
    '⚠️ NO TIENE VISITA' as problema
FROM entradasalida e
WHERE NOT EXISTS (
    SELECT 1 
    FROM visitas v 
    WHERE v.documento_visitante = e.rut 
      AND (v.observaciones LIKE '%ID: ' || e.id || '%'
           OR (v.fecha_visita = e.fecha::DATE 
               AND v.hora_entrada = e.fecha::TIME))
)
AND e.created_at >= CURRENT_DATE - INTERVAL '7 days'
ORDER BY e.created_at DESC
LIMIT 20;
            `
        },
        {
            titulo: 'F) Contar triggers por tipo',
            query: `
SELECT 
    CASE 
        WHEN t.tgenabled = 'O' THEN 'Habilitados'
        WHEN t.tgenabled = 'D' THEN 'Deshabilitados'
        ELSE 'Otros'
    END as estado,
    COUNT(*) as cantidad
FROM pg_trigger t
JOIN pg_class c ON t.tgrelid = c.oid
WHERE c.relname = 'entradasalida'
  AND t.tgname NOT LIKE 'RI_%'
GROUP BY t.tgenabled;
            `
        }
    ];

    queries.forEach((item, index) => {
        log(`\n${item.titulo}:`, 'blue');
        log(item.query.trim(), 'magenta');
        if (index < queries.length - 1) {
            log('\n' + '─'.repeat(60), 'cyan');
        }
    });

    log('\n💡 Copia y pega estos queries en Supabase SQL Editor para obtener información detallada', 'yellow');
}

async function verificarFunciones() {
    log('Lista de funciones conocidas que deberían existir:', 'cyan');
    
    const funcionesConocidas = [
        {
            nombre: 'sync_entradasalida_to_visitas_insert',
            descripcion: 'Función para sincronizar INSERT en entradasalida -> visitas',
            debeTenerSecurityDefiner: true
        },
        {
            nombre: 'sync_entradasalida_to_visitas_update',
            descripcion: 'Función para sincronizar UPDATE en entradasalida -> visitas',
            debeTenerSecurityDefiner: true
        },
        {
            nombre: 'sync_entradasalida_to_visitas_simple',
            descripcion: 'Función simple de sincronización (alternativa)',
            debeTenerSecurityDefiner: true
        }
    ];

    funcionesConocidas.forEach((func, index) => {
        log(`\n${index + 1}. ${func.nombre}`, 'blue');
        log(`   Descripción: ${func.descripcion}`, 'cyan');
        log(`   Debe tener SECURITY DEFINER: ${func.debeTenerSecurityDefiner ? '✅ SÍ' : '❌ NO'}`, 
            func.debeTenerSecurityDefiner ? 'green' : 'yellow');
    });

    log('\n⚠️  PROBLEMA COMÚN: Si las funciones NO tienen SECURITY DEFINER, los inserts pueden fallar con RLS', 'yellow');
    log('   Solución: Agregar SECURITY DEFINER SET search_path = public a las funciones', 'yellow');
}

async function verificarPermisos() {
    log('Verificando permisos básicos...', 'cyan');
    
    try {
        // Intentar leer la tabla
        const { data: testRead, error: errorRead } = await supabase
            .from('entradasalida')
            .select('id')
            .limit(1);

        if (errorRead) {
            log(`   ❌ Error leyendo tabla: ${errorRead.message}`, 'red');
            if (errorRead.code === '42501') {
                log('   ⚠️  PROBLEMA: Error de permisos (RLS bloqueando lectura)', 'yellow');
            }
        } else {
            log('   ✅ Permisos de lectura: OK', 'green');
        }

        // Verificar estructura de la tabla
        log('\nVerificando estructura de la tabla...', 'cyan');
        const { data: estructura, error: errorEstructura } = await supabase
            .from('entradasalida')
            .select('*')
            .limit(0);

        if (errorEstructura) {
            log(`   ⚠️  Error obteniendo estructura: ${errorEstructura.message}`, 'yellow');
        } else {
            log('   ✅ Estructura de tabla accesible', 'green');
        }

        log('\n💡 Para verificar RLS, ejecuta el query SQL en la sección 1', 'yellow');
        
    } catch (error) {
        log(`   ⚠️  Error verificando permisos: ${error.message}`, 'yellow');
    }
}

async function probarInsercion() {
    const testData = {
        rut: '99999999-9',
        fecha: new Date().toISOString(),
        i_o: 'I'
    };

    try {
        log('Intentando insertar registro de prueba...', 'cyan');
        
        const { data, error } = await supabase
            .from('entradasalida')
            .insert(testData)
            .select();

        if (error) {
            log(`❌ Error al insertar: ${error.message}`, 'red');
            log(`   Código: ${error.code}`, 'red');
            log(`   Detalles: ${JSON.stringify(error, null, 2)}`, 'red');
            
            if (error.code === '42501') {
                log('\n⚠️  PROBLEMA DETECTADO: Error de permisos (RLS)', 'yellow');
                log('   Solución: El trigger debe usar SECURITY DEFINER', 'yellow');
            } else if (error.message.includes('trigger')) {
                log('\n⚠️  PROBLEMA DETECTADO: Error en el trigger', 'yellow');
                log('   El trigger puede estar fallando durante la ejecución', 'yellow');
            } else if (error.message.includes('constraint')) {
                log('\n⚠️  PROBLEMA DETECTADO: Violación de constraint', 'yellow');
                log('   Verifica los valores permitidos en la columna i_o', 'yellow');
            }
        } else {
            log('✅ Inserción exitosa', 'green');
            log(`   ID del registro: ${data[0]?.id}`, 'green');
            
            // Limpiar el registro de prueba
            if (data && data.length > 0) {
                await supabase
                    .from('entradasalida')
                    .delete()
                    .eq('id', data[0].id);
                log('   Registro de prueba eliminado', 'cyan');
            }

            // Verificar si se creó una visita
            const { data: visitas, error: errorVisitas } = await supabase
                .from('visitas')
                .select('*')
                .eq('documento_visitante', testData.rut)
                .order('created_at', { ascending: false })
                .limit(1);

            if (visitas && visitas.length > 0) {
                const visita = visitas[0];
                if (visita.observaciones && visita.observaciones.includes('entradasalida')) {
                    log('✅ El trigger creó una visita correctamente', 'green');
                    // Limpiar la visita de prueba
                    await supabase
                        .from('visitas')
                        .delete()
                        .eq('id', visita.id);
                } else {
                    log('⚠️  Se creó una visita pero no parece ser del trigger', 'yellow');
                }
            } else {
                log('⚠️  El trigger NO creó una visita', 'yellow');
                log('   Esto puede indicar que el trigger no está funcionando', 'yellow');
            }
        }
    } catch (error) {
        log(`❌ Error inesperado: ${error.message}`, 'red');
    }
}

async function diagnosticarManual() {
    log('\n📋 DIAGNÓSTICO MANUAL', 'cyan');
    log('Ejecuta estos queries en el SQL Editor de Supabase:\n', 'yellow');
    
    const queries = [
        {
            titulo: '1. Ver todos los triggers',
            query: `
SELECT 
    tgname as nombre_trigger,
    CASE 
        WHEN tgenabled = 'O' THEN 'Habilitado'
        WHEN tgenabled = 'D' THEN 'Deshabilitado'
        ELSE 'Otro'
    END as estado,
    pg_get_triggerdef(oid) as definicion
FROM pg_trigger 
WHERE tgrelid = 'entradasalida'::regclass
  AND NOT tgisinternal
ORDER BY tgname;
            `
        },
        {
            titulo: '2. Ver funciones de trigger',
            query: `
SELECT 
    p.proname as nombre_funcion,
    p.prosecdef as tiene_security_definer,
    CASE 
        WHEN p.prosecdef THEN '✅ SÍ'
        ELSE '❌ NO'
    END as security_definer
FROM pg_proc p
WHERE p.proname LIKE '%sync%entradasalida%'
   OR p.proname LIKE '%sincronizar%visita%'
ORDER BY p.proname;
            `
        },
        {
            titulo: '3. Verificar RLS',
            query: `
SELECT 
    schemaname,
    tablename,
    rowsecurity as rls_habilitado
FROM pg_tables 
WHERE tablename = 'entradasalida';
            `
        },
        {
            titulo: '4. Ver definición completa de funciones',
            query: `
SELECT 
    p.proname as nombre_funcion,
    pg_get_functiondef(p.oid) as definicion_completa
FROM pg_proc p
WHERE p.proname LIKE '%sync%entradasalida%'
ORDER BY p.proname;
            `
        }
    ];

    queries.forEach((item, index) => {
        log(`\n${item.titulo}:`, 'blue');
        log(item.query, 'magenta');
    });
}

async function verificarRegistrosRecientes() {
    try {
        log('Obteniendo últimos 5 registros de entradasalida...', 'cyan');
        
        const { data: registros, error: errorRegistros } = await supabase
            .from('entradasalida')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(5);

        if (errorRegistros) {
            log(`   ❌ Error obteniendo registros: ${errorRegistros.message}`, 'red');
            return;
        }

        if (!registros || registros.length === 0) {
            log('   ⚠️  No hay registros recientes en entradasalida', 'yellow');
            return;
        }

        log(`   ✅ Se encontraron ${registros.length} registro(s) reciente(s)`, 'green');
        
        // Verificar si tienen visitas correspondientes
        for (const registro of registros) {
            // Buscar visitas por RUT y que tengan el ID en observaciones
            const { data: visitas, error: errorVisitas } = await supabase
                .from('visitas')
                .select('id, estado, observaciones, fecha_visita')
                .eq('documento_visitante', registro.rut)
                .ilike('observaciones', `%ID: ${registro.id}%`)
                .limit(1);

            const tieneVisita = visitas && visitas.length > 0;
            const estado = tieneVisita ? '✅' : '❌';
            const color = tieneVisita ? 'green' : 'red';
            
            log(`\n   ${estado} Registro ID: ${registro.id}`, color);
            log(`      RUT: ${registro.rut}`, 'cyan');
            log(`      Tipo: ${registro.i_o}`, 'cyan');
            log(`      Fecha: ${registro.fecha}`, 'cyan');
            log(`      Tiene visita: ${tieneVisita ? 'SÍ' : 'NO'}`, tieneVisita ? 'green' : 'red');
            
            if (tieneVisita && visitas[0]) {
                log(`      Visita ID: ${visitas[0].id}, Estado: ${visitas[0].estado}`, 'green');
            } else {
                log(`      ⚠️  PROBLEMA: Este registro NO tiene visita correspondiente`, 'yellow');
                log(`      Esto indica que el trigger NO está funcionando correctamente`, 'yellow');
            }
        }

        // Estadísticas
        const { count: totalRegistros } = await supabase
            .from('entradasalida')
            .select('*', { count: 'exact', head: true });

        log(`\n   📊 Total de registros en entradasalida: ${totalRegistros || 0}`, 'cyan');

    } catch (error) {
        log(`   ⚠️  Error verificando registros: ${error.message}`, 'yellow');
    }
}

async function mostrarRecomendaciones() {
    log('\n📝 RECOMENDACIONES:', 'cyan');
    
    const recomendaciones = [
        '1. Verifica que solo haya 2 triggers activos: uno para INSERT y uno para UPDATE',
        '2. Las funciones de trigger deben tener SECURITY DEFINER para bypasear RLS',
        '3. Si hay múltiples triggers, elimina los duplicados',
        '4. Verifica que los triggers no fallen silenciosamente (deben tener manejo de errores)',
        '5. Revisa los logs de Supabase para errores relacionados con triggers',
        '6. Si el problema persiste, deshabilita temporalmente los triggers con:',
        '   ALTER TABLE entradasalida DISABLE TRIGGER ALL;',
        '7. Luego habilítalos uno por uno para identificar cuál causa el problema'
    ];

    recomendaciones.forEach(rec => {
        log(`   ${rec}`, 'yellow');
    });

    log('\n💡 Script SQL para limpiar y recrear triggers:', 'cyan');
    log(`
-- Deshabilitar todos los triggers
ALTER TABLE entradasalida DISABLE TRIGGER ALL;

-- Eliminar triggers existentes
DROP TRIGGER IF EXISTS tr_sync_entradasalida_insert ON entradasalida;
DROP TRIGGER IF EXISTS tr_sync_entradasalida_update ON entradasalida;
DROP TRIGGER IF EXISTS tr_sync_entradasalida_simple ON entradasalida;

-- Eliminar funciones
DROP FUNCTION IF EXISTS sync_entradasalida_to_visitas_insert() CASCADE;
DROP FUNCTION IF EXISTS sync_entradasalida_to_visitas_update() CASCADE;
DROP FUNCTION IF EXISTS sync_entradasalida_to_visitas_simple() CASCADE;

-- Luego recrear las funciones y triggers necesarios
-- (Usa el script: scripts/database/aplicar-trigger-corregido-definitivo.sql)
    `, 'magenta');
}

// Ejecutar diagnóstico
diagnosticarTriggers()
    .then(() => {
        log('\n✅ Diagnóstico completado', 'green');
        process.exit(0);
    })
    .catch((error) => {
        log(`\n❌ Error fatal: ${error.message}`, 'red');
        console.error(error);
        process.exit(1);
    });

