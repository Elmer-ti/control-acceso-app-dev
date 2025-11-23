-- =====================================================
-- DIAGNÓSTICO: Verificar duplicados y datos inflados en el heatmap
-- Sistema de Control de Acceso V2
-- =====================================================

-- Este script verifica si hay duplicados o datos inflados que puedan estar
-- causando conteos incorrectos en el heatmap del dashboard

-- =====================================================
-- 1. VERIFICAR ENTRADAS Y SALIDAS EN entradasalida
-- =====================================================

-- 1.1. Contar total de registros en entradasalida (últimos 7 días)
SELECT 
    'Total registros entradasalida (últimos 7 días)' as descripcion,
    COUNT(*) as total
FROM entradasalida
WHERE fecha >= (NOW() - interval '7 days');

-- 1.2. Separar por tipo (ENTRADA vs SALIDA)
SELECT 
    i_o as tipo,
    COUNT(*) as cantidad,
    ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 2) as porcentaje
FROM entradasalida
WHERE fecha >= (NOW() - interval '7 days')
GROUP BY i_o
ORDER BY cantidad DESC;

-- 1.3. Verificar si hay personas con múltiples entradas en el mismo día
SELECT 
    rut,
    fecha::date as fecha,
    COUNT(*) as total_entradas,
    STRING_AGG(DISTINCT i_o, ', ') as tipos,
    STRING_AGG(TO_CHAR(fecha, 'HH24:MI:SS'), ', ' ORDER BY fecha) as horarios
FROM entradasalida
WHERE fecha >= (NOW() - interval '7 days')
  AND (i_o = 'I' OR i_o = 'ENTRADA')
  AND rut IS NOT NULL
  AND rut != ''
GROUP BY rut, fecha::date
HAVING COUNT(*) > 1
ORDER BY total_entradas DESC, fecha DESC
LIMIT 20;

-- 1.4. Verificar si hay personas con múltiples salidas en el mismo día
SELECT 
    rut,
    fecha::date as fecha,
    COUNT(*) as total_salidas,
    STRING_AGG(TO_CHAR(fecha, 'HH24:MI:SS'), ', ' ORDER BY fecha) as horarios
FROM entradasalida
WHERE fecha >= (NOW() - interval '7 days')
  AND (i_o = 'O' OR i_o = 'SALIDA')
  AND rut IS NOT NULL
  AND rut != ''
GROUP BY rut, fecha::date
HAVING COUNT(*) > 1
ORDER BY total_salidas DESC, fecha DESC
LIMIT 20;

-- =====================================================
-- 2. VERIFICAR DUPLICADOS ENTRE entradasalida Y visitas
-- =====================================================

-- 2.1. Personas que aparecen en entradasalida Y en visitas el mismo día
SELECT 
    es.rut,
    es.fecha::date as fecha,
    COUNT(DISTINCT es.id) as registros_entradasalida,
    COUNT(DISTINCT v.id) as registros_visitas,
    COUNT(DISTINCT es.id) + COUNT(DISTINCT v.id) as total_registros,
    STRING_AGG(DISTINCT es.i_o, ', ') as tipos_entradasalida,
    STRING_AGG(DISTINCT v.estado, ', ') as estados_visitas
FROM entradasalida es
INNER JOIN visitas v ON es.rut = v.documento_visitante 
    AND es.fecha::date = v.fecha_visita
WHERE es.fecha >= (NOW() - interval '7 days')
  AND (es.i_o = 'I' OR es.i_o = 'ENTRADA')
  AND es.rut IS NOT NULL
  AND es.rut != ''
GROUP BY es.rut, es.fecha::date
ORDER BY total_registros DESC, fecha DESC
LIMIT 20;

-- 2.2. Total de registros que podrían estar duplicados
WITH duplicados AS (
    SELECT 
        es.rut,
        es.fecha::date as fecha,
        COUNT(DISTINCT es.id) as registros_entradasalida,
        COUNT(DISTINCT v.id) as registros_visitas
    FROM entradasalida es
    INNER JOIN visitas v ON es.rut = v.documento_visitante 
        AND es.fecha::date = v.fecha_visita
    WHERE es.fecha >= (NOW() - interval '7 days')
      AND (es.i_o = 'I' OR es.i_o = 'ENTRADA')
      AND es.rut IS NOT NULL
      AND es.rut != ''
    GROUP BY es.rut, es.fecha::date
)
SELECT 
    'Registros potencialmente duplicados' as descripcion,
    COUNT(*) as personas_duplicadas,
    SUM(registros_entradasalida) as total_entradasalida,
    SUM(registros_visitas) as total_visitas,
    SUM(registros_entradasalida + registros_visitas) as total_registros
