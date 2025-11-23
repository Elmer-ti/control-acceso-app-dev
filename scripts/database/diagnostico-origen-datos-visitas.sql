-- =====================================================
-- DIAGNÓSTICO: ORIGEN DE DATOS EN TABLA VISITAS
-- Sistema de Control de Acceso V2
-- =====================================================
-- 
-- OBJETIVO:
-- Identificar de dónde vienen los datos que entran a la tabla visitas
-- y detectar problemas de sincronización en tiempo real
--
-- IMPORTANTE: 
-- - Este script debe ejecutarse en Supabase SQL Editor
-- - Muestra el origen de cada registro y detecta desincronizaciones
--
-- =====================================================

-- =====================================================
-- PARTE 1: IDENTIFICAR ORIGEN DE CADA REGISTRO
-- =====================================================

-- Vista que clasifica el origen de cada visita
CREATE OR REPLACE VIEW vista_origen_visitas AS
SELECT 
    v.id,
    v.documento_visitante,
    v.nombre_visitante,
    v.fecha_visita,
    v.hora_entrada,
    v.hora_salida,
    v.estado,
    v.created_at,
    v.updated_at,
    v.observaciones,
    -- Clasificar el origen basado en las observaciones y patrones
    CASE 
        -- Origen: Trigger SQL (sincronización automática en tiempo real desde entradasalida)
        -- Los triggers insertan con: "Ingreso sincronizado desde entradasalida - ID: X" o "Entrada actualizada desde entradasalida"
        WHEN v.observaciones LIKE '%Ingreso sincronizado desde entradasalida%' 
             OR v.observaciones LIKE '%Entrada actualizada desde entradasalida%'
             OR v.observaciones LIKE '%Salida registrada%entradasalida%'
             OR (v.observaciones LIKE '%entradasalida%' AND v.observaciones LIKE '%ID:%') THEN 'TRIGGER_SQL'
        
        -- Origen: Servicio de sincronización automática (TypeScript - cada 30 segundos)
        -- El servicio sync inserta con: "Sincronizado desde entradasalida" (sin ID)
        WHEN v.observaciones = 'Sincronizado desde entradasalida' 
             OR (v.observaciones LIKE '%Sincronizado desde entradasalida%' 
                 AND v.observaciones NOT LIKE '%ID:%'
                 AND v.observaciones NOT LIKE '%Ingreso sincronizado%'
                 AND v.observaciones NOT LIKE '%Entrada actualizada%') THEN 'SERVICIO_SYNC'
        
        -- Origen: API POST manual (inserción directa desde el frontend)
        -- Las visitas manuales no tienen observaciones o tienen observaciones personalizadas
        WHEN v.observaciones IS NULL 
             OR (v.observaciones NOT LIKE '%entradasalida%' 
                 AND v.observaciones NOT LIKE '%Sincronizado%'
                 AND v.observaciones NOT LIKE '%sincronizado%'
                 AND v.observaciones NOT LIKE '%Sincronización%') THEN 'API_MANUAL'
        
        -- Origen: Residente (identificado por el servicio de sync)
        WHEN v.observaciones LIKE '%Residente - Sincronizado%' 
             OR v.observaciones LIKE '%Residente%Sincronizado%' THEN 'RESIDENTE_SYNC'
        
        -- Origen desconocido
        ELSE 'ORIGEN_DESCONOCIDO'
    END as origen,
    
    -- Extraer ID de entradasalida si existe en observaciones
    CASE 
        WHEN v.observaciones ~ 'ID: (\d+)' THEN 
            (regexp_match(v.observaciones, 'ID: (\d+)'))[1]::INTEGER
        ELSE NULL
    END as id_entradasalida
    
FROM visitas v;

-- =====================================================
-- PARTE 2: ESTADÍSTICAS POR ORIGEN
-- =====================================================

