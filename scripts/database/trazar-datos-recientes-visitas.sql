-- =====================================================
-- TRAZAR DATOS RECIENTES DE ENTRADA EN VISITAS
-- Sistema de Control de Acceso V2
-- =====================================================
-- 
-- OBJETIVO:
-- Identificar qué tabla está recibiendo los datos recientes de entrada
-- y verificar que se muestren correctamente en la app
--
-- FLUJO ESPERADO:
-- 1. Datos entran a entradasalida (tabla de entrada/salida)
-- 2. Triggers sincronizan automáticamente a visitas
-- 3. La app consulta visitas y muestra los datos
--
-- IMPORTANTE: 
-- - Este script debe ejecutarse en Supabase SQL Editor
-- - Revisa los últimos registros de ambas tablas
-- - Compara para detectar problemas de sincronización
--
-- =====================================================

-- =====================================================
-- PARTE 1: REGISTROS RECIENTES EN ENTRADASALIDA (ÚLTIMAS 2 HORAS)
-- =====================================================

SELECT 
    '📥 REGISTROS RECIENTES EN ENTRADASALIDA (ÚLTIMAS 2 HORAS)' as titulo,
    id,
    rut,
    fecha,
    i_o,
    created_at,
    EXTRACT(EPOCH FROM (NOW() - created_at)) / 60 as minutos_desde_creacion
FROM entradasalida
WHERE created_at >= NOW() - INTERVAL '2 hours'
  AND rut IS NOT NULL 
  AND rut != ''
ORDER BY created_at DESC
LIMIT 50;

-- =====================================================
-- PARTE 2: REGISTROS RECIENTES EN VISITAS (ÚLTIMAS 2 HORAS)
-- =====================================================

SELECT 
    '📋 REGISTROS RECIENTES EN VISITAS (ÚLTIMAS 2 HORAS)' as titulo,
    id,
    documento_visitante,
    nombre_visitante,
    fecha_visita,
    hora_entrada,
    hora_salida,
    estado,
    observaciones,
    created_at,
    updated_at,
    EXTRACT(EPOCH FROM (NOW() - created_at)) / 60 as minutos_desde_creacion
FROM visitas
WHERE created_at >= NOW() - INTERVAL '2 hours'
ORDER BY created_at DESC
LIMIT 50;

-- =====================================================
-- PARTE 3: COMPARACIÓN - ENTRADASALIDA vs VISITAS (HOY)
-- =====================================================

WITH entradasalida_hoy AS (
    SELECT 
        id,
        rut,
        fecha,
        i_o,
        created_at
    FROM entradasalida
    WHERE DATE(fecha) = CURRENT_DATE
      AND rut IS NOT NULL 
      AND rut != ''
      AND LENGTH(TRIM(rut)) > 0
),
visitas_hoy AS (
    SELECT 
        id,
        documento_visitante,
        fecha_visita,
        hora_entrada,
        estado,
        observaciones,
        created_at
    FROM visitas
    WHERE fecha_visita = CURRENT_DATE
)
SELECT 
    '🔍 COMPARACIÓN: ENTRADASALIDA vs VISITAS (HOY)' as titulo,
    es.id as id_entradasalida,
    es.rut,
    es.fecha,
    es.i_o,
    es.created_at as es_created_at,
    v.id as id_visita,
    v.documento_visitante,
    v.fecha_visita,
    v.hora_entrada,
    v.estado,
    v.created_at as v_created_at,
    CASE 
        WHEN v.id IS NULL THEN '❌ NO ESTÁ EN VISITAS'
        WHEN v.observaciones LIKE '%entradasalida%' OR v.observaciones LIKE '%Sincronizado%' THEN '✅ SINCRONIZADO'
        ELSE '⚠️ EXISTE PERO NO SINCRONIZADO'
    END as estado_sincronizacion,
    CASE 
        WHEN v.created_at IS NOT NULL THEN 
            ROUND(EXTRACT(EPOCH FROM (v.created_at - es.created_at)), 2)
        ELSE NULL
    END as diferencia_segundos
FROM entradasalida_hoy es
LEFT JOIN visitas_hoy v ON v.documento_visitante = es.rut 
    AND v.fecha_visita = DATE(es.fecha)
ORDER BY es.created_at DESC
LIMIT 50;

-- =====================================================
-- PARTE 4: REGISTROS EN ENTRADASALIDA QUE NO ESTÁN EN VISITAS
-- =====================================================

SELECT 
    '🚨 REGISTROS EN ENTRADASALIDA SIN SINCRONIZAR (HOY)' as titulo,
    es.id,
    es.rut,
    es.fecha,
    es.i_o,
    es.created_at,
    EXTRACT(EPOCH FROM (NOW() - es.created_at)) / 60 as minutos_desde_creacion,
    CASE 
        WHEN EXTRACT(EPOCH FROM (NOW() - es.created_at)) / 60 < 5 THEN '⚠️ MUY RECIENTE'
        WHEN EXTRACT(EPOCH FROM (NOW() - es.created_at)) / 60 < 30 THEN '❌ PENDIENTE'
        ELSE '🔴 CRÍTICO'
    END as severidad