FROM duplicados;

-- =====================================================
-- 3. VERIFICAR DUPLICADOS EN visitas
-- =====================================================

-- 3.1. Personas con múltiples visitas en el mismo día
SELECT 
    documento_visitante as rut,
    fecha_visita as fecha,
    COUNT(*) as total_visitas,
    STRING_AGG(DISTINCT estado, ', ') as estados,
    STRING_AGG(DISTINCT hora_entrada::text, ', ' ORDER BY hora_entrada) as horarios_entrada
FROM visitas
WHERE fecha_visita >= (NOW() - interval '7 days')::date
  AND documento_visitante IS NOT NULL
  AND documento_visitante != ''
GROUP BY documento_visitante, fecha_visita
HAVING COUNT(*) > 1
ORDER BY total_visitas DESC, fecha_visita DESC
LIMIT 20;

-- =====================================================
-- 4. VERIFICAR DUPLICADOS EN entregas_servicios
-- =====================================================

-- 4.1. Personas con múltiples entregas en el mismo día
SELECT 
    documento as rut,
    fecha_entrada as fecha,
    COUNT(*) as total_entregas,
    STRING_AGG(DISTINCT estado, ', ') as estados,
    STRING_AGG(DISTINCT hora_entrada::text, ', ' ORDER BY hora_entrada) as horarios_entrada
FROM entregas_servicios
WHERE fecha_entrada >= (NOW() - interval '7 days')::date
  AND documento IS NOT NULL
  AND documento != ''
GROUP BY documento, fecha_entrada
HAVING COUNT(*) > 1
ORDER BY total_entregas DESC, fecha_entrada DESC
LIMIT 20;

-- =====================================================
-- 5. RESUMEN GENERAL DE POSIBLES DUPLICADOS
-- =====================================================

-- 5.1. Resumen por fuente de datos
WITH resumen AS (
    -- Entradasalida: múltiples entradas mismo día
    SELECT 
        'entradasalida - múltiples entradas' as fuente,
        COUNT(*) as casos_duplicados,
        SUM(total) as total_registros
    FROM (
        SELECT 
            rut,
            fecha::date,
            COUNT(*) as total
        FROM entradasalida
        WHERE fecha >= (NOW() - interval '7 days')
          AND (i_o = 'I' OR i_o = 'ENTRADA')
          AND rut IS NOT NULL
          AND rut != ''
        GROUP BY rut, fecha::date
        HAVING COUNT(*) > 1
    ) sub
    
    UNION ALL
    
    -- Visitas: múltiples visitas mismo día
    SELECT 
        'visitas - múltiples visitas' as fuente,
        COUNT(*) as casos_duplicados,
        SUM(total) as total_registros
    FROM (
        SELECT 
            documento_visitante,
            fecha_visita,
            COUNT(*) as total
        FROM visitas
        WHERE fecha_visita >= (NOW() - interval '7 days')::date
          AND documento_visitante IS NOT NULL
          AND documento_visitante != ''
        GROUP BY documento_visitante, fecha_visita
        HAVING COUNT(*) > 1
    ) sub
    
    UNION ALL
    
    -- Entregas: múltiples entregas mismo día
    SELECT 
        'entregas_servicios - múltiples entregas' as fuente,
        COUNT(*) as casos_duplicados,
        SUM(total) as total_registros
    FROM (
        SELECT 
            documento,
            fecha_entrada,
            COUNT(*) as total
        FROM entregas_servicios
        WHERE fecha_entrada >= (NOW() - interval '7 days')::date
          AND documento IS NOT NULL
          AND documento != ''
        GROUP BY documento, fecha_entrada
        HAVING COUNT(*) > 1
    ) sub
    
    UNION ALL
    
    -- Duplicados entre entradasalida y visitas
    SELECT 
        'entradasalida + visitas - mismo día' as fuente,
        COUNT(*) as casos_duplicados,
        SUM(registros_entradasalida + registros_visitas) as total_registros
    FROM (
        SELECT 
            es.rut,
            es.fecha::date,
            COUNT(DISTINCT es.id) as registros_entradasalida,
            COUNT(DISTINCT v.id) as registros_visitas
        FROM entradasalida es
        INNER JOIN visitas v ON es.rut = v.documento_visitante 
            AND es.fecha::date = v.fecha_visita
        WHERE es.fecha >= (NOW() - interval '7 days')
          AND (es.i_o = 'I' OR es.i_o = 'ENTRADA')
          AND es.rut IS NOT NULL
          AND es.rut != ''
        GROUP BY es.rut, es.fecha::date
    ) sub
)
SELECT 
    fuente,
    casos_duplicados,
    total_registros,
    CASE 
        WHEN casos_duplicados > 0 THEN '⚠️ POSIBLE DUPLICADO'
        ELSE '✅ SIN DUPLICADOS'
    END as estado