SELECT 
    '📊 ESTADÍSTICAS POR ORIGEN DE DATOS' as titulo,
    origen,
    COUNT(*) as total_registros,
    COUNT(CASE WHEN fecha_visita = CURRENT_DATE THEN 1 END) as registros_hoy,
    COUNT(CASE WHEN fecha_visita >= CURRENT_DATE - INTERVAL '7 days' THEN 1 END) as registros_ultima_semana,
    MIN(created_at) as primer_registro,
    MAX(created_at) as ultimo_registro
FROM vista_origen_visitas
GROUP BY origen
ORDER BY total_registros DESC;

-- =====================================================
-- PARTE 3: REGISTROS DE HOY - COMPARACIÓN CON ENTRADASALIDA
-- =====================================================

-- Verificar si hay registros en entradasalida de hoy que no están en visitas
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
        documento_visitante,
        id_entradasalida,
        origen
    FROM vista_origen_visitas
    WHERE fecha_visita = CURRENT_DATE
)
SELECT 
    '⚠️ REGISTROS EN ENTRADASALIDA DE HOY SIN SINCRONIZAR' as titulo,
    es.id as id_entradasalida,
    es.rut,
    es.fecha,
    es.i_o,
    es.created_at,
    CASE 
        WHEN v.documento_visitante IS NULL THEN '❌ NO SINCRONIZADO'
        ELSE '✅ SINCRONIZADO'
    END as estado_sincronizacion,
    v.origen as origen_sincronizacion
FROM entradasalida_hoy es
LEFT JOIN visitas_hoy v ON v.documento_visitante = es.rut 
    AND (v.id_entradasalida = es.id OR v.id_entradasalida IS NULL)
ORDER BY es.created_at DESC
LIMIT 50;

-- =====================================================
-- PARTE 4: REGISTROS RECIENTES CON SU ORIGEN
-- =====================================================

SELECT 
    '📋 REGISTROS RECIENTES (ÚLTIMAS 24 HORAS)' as titulo,
    v.id,
    v.documento_visitante,
    v.nombre_visitante,
    v.fecha_visita,
    v.hora_entrada,
    v.estado,
    v.origen,
    v.id_entradasalida,
    v.created_at,
    CASE 
        WHEN v.origen = 'TRIGGER_SQL' THEN '🔄 Trigger SQL (tiempo real)'
        WHEN v.origen = 'SERVICIO_SYNC' THEN '⚙️ Servicio Sync (cada 30s)'
        WHEN v.origen = 'API_MANUAL' THEN '✍️ API Manual (POST)'
        WHEN v.origen = 'RESIDENTE_SYNC' THEN '👤 Residente Sync'
        ELSE '❓ Origen desconocido'
    END as descripcion_origen,
    v.observaciones
FROM vista_origen_visitas v
WHERE v.created_at >= NOW() - INTERVAL '24 hours'
ORDER BY v.created_at DESC
LIMIT 100;

-- =====================================================
-- PARTE 5: VERIFICAR TRIGGERS ACTIVOS Y SU ESTADO
-- =====================================================

-- Verificar triggers en entradasalida
SELECT 
    '🔧 TRIGGERS ACTIVOS EN ENTRADASALIDA' as titulo,
    t.tgname as trigger_name,
    CASE 
        WHEN t.tgenabled = 'O' THEN '✅ HABILITADO'
        WHEN t.tgenabled = 'D' THEN '❌ DESHABILITADO'
        WHEN t.tgenabled = 'A' THEN '⚠️ ALWAYS'
        WHEN t.tgenabled = 'R' THEN '⚠️ REPLICA'
        ELSE '❓ DESCONOCIDO'
    END as estado,
    CASE t.tgtype::integer & 2
        WHEN 2 THEN 'BEFORE'
        ELSE 'AFTER'
    END as timing,
    CASE t.tgtype::integer & 4
        WHEN 4 THEN 'INSERT'
        ELSE ''
    END ||
    CASE t.tgtype::integer & 8
        WHEN 8 THEN CASE WHEN t.tgtype::integer & 4 = 4 THEN ' | UPDATE' ELSE 'UPDATE' END
        ELSE ''
    END ||
    CASE t.tgtype::integer & 16
        WHEN 16 THEN ' | DELETE'
        ELSE ''
    END as eventos,
    p.proname as funcion_ejecutada
