-- =====================================================
-- VERIFICACIÓN RÁPIDA: ORIGEN DE DATOS EN VISITAS
-- Sistema de Control de Acceso V2
-- =====================================================
-- 
-- Script simplificado para verificar rápidamente:
-- 1. De dónde vienen los datos de visitas
-- 2. Si hay registros de hoy sin sincronizar
-- 3. Comparación entre entradasalida y visitas
--
-- =====================================================

-- 1. RESUMEN RÁPIDO DE HOY
SELECT 
    '📊 RESUMEN DE HOY' as seccion,
    (SELECT COUNT(*) FROM entradasalida WHERE DATE(fecha) = CURRENT_DATE AND rut IS NOT NULL AND rut != '') as entradasalida_hoy,
    (SELECT COUNT(*) FROM visitas WHERE fecha_visita = CURRENT_DATE) as visitas_hoy,
    (SELECT COUNT(*) 
     FROM entradasalida es
     WHERE DATE(es.fecha) = CURRENT_DATE 
       AND es.rut IS NOT NULL 
       AND es.rut != ''
       AND NOT EXISTS (
           SELECT 1 FROM visitas v 
           WHERE v.documento_visitante = es.rut 
             AND v.fecha_visita = CURRENT_DATE
       )) as sin_sincronizar;

-- 2. ORIGEN DE LOS REGISTROS DE HOY
SELECT 
    '🔍 ORIGEN DE REGISTROS DE HOY' as seccion,
    CASE 
        WHEN observaciones LIKE '%Sincronizado automáticamente desde entradasalida%' 
             OR observaciones LIKE '%entradasalida%' THEN '🔄 Trigger SQL'
        WHEN observaciones LIKE '%Sincronizado desde entradasalida%' 
             OR (nombre_visitante = 'Visitante' AND observaciones IS NOT NULL) THEN '⚙️ Servicio Sync'
        WHEN observaciones LIKE '%Residente - Sincronizado%' THEN '👤 Residente Sync'
        WHEN observaciones IS NULL 
             OR (observaciones NOT LIKE '%entradasalida%' 
                 AND observaciones NOT LIKE '%Sincronizado%') THEN '✍️ API Manual'
        ELSE '❓ Desconocido'
    END as origen,
    COUNT(*) as cantidad,
    STRING_AGG(documento_visitante, ', ' ORDER BY documento_visitante) as documentos
FROM visitas
WHERE fecha_visita = CURRENT_DATE
GROUP BY origen
ORDER BY cantidad DESC;

-- 3. REGISTROS DE ENTRADASALIDA DE HOY SIN SINCRONIZAR
SELECT 
    '⚠️ REGISTROS SIN SINCRONIZAR (HOY)' as seccion,
    es.id,
    es.rut,
    es.fecha,
    es.i_o,
    es.created_at,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM visitas v 
            WHERE v.documento_visitante = es.rut 
              AND v.fecha_visita = CURRENT_DATE
        ) THEN '✅ Sincronizado'
        ELSE '❌ NO Sincronizado'
    END as estado
FROM entradasalida es
WHERE DATE(es.fecha) = CURRENT_DATE
  AND es.rut IS NOT NULL 
  AND es.rut != ''
  AND LENGTH(TRIM(es.rut)) > 0
ORDER BY es.created_at DESC
LIMIT 20;

-- 4. ÚLTIMOS 10 REGISTROS EN VISITAS CON SU ORIGEN
SELECT 
    '📋 ÚLTIMOS REGISTROS EN VISITAS' as seccion,
    id,
    documento_visitante,
    nombre_visitante,
    fecha_visita,
    hora_entrada,
    estado,
    CASE 
        WHEN observaciones LIKE '%Sincronizado automáticamente desde entradasalida%' 
             OR observaciones LIKE '%entradasalida%' THEN '🔄 Trigger SQL'
        WHEN observaciones LIKE '%Sincronizado desde entradasalida%' THEN '⚙️ Servicio Sync'
        WHEN observaciones LIKE '%Residente - Sincronizado%' THEN '👤 Residente Sync'
        WHEN observaciones IS NULL 
             OR (observaciones NOT LIKE '%entradasalida%' 
                 AND observaciones NOT LIKE '%Sincronizado%') THEN '✍️ API Manual'
        ELSE '❓ Desconocido'
    END as origen,
    created_at
FROM visitas
ORDER BY created_at DESC
LIMIT 10;

