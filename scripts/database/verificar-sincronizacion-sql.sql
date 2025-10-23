-- =====================================================
-- Script SQL para verificar sincronización completa
-- Sistema de Control de Acceso V2
-- =====================================================

-- 1. RESUMEN GENERAL DE TODAS LAS TABLAS
SELECT 
    'RESUMEN GENERAL' as titulo,
    (SELECT COUNT(*) FROM entradasalida) as total_entradasalida,
    (SELECT COUNT(*) FROM residentes) as total_residentes,
    (SELECT COUNT(*) FROM visitas) as total_visitas,
    (SELECT COUNT(*) FROM entregas_servicios) as total_entregas;

-- 2. ANÁLISIS DE ENTRADASALIDA
SELECT 
    'ANÁLISIS ENTRADASALIDA' as titulo,
    COUNT(*) as total_registros,
    COUNT(CASE WHEN rut IS NOT NULL AND rut != '' THEN 1 END) as registros_con_rut,
    COUNT(DISTINCT rut) as ruts_unicos,
    COUNT(CASE WHEN rut IS NULL OR rut = '' THEN 1 END) as ruts_nulos_vacios
FROM entradasalida;

-- 3. ANÁLISIS DE RESIDENTES
SELECT 
    'ANÁLISIS RESIDENTES' as titulo,
    COUNT(*) as total_residentes,
    COUNT(CASE WHEN documento IS NOT NULL AND documento != '' THEN 1 END) as residentes_con_documento,
    COUNT(DISTINCT documento) as documentos_unicos,
    COUNT(CASE WHEN documento IS NULL OR documento = '' THEN 1 END) as documentos_nulos_vacios
FROM residentes;

-- 4. ANÁLISIS DE VISITAS
SELECT 
    'ANÁLISIS VISITAS' as titulo,
    COUNT(*) as total_visitas,
    COUNT(CASE WHEN documento IS NOT NULL AND documento != '' THEN 1 END) as visitas_con_documento,
    COUNT(DISTINCT documento) as documentos_unicos,
    COUNT(CASE WHEN documento IS NULL OR documento = '' THEN 1 END) as documentos_nulos_vacios
FROM visitas;

-- 5. ANÁLISIS DE ENTREGAS_SERVICIOS
SELECT 
    'ANÁLISIS ENTREGAS_SERVICIOS' as titulo,
    COUNT(*) as total_entregas,
    COUNT(CASE WHEN documento IS NOT NULL AND documento != '' THEN 1 END) as entregas_con_documento,
    COUNT(DISTINCT documento) as documentos_unicos,
    COUNT(CASE WHEN documento IS NULL OR documento = '' THEN 1 END) as documentos_nulos_vacios
FROM entregas_servicios;

-- 6. RUTs ÚNICOS EN ENTRADASALIDA
SELECT 
    'RUTs ÚNICOS EN ENTRADASALIDA' as titulo,
    rut,
    COUNT(*) as frecuencia,
    MIN(fecha) as primera_entrada,
    MAX(fecha) as ultima_entrada
FROM entradasalida 
WHERE rut IS NOT NULL AND rut != ''
GROUP BY rut
ORDER BY frecuencia DESC;

-- 7. SINCRONIZACIÓN CON RESIDENTES
SELECT 
    'SINCRONIZACIÓN CON RESIDENTES' as titulo,
    COUNT(DISTINCT e.rut) as ruts_entradasalida,
    COUNT(DISTINCT r.documento) as documentos_residentes,
    COUNT(DISTINCT CASE WHEN r.documento IS NOT NULL THEN e.rut END) as ruts_sincronizados_residentes,
    COUNT(DISTINCT CASE WHEN r.documento IS NULL THEN e.rut END) as ruts_pendientes_residentes
FROM entradasalida e
LEFT JOIN residentes r ON e.rut = r.documento
WHERE e.rut IS NOT NULL AND e.rut != '';

-- 8. SINCRONIZACIÓN CON VISITAS
SELECT 
    'SINCRONIZACIÓN CON VISITAS' as titulo,
    COUNT(DISTINCT e.rut) as ruts_entradasalida,
    COUNT(DISTINCT v.documento) as documentos_visitas,
    COUNT(DISTINCT CASE WHEN v.documento IS NOT NULL THEN e.rut END) as ruts_sincronizados_visitas,
    COUNT(DISTINCT CASE WHEN v.documento IS NULL THEN e.rut END) as ruts_pendientes_visitas
FROM entradasalida e
LEFT JOIN visitas v ON e.rut = v.documento
WHERE e.rut IS NOT NULL AND e.rut != '';

-- 9. SINCRONIZACIÓN CON ENTREGAS_SERVICIOS
SELECT 
    'SINCRONIZACIÓN CON ENTREGAS_SERVICIOS' as titulo,
    COUNT(DISTINCT e.rut) as ruts_entradasalida,
    COUNT(DISTINCT es.documento) as documentos_entregas,
    COUNT(DISTINCT CASE WHEN es.documento IS NOT NULL THEN e.rut END) as ruts_sincronizados_entregas,
    COUNT(DISTINCT CASE WHEN es.documento IS NULL THEN e.rut END) as ruts_pendientes_entregas