FROM pg_trigger t
JOIN pg_proc p ON t.tgfoid = p.oid
JOIN pg_class c ON t.tgrelid = c.oid
WHERE c.relname = 'entradasalida'
  AND t.tgname NOT LIKE 'RI_%'  -- Excluir triggers de foreign keys
ORDER BY t.tgname;

-- Verificar si los triggers están funcionando correctamente
-- Comparar registros recientes de entradasalida con visitas creadas por triggers
WITH entradasalida_recientes AS (
    SELECT 
        id,
        rut,
        fecha,
        i_o,
        created_at
    FROM entradasalida
    WHERE created_at >= NOW() - INTERVAL '1 hour'
      AND rut IS NOT NULL 
      AND rut != ''
),
visitas_por_trigger AS (
    SELECT 
        documento_visitante,
        created_at,
        observaciones
    FROM visitas
    WHERE created_at >= NOW() - INTERVAL '1 hour'
      AND (observaciones LIKE '%Ingreso sincronizado desde entradasalida%'
           OR observaciones LIKE '%Entrada actualizada desde entradasalida%'
           OR observaciones LIKE '%entradasalida%ID:%')
)
SELECT 
    '🔍 VERIFICACIÓN DE TRIGGERS (ÚLTIMA HORA)' as titulo,
    (SELECT COUNT(*) FROM entradasalida_recientes) as registros_entradasalida,
    (SELECT COUNT(*) FROM visitas_por_trigger) as visitas_creadas_por_trigger,
    CASE 
        WHEN (SELECT COUNT(*) FROM entradasalida_recientes) > 0 THEN
            ROUND(
                (SELECT COUNT(*)::DECIMAL FROM visitas_por_trigger) / 
                NULLIF((SELECT COUNT(*) FROM entradasalida_recientes), 0) * 100, 
                2
            )
        ELSE 0
    END as porcentaje_sincronizacion_trigger,
    CASE 
        WHEN (SELECT COUNT(*) FROM entradasalida_recientes) > 0 
             AND (SELECT COUNT(*) FROM visitas_por_trigger) = 0 THEN '❌ TRIGGERS NO ESTÁN FUNCIONANDO'
        WHEN (SELECT COUNT(*) FROM entradasalida_recientes) > 0 
             AND (SELECT COUNT(*) FROM visitas_por_trigger) < (SELECT COUNT(*) FROM entradasalida_recientes) THEN '⚠️ TRIGGERS FUNCIONANDO PARCIALMENTE'
        WHEN (SELECT COUNT(*) FROM entradasalida_recientes) = 0 THEN 'ℹ️ NO HAY REGISTROS RECIENTES PARA VERIFICAR'
        ELSE '✅ TRIGGERS FUNCIONANDO CORRECTAMENTE'
    END as estado_triggers;

-- =====================================================
-- PARTE 6: COMPARACIÓN DE DATOS DE HOY
-- =====================================================

SELECT 
    '📊 COMPARACIÓN: ENTRADASALIDA vs VISITAS (HOY)' as titulo,
    (SELECT COUNT(*) 
     FROM entradasalida 
     WHERE DATE(fecha) = CURRENT_DATE 
       AND rut IS NOT NULL 
       AND rut != '') as total_entradasalida_hoy,
    (SELECT COUNT(*) 
     FROM visitas 
     WHERE fecha_visita = CURRENT_DATE) as total_visitas_hoy,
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
       )) as registros_sin_sincronizar,
    ROUND(
        (SELECT COUNT(*)::DECIMAL 
         FROM visitas 
         WHERE fecha_visita = CURRENT_DATE) / 
        NULLIF((SELECT COUNT(*) 
                FROM entradasalida 
                WHERE DATE(fecha) = CURRENT_DATE 
                  AND rut IS NOT NULL 
                  AND rut != ''), 0) * 100, 
        2
    ) as porcentaje_sincronizacion;