FROM entradasalida es
WHERE DATE(es.fecha) = CURRENT_DATE
  AND es.rut IS NOT NULL 
  AND es.rut != ''
  AND LENGTH(TRIM(es.rut)) > 0
  AND NOT EXISTS (
      SELECT 1 
      FROM visitas v 
      WHERE v.documento_visitante = es.rut 
        AND v.fecha_visita = DATE(es.fecha)
  )
ORDER BY es.created_at DESC
LIMIT 50;

-- =====================================================
-- PARTE 5: VERIFICAR QUÉ TABLA ESTÁ RECIBIENDO LOS DATOS
-- =====================================================

SELECT 
    '📊 RESUMEN: QUÉ TABLA RECIBE LOS DATOS' as titulo,
    (SELECT COUNT(*) 
     FROM entradasalida 
     WHERE created_at >= NOW() - INTERVAL '2 hours'
       AND rut IS NOT NULL 
       AND rut != '') as registros_entradasalida_2h,
    (SELECT COUNT(*) 
     FROM visitas 
     WHERE created_at >= NOW() - INTERVAL '2 hours') as registros_visitas_2h,
    (SELECT COUNT(*) 
     FROM entradasalida 
     WHERE DATE(fecha) = CURRENT_DATE
       AND rut IS NOT NULL 
       AND rut != '') as registros_entradasalida_hoy,
    (SELECT COUNT(*) 
     FROM visitas 
     WHERE fecha_visita = CURRENT_DATE) as registros_visitas_hoy,
    (SELECT COUNT(*) 
     FROM entradasalida es
     WHERE DATE(es.fecha) = CURRENT_DATE
       AND es.rut IS NOT NULL 
       AND es.rut != ''
       AND NOT EXISTS (
           SELECT 1 
           FROM visitas v 
           WHERE v.documento_visitante = es.rut 
             AND v.fecha_visita = CURRENT_DATE
       )) as registros_sin_sincronizar_hoy;

-- =====================================================
-- PARTE 6: VERIFICAR TRIGGERS Y SU FUNCIONAMIENTO
-- =====================================================

SELECT 
    '⚙️ ESTADO DE TRIGGERS DE SINCRONIZACIÓN' as titulo,
    t.tgname as trigger_name,
    CASE 
        WHEN t.tgenabled = 'O' THEN '✅ HABILITADO'
        WHEN t.tgenabled = 'D' THEN '❌ DESHABILITADO - ¡PROBLEMA!'
        ELSE '⚠️ ' || t.tgenabled
    END as estado,
    p.proname as funcion_ejecutada,
    CASE 
        WHEN t.tgtype::integer & 4 = 4 THEN 'INSERT'
        ELSE ''
    END ||
    CASE 
        WHEN t.tgtype::integer & 8 = 8 THEN CASE WHEN t.tgtype::integer & 4 = 4 THEN ' | UPDATE' ELSE 'UPDATE' END
        ELSE ''
    END as eventos
FROM pg_trigger t
JOIN pg_class c ON t.tgrelid = c.oid
JOIN pg_proc p ON t.tgfoid = p.oid
WHERE c.relname = 'entradasalida'
  AND t.tgname NOT LIKE 'RI_%'
  AND (t.tgname LIKE '%sync%' OR t.tgname LIKE '%visita%')
ORDER BY t.tgname;

-- =====================================================
-- PARTE 7: ÚLTIMOS REGISTROS INSERTADOS EN CADA TABLA
-- =====================================================

-- Últimos 10 registros en entradasalida
SELECT 
    '📥 ÚLTIMOS 10 REGISTROS EN ENTRADASALIDA' as titulo,
    id,
    rut,
    fecha,
    i_o,
    created_at,
    'ENTRADASALIDA' as tabla_origen
FROM entradasalida
WHERE rut IS NOT NULL 
  AND rut != ''
ORDER BY created_at DESC
LIMIT 10;

-- Últimos 10 registros en visitas
SELECT 
    '📋 ÚLTIMOS 10 REGISTROS EN VISITAS' as titulo,
    id,
    documento_visitante,
    nombre_visitante,
    fecha_visita,
    hora_entrada,
    estado,
    observaciones,
    created_at,
    'VISITAS' as tabla_origen
FROM visitas
ORDER BY created_at DESC
LIMIT 10;

-- =====================================================
-- PARTE 8: ANÁLISIS DE ORIGEN DE DATOS EN VISITAS
-- =====================================================