FROM resumen
ORDER BY total_registros DESC;

-- =====================================================
-- 6. CONTEO REAL VS CONTEO ACTUAL DEL HEATMAP
-- =====================================================

-- 6.1. Contar personas únicas por día (sin duplicados)
WITH personas_unicas AS (
    -- Personas únicas de entradasalida (solo entradas)
    SELECT DISTINCT
        rut as documento,
        fecha::date as fecha,
        'entradasalida' as fuente
    FROM entradasalida
    WHERE fecha >= (NOW() - interval '7 days')
      AND (i_o = 'I' OR i_o = 'ENTRADA')
      AND rut IS NOT NULL
      AND rut != ''
    
    UNION
    
    -- Personas únicas de visitas
    SELECT DISTINCT
        documento_visitante as documento,
        fecha_visita as fecha,
        'visita' as fuente
    FROM visitas
    WHERE fecha_visita >= (NOW() - interval '7 days')::date
      AND documento_visitante IS NOT NULL
      AND documento_visitante != ''
      AND estado IN ('completada', 'activa')
    
    UNION
    
    -- Personas únicas de entregas
    SELECT DISTINCT
        documento as documento,
        fecha_entrada as fecha,
        'entrega_servicio' as fuente
    FROM entregas_servicios
    WHERE fecha_entrada >= (NOW() - interval '7 days')::date
      AND documento IS NOT NULL
      AND documento != ''
      AND estado IN ('completada', 'activa')
)
SELECT 
    fecha,
    COUNT(DISTINCT documento) as personas_unicas,
    COUNT(*) as total_registros,
    COUNT(*) - COUNT(DISTINCT documento) as posibles_duplicados
FROM personas_unicas
GROUP BY fecha
ORDER BY fecha DESC;

-- 6.2. Total de personas únicas vs total de registros
WITH personas_unicas AS (
    SELECT DISTINCT
        rut as documento,
        fecha::date as fecha
    FROM entradasalida
    WHERE fecha >= (NOW() - interval '7 days')
      AND (i_o = 'I' OR i_o = 'ENTRADA')
      AND rut IS NOT NULL
      AND rut != ''
    
    UNION
    
    SELECT DISTINCT
        documento_visitante as documento,
        fecha_visita as fecha
    FROM visitas
    WHERE fecha_visita >= (NOW() - interval '7 days')::date
      AND documento_visitante IS NOT NULL
      AND documento_visitante != ''
      AND estado IN ('completada', 'activa')
    
    UNION
    
    SELECT DISTINCT
        documento as documento,
        fecha_entrada as fecha
    FROM entregas_servicios
    WHERE fecha_entrada >= (NOW() - interval '7 days')::date
      AND documento IS NOT NULL
      AND documento != ''
      AND estado IN ('completada', 'activa')
),
total_registros AS (
    SELECT COUNT(*) as total
    FROM entradasalida
    WHERE fecha >= (NOW() - interval '7 days')
      AND (i_o = 'I' OR i_o = 'ENTRADA')
      AND rut IS NOT NULL
      AND rut != ''
    
    UNION ALL
    
    SELECT COUNT(*) as total
    FROM visitas
    WHERE fecha_visita >= (NOW() - interval '7 days')::date
      AND documento_visitante IS NOT NULL
      AND documento_visitante != ''
      AND estado IN ('completada', 'activa')
    
    UNION ALL
    
    SELECT COUNT(*) as total
    FROM entregas_servicios
    WHERE fecha_entrada >= (NOW() - interval '7 days')::date
      AND documento IS NOT NULL
      AND documento != ''
      AND estado IN ('completada', 'activa')
)
SELECT 
    'Personas únicas (últimos 7 días)' as descripcion,
    COUNT(DISTINCT documento) as personas_unicas
FROM personas_unicas

UNION ALL

SELECT 
    'Total registros (últimos 7 días)' as descripcion,
    SUM(total) as total_registros
FROM total_registros

UNION ALL

SELECT 
    'Diferencia (posibles duplicados)' as descripcion,
    (SELECT SUM(total) FROM total_registros) - (SELECT COUNT(DISTINCT documento) FROM personas_unicas) as diferencia;