-- =====================================================
-- PARTE 7: REGISTROS CON PROBLEMAS DE SINCRONIZACIÓN
-- =====================================================

-- Encontrar registros en entradasalida que deberían estar en visitas pero no lo están
WITH registros_pendientes AS (
    SELECT 
        es.id,
        es.rut,
        es.fecha,
        es.i_o,
        es.created_at,
        CASE 
            WHEN NOT EXISTS (
                SELECT 1 
                FROM visitas v 
                WHERE v.documento_visitante = es.rut 
                  AND DATE(es.fecha) = v.fecha_visita
            ) THEN '❌ FALTA EN VISITAS'
            WHEN NOT EXISTS (
                SELECT 1 
                FROM visitas v 
                WHERE v.documento_visitante = es.rut 
                  AND DATE(es.fecha) = v.fecha_visita
                  AND (v.observaciones LIKE '%entradasalida%' OR v.observaciones LIKE '%Sincronizado%')
            ) THEN '⚠️ EXISTE PERO NO SINCRONIZADO'
            ELSE '✅ OK'
        END as estado
    FROM entradasalida es
    WHERE es.rut IS NOT NULL 
      AND es.rut != ''
      AND LENGTH(TRIM(es.rut)) > 0
      AND es.created_at >= CURRENT_DATE - INTERVAL '7 days'
)
SELECT 
    '🚨 REGISTROS CON PROBLEMAS DE SINCRONIZACIÓN (ÚLTIMOS 7 DÍAS)' as titulo,
    id,
    rut,
    fecha,
    i_o,
    created_at,
    estado
FROM registros_pendientes
WHERE estado != '✅ OK'
ORDER BY created_at DESC
LIMIT 50;

-- =====================================================
-- PARTE 8: RESUMEN EJECUTIVO
-- =====================================================

SELECT 
    '📈 RESUMEN EJECUTIVO' as titulo,
    (SELECT COUNT(*) FROM visitas) as total_visitas,
    (SELECT COUNT(*) FROM visitas WHERE fecha_visita = CURRENT_DATE) as visitas_hoy,
    (SELECT COUNT(*) FROM entradasalida WHERE DATE(fecha) = CURRENT_DATE AND rut IS NOT NULL AND rut != '') as entradasalida_hoy,
    (SELECT COUNT(*) FROM vista_origen_visitas WHERE origen = 'TRIGGER_SQL') as desde_trigger_sql,
    (SELECT COUNT(*) FROM vista_origen_visitas WHERE origen = 'SERVICIO_SYNC') as desde_servicio_sync,
    (SELECT COUNT(*) FROM vista_origen_visitas WHERE origen = 'API_MANUAL') as desde_api_manual,
    (SELECT COUNT(*) FROM vista_origen_visitas WHERE origen = 'RESIDENTE_SYNC') as desde_residente_sync,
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
       )) as pendientes_sincronizacion_hoy;

-- =====================================================
-- PARTE 9: DETALLES DE REGISTROS DE HOY POR ORIGEN
-- =====================================================

SELECT 
    '🔍 DETALLE: REGISTROS DE HOY POR ORIGEN' as titulo,
    origen,
    COUNT(*) as cantidad,
    STRING_AGG(DISTINCT documento_visitante, ', ' ORDER BY documento_visitante) as documentos_unicos,
    MIN(created_at) as primera_creacion,
    MAX(created_at) as ultima_creacion
FROM vista_origen_visitas
WHERE fecha_visita = CURRENT_DATE
GROUP BY origen
ORDER BY cantidad DESC;

-- =====================================================
-- PARTE 10: VERIFICAR FUNCIONES DE SINCRONIZACIÓN
-- =====================================================

SELECT 
    '⚙️ FUNCIONES DE SINCRONIZACIÓN DISPONIBLES' as titulo,
    routine_name,
    routine_type,
    LEFT(routine_definition, 200) || '...' as definicion_resumida
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND (routine_name LIKE '%sync%' 
       OR routine_name LIKE '%sincronizar%'
       OR routine_name LIKE '%visita%')