SELECT 
    '🔍 ANÁLISIS: ORIGEN DE DATOS EN VISITAS (ÚLTIMAS 2 HORAS)' as titulo,
    CASE 
        WHEN observaciones LIKE '%Ingreso sincronizado desde entradasalida%' 
             OR observaciones LIKE '%Entrada actualizada desde entradasalida%'
             OR (observaciones LIKE '%entradasalida%' AND observaciones LIKE '%ID:%') THEN 'TRIGGER_SQL'
        WHEN observaciones = 'Sincronizado desde entradasalida' THEN 'SERVICIO_SYNC'
        WHEN observaciones IS NULL 
             OR (observaciones NOT LIKE '%entradasalida%' 
                 AND observaciones NOT LIKE '%Sincronizado%') THEN 'API_MANUAL'
        ELSE 'OTRO'
    END as origen,
    COUNT(*) as cantidad,
    MIN(created_at) as primera_insercion,
    MAX(created_at) as ultima_insercion
FROM visitas
WHERE created_at >= NOW() - INTERVAL '2 hours'
GROUP BY origen
ORDER BY cantidad DESC;

-- =====================================================
-- PARTE 9: DIAGNÓSTICO FINAL
-- =====================================================

WITH estadisticas AS (
    SELECT 
        (SELECT COUNT(*) FROM entradasalida WHERE DATE(fecha) = CURRENT_DATE AND rut IS NOT NULL AND rut != '') as total_entradasalida,
        (SELECT COUNT(*) FROM visitas WHERE fecha_visita = CURRENT_DATE) as total_visitas,
        (SELECT COUNT(*) FROM entradasalida es
         WHERE DATE(es.fecha) = CURRENT_DATE 
           AND es.rut IS NOT NULL 
           AND es.rut != ''
           AND NOT EXISTS (
               SELECT 1 FROM visitas v 
               WHERE v.documento_visitante = es.rut 
                 AND v.fecha_visita = CURRENT_DATE
           )) as pendientes,
        (SELECT COUNT(*) FROM pg_trigger t
         JOIN pg_class c ON t.tgrelid = c.oid
         WHERE c.relname = 'entradasalida'
           AND t.tgname NOT LIKE 'RI_%'
           AND t.tgenabled = 'O'
           AND (t.tgname LIKE '%sync%' OR t.tgname LIKE '%visita%')) as triggers_habilitados
)
SELECT 
    '💡 DIAGNÓSTICO FINAL' as titulo,
    estadisticas.total_entradasalida,
    estadisticas.total_visitas,
    estadisticas.pendientes,
    estadisticas.triggers_habilitados,
    CASE 
        WHEN estadisticas.triggers_habilitados = 0 THEN 
            '❌ CRÍTICO: Los triggers NO están habilitados. Los datos NO se sincronizan automáticamente.'
        WHEN estadisticas.pendientes > 0 THEN 
            '⚠️ ADVERTENCIA: Hay ' || estadisticas.pendientes || ' registros en entradasalida sin sincronizar en visitas.'
        WHEN estadisticas.total_visitas >= estadisticas.total_entradasalida * 0.9 THEN 
            '✅ OK: La mayoría de los datos están sincronizados.'
        ELSE 
            '⚠️ REVISAR: Puede haber un problema de sincronización.'
    END as diagnostico,
    CASE 
        WHEN estadisticas.triggers_habilitados = 0 THEN 
            'SOLUCIÓN: Ejecutar ALTER TABLE entradasalida ENABLE TRIGGER ALL;'
        WHEN estadisticas.pendientes > 0 THEN 
            'SOLUCIÓN: Ejecutar sincronización manual o verificar por qué los triggers no están funcionando.'
        ELSE 
            'No se requieren acciones inmediatas.'
    END as accion_sugerida
FROM estadisticas;

-- =====================================================
-- FIN DEL SCRIPT
-- =====================================================

/*
RESUMEN:

1. La app consulta: Tabla VISITAS (línea 39 de app/api/visitas/route.ts)
2. Los datos deben venir de: Tabla ENTRADASALIDA → Triggers → Tabla VISITAS
3. Si los datos no aparecen en la app:
   - Verificar que los triggers estén habilitados
   - Verificar que los datos estén en entradasalida
   - Verificar que los triggers estén sincronizando correctamente

CONSULTAS ÚTILES:

-- Ver registros recientes en entradasalida
SELECT * FROM entradasalida 
WHERE created_at >= NOW() - INTERVAL '1 hour'
ORDER BY created_at DESC;

-- Ver registros recientes en visitas
SELECT * FROM visitas 
WHERE created_at >= NOW() - INTERVAL '1 hour'
ORDER BY created_at DESC;

-- Verificar triggers
SELECT tgname, tgenabled FROM pg_trigger t
JOIN pg_class c ON t.tgrelid = c.oid
WHERE c.relname = 'entradasalida' AND t.tgname NOT LIKE 'RI_%';
*/




