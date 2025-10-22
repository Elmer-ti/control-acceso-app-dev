-- =====================================================
-- Script para verificar la conexión entre entradasalida y visitas
-- Sistema de Control de Acceso V2
-- =====================================================

-- PASO 1: Verificar que las tablas existen
SELECT 
    'Verificación de tablas' as verificacion,
    table_name,
    table_type
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('entradasalida', 'visitas')
ORDER BY table_name;

-- PASO 2: Verificar estructura de entradasalida
SELECT 
    'Estructura entradasalida' as verificacion,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'entradasalida' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- PASO 3: Verificar estructura de visitas
SELECT 
    'Estructura visitas' as verificacion,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'visitas' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- PASO 4: Verificar datos en entradasalida
SELECT 
    'Datos en entradasalida' as verificacion,
    COUNT(*) as total_registros,
    COUNT(CASE WHEN rut IS NOT NULL AND rut != '' THEN 1 END) as registros_con_rut,
    COUNT(DISTINCT rut) as ruts_unicos,
    MIN(fecha) as fecha_mas_antigua,
    MAX(fecha) as fecha_mas_reciente
FROM entradasalida;

-- PASO 5: Verificar datos en visitas
SELECT 
    'Datos en visitas' as verificacion,
    COUNT(*) as total_visitas,
    COUNT(CASE WHEN documento_visitante IS NOT NULL AND documento_visitante != '' THEN 1 END) as visitas_con_documento,
    COUNT(CASE WHEN nombre_visitante = 'Visitante' AND observaciones = 'Sincronizado desde entradasalida' THEN 1 END) as visitas_sincronizadas
FROM visitas;

-- PASO 6: Verificar RUTs en entradasalida (muestra de datos)
SELECT 
    'RUTs en entradasalida' as verificacion,
    rut,
    fecha,
    i_o,
    COUNT(*) as cantidad_entradas
FROM entradasalida 
WHERE rut IS NOT NULL 
AND rut != ''
GROUP BY rut, fecha, i_o
ORDER BY fecha DESC
LIMIT 10;

-- PASO 7: Verificar RUTs en visitas (muestra de datos)
SELECT 
    'RUTs en visitas' as verificacion,
    documento_visitante,
    nombre_visitante,
    fecha_visita,
    estado,
    observaciones
FROM visitas 
WHERE documento_visitante IS NOT NULL 
AND documento_visitante != ''
ORDER BY created_at DESC
LIMIT 10;

-- PASO 8: Verificar coincidencias entre tablas
SELECT 
    'Coincidencias entre tablas' as verificacion,
    COUNT(DISTINCT es.rut) as ruts_entradasalida,
    COUNT(DISTINCT v.documento_visitante) as ruts_visitas,
    COUNT(DISTINCT CASE WHEN v.documento_visitante = es.rut THEN es.rut END) as ruts_coincidentes
FROM entradasalida es
FULL OUTER JOIN visitas v ON es.rut = v.documento_visitante
WHERE es.rut IS NOT NULL AND es.rut != '';

-- PASO 9: Verificar RUTs que están en entradasalida pero NO en visitas
SELECT 
    'RUTs pendientes de sincronización' as verificacion,
    es.rut,
    COUNT(*) as cantidad_entradas,
    MIN(es.fecha) as primera_entrada,
    MAX(es.fecha) as ultima_entrada
FROM entradasalida es
LEFT JOIN visitas v ON es.rut = v.documento_visitante
WHERE es.rut IS NOT NULL 
AND es.rut != ''
AND v.documento_visitante IS NULL
GROUP BY es.rut
ORDER BY ultima_entrada DESC
LIMIT 10;

-- PASO 10: Verificar triggers existentes
SELECT 
    'Triggers en entradasalida' as verificacion,
    trigger_name,
    event_manipulation,
    action_timing,
    action_statement
FROM information_schema.triggers 
WHERE event_object_table = 'entradasalida'
AND trigger_schema = 'public';

-- PASO 11: Verificar funciones relacionadas con visitas
SELECT 
    'Funciones de sincronización' as verificacion,
    routine_name,
    routine_type,
    data_type
FROM information_schema.routines 
WHERE routine_schema = 'public'
AND (routine_name ILIKE '%visita%' OR routine_name ILIKE '%sincronizar%');

-- PASO 12: Probar inserción manual de una visita
-- (Solo si hay datos en entradasalida)
INSERT INTO visitas (
    residente_id,
    nombre_visitante,
    documento_visitante,
    tipo_documento,
    telefono_visitante,
    fecha_visita,
    hora_entrada,
    estado,
    observaciones,
    created_at,
    updated_at
)
SELECT 
    1 as residente_id,
    'Visitante' as nombre_visitante,
    es.rut as documento_visitante,
    'RUN' as tipo_documento,
    '' as telefono_visitante,
    es.fecha::date as fecha_visita,
    es.fecha::time as hora_entrada,
    'programada' as estado,
    'Sincronizado manualmente' as observaciones,
    NOW() as created_at,
    NOW() as updated_at
FROM entradasalida es
WHERE es.rut IS NOT NULL 
AND es.rut != ''
AND NOT EXISTS (
    SELECT 1 FROM visitas v 
    WHERE v.documento_visitante = es.rut
)
LIMIT 1;

-- PASO 13: Verificar si la inserción manual funcionó
SELECT 
    'Resultado de inserción manual' as verificacion,
    COUNT(*) as visitas_creadas_manualmente
FROM visitas 
WHERE observaciones = 'Sincronizado manualmente'
AND created_at >= NOW() - INTERVAL '1 minute';

-- PASO 14: Estadísticas finales
SELECT 
    'Estadísticas finales' as verificacion,
    (SELECT COUNT(*) FROM entradasalida WHERE rut IS NOT NULL AND rut != '') as total_ruts_entradasalida,
    (SELECT COUNT(*) FROM visitas WHERE documento_visitante IS NOT NULL AND documento_visitante != '') as total_visitas,
    (SELECT COUNT(*) FROM visitas WHERE nombre_visitante = 'Visitante' AND observaciones LIKE '%Sincronizado%') as visitas_sincronizadas,
    CASE 
        WHEN (SELECT COUNT(*) FROM entradasalida WHERE rut IS NOT NULL AND rut != '') > 0 THEN
            ROUND(
                (SELECT COUNT(*) FROM visitas WHERE documento_visitante IN (
                    SELECT DISTINCT rut FROM entradasalida WHERE rut IS NOT NULL AND rut != ''
                ))::NUMERIC / 
                (SELECT COUNT(DISTINCT rut) FROM entradasalida WHERE rut IS NOT NULL AND rut != '')::NUMERIC * 100, 
                2
            )
        ELSE 0
    END as porcentaje_sincronizacion;