ORDER BY routine_name;

-- =====================================================
-- PARTE 11: ANÁLISIS TEMPORAL - CUÁNDO SE CREAN LAS VISITAS
-- =====================================================

-- Analizar el tiempo entre creación en entradasalida y creación en visitas
WITH entradasalida_visitas AS (
    SELECT 
        es.id as id_entradasalida,
        es.rut,
        es.fecha,
        es.i_o,
        es.created_at as es_created_at,
        v.id as id_visita,
        v.created_at as v_created_at,
        v.observaciones,
        EXTRACT(EPOCH FROM (v.created_at - es.created_at)) as diferencia_segundos,
        CASE 
            WHEN v.observaciones LIKE '%Ingreso sincronizado desde entradasalida%' 
                 OR v.observaciones LIKE '%Entrada actualizada desde entradasalida%'
                 OR (v.observaciones LIKE '%entradasalida%' AND v.observaciones LIKE '%ID:%') THEN 'TRIGGER_SQL'
            WHEN v.observaciones = 'Sincronizado desde entradasalida' THEN 'SERVICIO_SYNC'
            ELSE 'OTRO'
        END as origen
    FROM entradasalida es
    LEFT JOIN visitas v ON v.documento_visitante = es.rut 
        AND DATE(es.fecha) = v.fecha_visita
    WHERE es.created_at >= CURRENT_DATE
      AND es.rut IS NOT NULL 
      AND es.rut != ''
)
SELECT 
    '⏱️ ANÁLISIS TEMPORAL DE SINCRONIZACIÓN (HOY)' as titulo,
    origen,
    COUNT(*) as total_registros,
    COUNT(CASE WHEN diferencia_segundos IS NULL THEN 1 END) as sin_sincronizar,
    ROUND(AVG(diferencia_segundos) FILTER (WHERE diferencia_segundos IS NOT NULL), 2) as promedio_segundos,
    ROUND(MIN(diferencia_segundos) FILTER (WHERE diferencia_segundos IS NOT NULL), 2) as minimo_segundos,
    ROUND(MAX(diferencia_segundos) FILTER (WHERE diferencia_segundos IS NOT NULL), 2) as maximo_segundos,
    COUNT(CASE WHEN diferencia_segundos IS NOT NULL AND diferencia_segundos <= 5 THEN 1 END) as sincronizacion_inmediata,
    COUNT(CASE WHEN diferencia_segundos IS NOT NULL AND diferencia_segundos > 5 AND diferencia_segundos <= 30 THEN 1 END) as sincronizacion_rapida,
    COUNT(CASE WHEN diferencia_segundos IS NOT NULL AND diferencia_segundos > 30 THEN 1 END) as sincronizacion_lenta
FROM entradasalida_visitas
GROUP BY origen
ORDER BY total_registros DESC;

-- =====================================================
-- PARTE 12: DETECTAR PROBLEMAS DE SINCRONIZACIÓN EN TIEMPO REAL
-- =====================================================

-- Identificar registros que deberían estar sincronizados pero no lo están
SELECT 
    '🚨 PROBLEMA: REGISTROS DE HOY SIN SINCRONIZAR EN VISITAS' as titulo,
    es.id as id_entradasalida,
    es.rut,
    es.fecha,
    es.i_o,
    es.created_at,
    EXTRACT(EPOCH FROM (NOW() - es.created_at)) / 60 as minutos_desde_creacion,
    CASE 
        WHEN EXTRACT(EPOCH FROM (NOW() - es.created_at)) / 60 < 1 THEN '⚠️ MUY RECIENTE (< 1 min)'
        WHEN EXTRACT(EPOCH FROM (NOW() - es.created_at)) / 60 < 5 THEN '⚠️ RECIENTE (< 5 min)'
        WHEN EXTRACT(EPOCH FROM (NOW() - es.created_at)) / 60 < 30 THEN '❌ PENDIENTE (< 30 min)'
        ELSE '🔴 CRÍTICO (> 30 min)'
    END as severidad,
    CASE 
        WHEN NOT EXISTS (
            SELECT 1 FROM visitas v 
            WHERE v.documento_visitante = es.rut 
              AND v.fecha_visita = DATE(es.fecha)
        ) THEN '❌ NO EXISTE EN VISITAS'
        WHEN NOT EXISTS (
            SELECT 1 FROM visitas v 
            WHERE v.documento_visitante = es.rut 
              AND v.fecha_visita = DATE(es.fecha)
              AND (v.observaciones LIKE '%entradasalida%' OR v.observaciones LIKE '%Sincronizado%')
        ) THEN '⚠️ EXISTE PERO NO SINCRONIZADO'
        ELSE '✅ OK'
    END as estado
