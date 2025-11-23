-- =====================================================
-- SCRIPT DE VERIFICACIÓN DE SOLUCIÓN
-- Sistema de Control de Acceso V2
-- =====================================================
--
-- Este script verifica que la solución se haya aplicado correctamente
-- y que no haya problemas con los datos
--
-- Fecha: 2025-11-19
-- =====================================================

-- VERIFICACIÓN 1: Triggers activos
SELECT 
    tgname as "Nombre del Trigger",
    CASE 
        WHEN tgenabled = 'O' THEN 'Habilitado'
        WHEN tgenabled = 'D' THEN 'Deshabilitado'
        ELSE 'Estado desconocido'
    END as "Estado",
    tgtype as "Tipo"
FROM pg_trigger 
WHERE tgname LIKE '%sync_entradasalida%'
ORDER BY tgname;

-- VERIFICACIÓN 2: Funciones activas
SELECT 
    proname as "Nombre de la Función",
    'Existe' as "Estado"
FROM pg_proc 
WHERE proname LIKE '%sync_entradasalida%'
ORDER BY proname;

-- VERIFICACIÓN 3: Registros duplicados
WITH duplicados AS (
    SELECT 
        documento_visitante,
        fecha_visita,
        COUNT(*) as cantidad,
        STRING_AGG(id::TEXT, ', ' ORDER BY id) as "IDs"
    FROM visitas
    GROUP BY documento_visitante, fecha_visita
    HAVING COUNT(*) > 1
)
SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN 'No hay duplicados'
        ELSE 'Hay ' || COUNT(*)::TEXT || ' grupos de duplicados'
    END as "Estado",
    COUNT(*) as "Cantidad de grupos duplicados"
FROM duplicados;

-- Si hay duplicados, mostrarlos
SELECT 
    documento_visitante as "RUT",
    fecha_visita as "Fecha",
    COUNT(*) as "Cantidad de registros",
    STRING_AGG(id::TEXT, ', ' ORDER BY id) as "IDs duplicados"
FROM visitas
GROUP BY documento_visitante, fecha_visita
HAVING COUNT(*) > 1
ORDER BY fecha_visita DESC, documento_visitante
LIMIT 10;

-- VERIFICACIÓN 4: Formato de horas
WITH formato_horas AS (
    SELECT 
        id,
        documento_visitante,
        fecha_visita,
        hora_entrada,
        hora_salida,
        CASE 
            WHEN hora_entrada IS NULL THEN NULL
            WHEN hora_entrada::TEXT ~ '^\d{2}:\d{2}:\d{2}' THEN 'OK'
            ELSE 'ERROR'
        END as entrada_ok,
        CASE 
            WHEN hora_salida IS NULL THEN NULL
            WHEN hora_salida::TEXT ~ '^\d{2}:\d{2}:\d{2}' THEN 'OK'
            ELSE 'ERROR'
        END as salida_ok
    FROM visitas
    WHERE hora_entrada IS NOT NULL OR hora_salida IS NOT NULL
)
SELECT 
    COUNT(*) as "Total registros con hora",
    SUM(CASE WHEN entrada_ok = 'OK' THEN 1 ELSE 0 END) as "Entradas OK",
    SUM(CASE WHEN entrada_ok = 'ERROR' THEN 1 ELSE 0 END) as "Entradas ERROR",
    SUM(CASE WHEN salida_ok = 'OK' THEN 1 ELSE 0 END) as "Salidas OK",
    SUM(CASE WHEN salida_ok = 'ERROR' THEN 1 ELSE 0 END) as "Salidas ERROR"
FROM formato_horas;

-- Mostrar algunos ejemplos de horas
SELECT 
    id,
    documento_visitante as "RUT",
    fecha_visita as "Fecha",
    hora_entrada as "Entrada",
    hora_salida as "Salida",
    estado as "Estado"
FROM visitas
WHERE hora_entrada IS NOT NULL OR hora_salida IS NOT NULL
ORDER BY created_at DESC
LIMIT 10;

-- VERIFICACIÓN 5: Estados de visitas
SELECT 
    estado as "Estado",
    COUNT(*) as "Cantidad",
    ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 2) as "Porcentaje %"
FROM visitas
GROUP BY estado
ORDER BY COUNT(*) DESC;

-- VERIFICACIÓN 6: Visitas con datos completos
SELECT 
    COUNT(*) as "Total visitas",
    SUM(CASE WHEN hora_entrada IS NOT NULL AND hora_salida IS NOT NULL THEN 1 ELSE 0 END) as "Con entrada y salida",
    SUM(CASE WHEN hora_entrada IS NOT NULL AND hora_salida IS NULL THEN 1 ELSE 0 END) as "Solo entrada (activas)",
    SUM(CASE WHEN hora_entrada IS NULL AND hora_salida IS NOT NULL THEN 1 ELSE 0 END) as "Solo salida (anómalas)",
    SUM(CASE WHEN hora_entrada IS NULL AND hora_salida IS NULL THEN 1 ELSE 0 END) as "Sin horas"
FROM visitas;

-- VERIFICACIÓN 7: Actividad reciente
SELECT 
    COUNT(*) as "Visitas últimas 24h",
    SUM(CASE WHEN estado = 'activa' THEN 1 ELSE 0 END) as "Activas",
    SUM(CASE WHEN estado = 'completada' THEN 1 ELSE 0 END) as "Completadas"
FROM visitas
WHERE created_at >= NOW() - INTERVAL '24 hours';

-- VERIFICACIÓN 8: Tabla entradasalida
SELECT 
    COUNT(*) as "Total registros en entradasalida",
    COUNT(DISTINCT rut) as "RUTs únicos",
    SUM(CASE WHEN i_o IN ('I', 'ENTRADA') THEN 1 ELSE 0 END) as "Entradas",
    SUM(CASE WHEN i_o IN ('O', 'SALIDA') THEN 1 ELSE 0 END) as "Salidas"
FROM entradasalida
WHERE rut IS NOT NULL AND rut != '';

-- VERIFICACIÓN FINAL: Resumen
SELECT 
    (SELECT COUNT(*) FROM pg_trigger WHERE tgname LIKE '%sync_entradasalida%' AND tgenabled = 'O') as triggers_activos,
    (SELECT COUNT(*) FROM pg_proc WHERE proname LIKE '%sync_entradasalida%') as funciones_creadas,
    (SELECT COUNT(*) FROM (
        SELECT documento_visitante, fecha_visita
        FROM visitas
        GROUP BY documento_visitante, fecha_visita
        HAVING COUNT(*) > 1
    ) dup) as duplicados_encontrados,
    (SELECT COUNT(*) FROM (
        SELECT id FROM visitas 
        WHERE (hora_entrada IS NOT NULL AND hora_entrada::TEXT !~ '^\d{2}:\d{2}:\d{2}')
           OR (hora_salida IS NOT NULL AND hora_salida::TEXT !~ '^\d{2}:\d{2}:\d{2}')
    ) horas) as horas_incorrectas;