FROM entradasalida e
LEFT JOIN entregas_servicios es ON e.rut = es.documento
WHERE e.rut IS NOT NULL AND e.rut != '';

-- 10. RUTs PENDIENTES DE SINCRONIZACIÓN
SELECT 
    'RUTs PENDIENTES DE SINCRONIZACIÓN' as titulo,
    e.rut,
    COUNT(*) as frecuencia_entradasalida,
    CASE WHEN r.documento IS NOT NULL THEN 'SÍ' ELSE 'NO' END as en_residentes,
    CASE WHEN v.documento IS NOT NULL THEN 'SÍ' ELSE 'NO' END as en_visitas,
    CASE WHEN es.documento IS NOT NULL THEN 'SÍ' ELSE 'NO' END as en_entregas
FROM entradasalida e
LEFT JOIN residentes r ON e.rut = r.documento
LEFT JOIN visitas v ON e.rut = v.documento
LEFT JOIN entregas_servicios es ON e.rut = es.documento
WHERE e.rut IS NOT NULL AND e.rut != ''
GROUP BY e.rut, r.documento, v.documento, es.documento
ORDER BY frecuencia_entradasalida DESC;

-- 11. ESTADÍSTICAS DE FECHAS
SELECT 
    'ESTADÍSTICAS DE FECHAS' as titulo,
    'entradasalida' as tabla,
    MIN(fecha) as fecha_mas_antigua,
    MAX(fecha) as fecha_mas_reciente,
    COUNT(*) as total_registros
FROM entradasalida
UNION ALL
SELECT 
    'ESTADÍSTICAS DE FECHAS' as titulo,
    'visitas' as tabla,
    MIN(fecha_entrada) as fecha_mas_antigua,
    MAX(fecha_entrada) as fecha_mas_reciente,
    COUNT(*) as total_registros
FROM visitas
UNION ALL
SELECT 
    'ESTADÍSTICAS DE FECHAS' as titulo,
    'entregas_servicios' as tabla,
    MIN(fecha_entrada) as fecha_mas_antigua,
    MAX(fecha_entrada) as fecha_mas_reciente,
    COUNT(*) as total_registros
FROM entregas_servicios;

-- 12. RESUMEN DE SINCRONIZACIÓN
SELECT 
    'RESUMEN DE SINCRONIZACIÓN' as titulo,
    (SELECT COUNT(DISTINCT rut) FROM entradasalida WHERE rut IS NOT NULL AND rut != '') as ruts_unicos_entradasalida,
    (SELECT COUNT(DISTINCT documento) FROM residentes WHERE documento IS NOT NULL AND documento != '') as documentos_unicos_residentes,
    (SELECT COUNT(DISTINCT documento) FROM visitas WHERE documento IS NOT NULL AND documento != '') as documentos_unicos_visitas,
    (SELECT COUNT(DISTINCT documento) FROM entregas_servicios WHERE documento IS NOT NULL AND documento != '') as documentos_unicos_entregas,
    ROUND(
        (SELECT COUNT(DISTINCT CASE WHEN r.documento IS NOT NULL THEN e.rut END) 
         FROM entradasalida e 
         LEFT JOIN residentes r ON e.rut = r.documento 
         WHERE e.rut IS NOT NULL AND e.rut != '')::NUMERIC / 
        NULLIF((SELECT COUNT(DISTINCT rut) FROM entradasalida WHERE rut IS NOT NULL AND rut != ''), 0) * 100, 
        2
    ) as porcentaje_sincronizacion_residentes,
    ROUND(
        (SELECT COUNT(DISTINCT CASE WHEN v.documento IS NOT NULL THEN e.rut END) 
         FROM entradasalida e 
         LEFT JOIN visitas v ON e.rut = v.documento 
         WHERE e.rut IS NOT NULL AND e.rut != '')::NUMERIC / 
        NULLIF((SELECT COUNT(DISTINCT rut) FROM entradasalida WHERE rut IS NOT NULL AND rut != ''), 0) * 100, 
        2
    ) as porcentaje_sincronizacion_visitas,
    ROUND(
        (SELECT COUNT(DISTINCT CASE WHEN es.documento IS NOT NULL THEN e.rut END) 
         FROM entradasalida e 
         LEFT JOIN entregas_servicios es ON e.rut = es.documento 
         WHERE e.rut IS NOT NULL AND e.rut != '')::NUMERIC / 
        NULLIF((SELECT COUNT(DISTINCT rut) FROM entradasalida WHERE rut IS NOT NULL AND rut != ''), 0) * 100, 
        2
    ) as porcentaje_sincronizacion_entregas;