FROM entradasalida es
WHERE DATE(es.fecha) = CURRENT_DATE
  AND es.rut IS NOT NULL 
  AND es.rut != ''
  AND LENGTH(TRIM(es.rut)) > 0
  AND NOT EXISTS (
      SELECT 1 FROM visitas v 
      WHERE v.documento_visitante = es.rut 
        AND v.fecha_visita = DATE(es.fecha)
        AND (v.observaciones LIKE '%entradasalida%' OR v.observaciones LIKE '%Sincronizado%')
  )
ORDER BY es.created_at DESC
LIMIT 50;

-- =====================================================
-- PARTE 13: RESUMEN DE FUENTES DE DATOS
-- =====================================================

SELECT 
    '📋 RESUMEN: FUENTES DE DATOS EN VISITAS' as titulo,
    'TRIGGER_SQL' as fuente,
    'Sincronización automática en tiempo real cuando se inserta/actualiza entradasalida' as descripcion,
    COUNT(*) FILTER (WHERE origen = 'TRIGGER_SQL') as total_registros,
    COUNT(*) FILTER (WHERE origen = 'TRIGGER_SQL' AND fecha_visita = CURRENT_DATE) as registros_hoy
FROM vista_origen_visitas
UNION ALL
SELECT 
    '📋 RESUMEN: FUENTES DE DATOS EN VISITAS',
    'SERVICIO_SYNC',
    'Sincronización manual cada 30 segundos desde el frontend (useSincronizacionVisitas)',
    COUNT(*) FILTER (WHERE origen = 'SERVICIO_SYNC'),
    COUNT(*) FILTER (WHERE origen = 'SERVICIO_SYNC' AND fecha_visita = CURRENT_DATE)
FROM vista_origen_visitas
UNION ALL
SELECT 
    '📋 RESUMEN: FUENTES DE DATOS EN VISITAS',
    'API_MANUAL',
    'Inserción directa desde el frontend (POST /api/visitas)',
    COUNT(*) FILTER (WHERE origen = 'API_MANUAL'),
    COUNT(*) FILTER (WHERE origen = 'API_MANUAL' AND fecha_visita = CURRENT_DATE)
FROM vista_origen_visitas
UNION ALL
SELECT 
    '📋 RESUMEN: FUENTES DE DATOS EN VISITAS',
    'RESIDENTE_SYNC',
    'Sincronización de residentes',
    COUNT(*) FILTER (WHERE origen = 'RESIDENTE_SYNC'),
    COUNT(*) FILTER (WHERE origen = 'RESIDENTE_SYNC' AND fecha_visita = CURRENT_DATE)
FROM vista_origen_visitas
UNION ALL
SELECT 
    '📋 RESUMEN: FUENTES DE DATOS EN VISITAS',
    'ORIGEN_DESCONOCIDO',
    'Origen no identificado - requiere investigación',
    COUNT(*) FILTER (WHERE origen = 'ORIGEN_DESCONOCIDO'),
    COUNT(*) FILTER (WHERE origen = 'ORIGEN_DESCONOCIDO' AND fecha_visita = CURRENT_DATE)
FROM vista_origen_visitas
ORDER BY total_registros DESC;

-- =====================================================
-- PARTE 14: RECOMENDACIONES BASADAS EN EL DIAGNÓSTICO
-- =====================================================

WITH estadisticas AS (
    SELECT 
        (SELECT COUNT(*) FROM entradasalida WHERE DATE(fecha) = CURRENT_DATE AND rut IS NOT NULL AND rut != '') as total_entradasalida,
        (SELECT COUNT(*) FROM visitas WHERE fecha_visita = CURRENT_DATE) as total_visitas,
        (SELECT COUNT(*) FROM visitas WHERE fecha_visita = CURRENT_DATE 
         AND (observaciones LIKE '%Ingreso sincronizado desde entradasalida%' 
              OR observaciones LIKE '%Entrada actualizada desde entradasalida%'
              OR (observaciones LIKE '%entradasalida%' AND observaciones LIKE '%ID:%'))) as desde_trigger,
        (SELECT COUNT(*) FROM visitas WHERE fecha_visita = CURRENT_DATE 
         AND observaciones = 'Sincronizado desde entradasalida') as desde_servicio,
        (SELECT COUNT(*) FROM entradasalida es
         WHERE DATE(es.fecha) = CURRENT_DATE 
           AND es.rut IS NOT NULL 
           AND es.rut != ''
           AND NOT EXISTS (
               SELECT 1 FROM visitas v 
               WHERE v.documento_visitante = es.rut 
                 AND v.fecha_visita = CURRENT_DATE
           )) as pendientes
)
SELECT 
    '💡 RECOMENDACIONES' as titulo,
    CASE 
        WHEN estadisticas.desde_trigger = 0 AND estadisticas.total_entradasalida > 0 THEN 
            '❌ CRÍTICO: Los triggers NO están funcionando. Verificar que los triggers estén habilitados y las funciones existan.'
        WHEN estadisticas.desde_trigger < estadisticas.total_entradasalida * 0.8 THEN 
            '⚠️ ADVERTENCIA: Los triggers no están sincronizando todos los registros. Revisar logs y configuración.'
        WHEN estadisticas.desde_servicio > estadisticas.desde_trigger THEN 
            'ℹ️ INFO: La mayoría de las visitas vienen del servicio de sync (cada 30s) en lugar de triggers. Esto indica que los triggers pueden no estar funcionando en tiempo real.'
        WHEN estadisticas.pendientes > 0 THEN 
            '⚠️ ADVERTENCIA: Hay ' || estadisticas.pendientes || ' registros en entradasalida sin sincronizar. Ejecutar sincronización manual.'
        ELSE 
            '✅ OK: La sincronización parece estar funcionando correctamente.'
    END as recomendacion_principal,
    CASE 
        WHEN estadisticas.desde_trigger = 0 THEN 
            '1. Verificar triggers: SELECT * FROM pg_trigger WHERE tgrelid = ''entradasalida''::regclass;' || E'\n' ||
            '2. Verificar funciones: SELECT proname FROM pg_proc WHERE proname LIKE ''%sync_entradasalida%'';' || E'\n' ||
            '3. Habilitar triggers si están deshabilitados: ALTER TABLE entradasalida ENABLE TRIGGER ALL;'
        WHEN estadisticas.pendientes > 0 THEN 
            '1. Ejecutar sincronización manual desde el frontend o API' || E'\n' ||
            '2. Verificar que el servicio de sync esté activo (cada 30 segundos)' || E'\n' ||
            '3. Revisar logs del servidor para errores de sincronización'
        ELSE 
            'No se requieren acciones inmediatas.'
    END as acciones_sugeridas
FROM estadisticas;

-- =====================================================
-- FIN DEL DIAGNÓSTICO
-- =====================================================

-- Para consultar la vista en cualquier momento:
-- SELECT * FROM vista_origen_visitas WHERE fecha_visita = CURRENT_DATE ORDER BY created_at DESC;

-- Para ver solo los registros de hoy con su origen:
-- SELECT 
--     id, documento_visitante, nombre_visitante, fecha_visita, hora_entrada, estado,
--     origen, created_at, observaciones
-- FROM vista_origen_visitas 
-- WHERE fecha_visita = CURRENT_DATE 
-- ORDER BY created_at DESC;

