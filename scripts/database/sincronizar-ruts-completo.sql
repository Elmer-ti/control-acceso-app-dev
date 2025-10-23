-- =====================================================
-- Script CORREGIDO para sincronizar TODOS los RUTs de entradasalida
-- Sistema de Control de Acceso V2 - VERSIÓN COMPLETA
-- =====================================================

-- Este script maneja todos los casos edge y sincroniza todos los RUTs válidos

-- PASO 1: Limpiar y preparar datos
-- Eliminar espacios en blanco y normalizar RUTs
UPDATE entradasalida 
SET rut = TRIM(rut)
WHERE rut IS NOT NULL;

-- PASO 2: Verificar datos antes de la sincronización
SELECT 
    'ANTES DE LA SINCRONIZACIÓN' as titulo,
    (SELECT COUNT(*) FROM entradasalida) as total_registros,
    (SELECT COUNT(DISTINCT rut) FROM entradasalida WHERE rut IS NOT NULL AND rut != '') as ruts_unicos,
    (SELECT COUNT(*) FROM entradasalida WHERE rut IS NULL OR rut = '') as ruts_nulos_vacios,
    (SELECT COUNT(*) FROM residentes) as residentes_existentes;

-- PASO 3: Sincronizar TODOS los RUTs únicos válidos
INSERT INTO residentes (
    nombre,
    apellido_paterno,
    apellido_materno,
    documento,
    tipo_documento,
    estado,
    tipo_residente,
    created_at,
    updated_at
)
SELECT DISTINCT
    'Residente' as nombre,
    'Sin' as apellido_paterno,
    'Apellido' as apellido_materno,
    es.rut as documento,
    'RUN' as tipo_documento,
    'activo' as estado,
    'propietario' as tipo_residente,
    NOW() as created_at,
    NOW() as updated_at
FROM entradasalida es
WHERE es.rut IS NOT NULL 
  AND es.rut != ''
  AND LENGTH(TRIM(es.rut)) > 0  -- Asegurar que no sea solo espacios
  AND NOT EXISTS (
    SELECT 1 FROM residentes r 
    WHERE r.documento = es.rut
  );

-- PASO 4: Verificar cuántos residentes se crearon
SELECT 
    COUNT(*) as residentes_creados,
    'Residentes sincronizados en esta ejecución' as descripcion
FROM residentes r
WHERE r.created_at >= NOW() - INTERVAL '1 minute'
  AND r.nombre = 'Residente'
  AND r.apellido_paterno = 'Sin';

-- PASO 5: Mostrar los residentes creados
SELECT 
    'RESIDENTES CREADOS EN ESTA EJECUCIÓN' as titulo,
    id,
    documento,
    nombre,
    apellido_paterno,
    apellido_materno,
    tipo_documento,
    estado,
    tipo_residente,
    created_at
FROM residentes 
WHERE nombre = 'Residente' 
  AND apellido_paterno = 'Sin'
  AND created_at >= NOW() - INTERVAL '1 minute'
ORDER BY created_at DESC;

-- PASO 6: Verificar RUTs que no se pudieron sincronizar
SELECT 
    'RUTs QUE NO SE PUDIERON SINCRONIZAR' as titulo,
    rut,
    COUNT(*) as frecuencia,
    MIN(fecha) as primera_entrada,
    MAX(fecha) as ultima_entrada
FROM entradasalida 
WHERE rut IS NOT NULL 
  AND rut != ''
  AND LENGTH(TRIM(rut)) > 0
  AND rut NOT IN (SELECT documento FROM residentes)
GROUP BY rut
ORDER BY frecuencia DESC;

-- PASO 7: Estadísticas finales
SELECT 
    'ESTADÍSTICAS FINALES' as titulo,
    (SELECT COUNT(*) FROM entradasalida) as total_entradasalida,
    (SELECT COUNT(DISTINCT rut) FROM entradasalida WHERE rut IS NOT NULL AND rut != '') as ruts_unicos_entradasalida,
    (SELECT COUNT(*) FROM residentes) as total_residentes,
    (SELECT COUNT(*) FROM residentes WHERE nombre = 'Residente' AND apellido_paterno = 'Sin') as residentes_sincronizados,
    (SELECT COUNT(DISTINCT rut) FROM entradasalida WHERE rut IS NOT NULL AND rut != '' AND rut NOT IN (SELECT documento FROM residentes)) as ruts_pendientes,
    (SELECT COUNT(*) FROM entradasalida WHERE rut IS NULL OR rut = '') as ruts_nulos_vacios;

-- PASO 8: Crear vista para monitoreo
CREATE OR REPLACE VIEW vista_sincronizacion_residentes AS
SELECT 
    'Resumen de Sincronización' as titulo,
    (SELECT COUNT(*) FROM entradasalida) as total_registros_entradasalida,
    (SELECT COUNT(DISTINCT rut) FROM entradasalida WHERE rut IS NOT NULL AND rut != '') as ruts_unicos_entradasalida,
    (SELECT COUNT(*) FROM residentes) as total_residentes,
    (SELECT COUNT(*) FROM residentes WHERE nombre = 'Residente' AND apellido_paterno = 'Sin') as residentes_sincronizados,
    (SELECT COUNT(DISTINCT rut) FROM entradasalida WHERE rut IS NOT NULL AND rut != '' AND rut NOT IN (SELECT documento FROM residentes)) as ruts_pendientes,
    (SELECT COUNT(*) FROM entradasalida WHERE rut IS NULL OR rut = '') as ruts_nulos_vacios,
    ROUND(
        (SELECT COUNT(*) FROM residentes WHERE nombre = 'Residente' AND apellido_paterno = 'Sin')::numeric / 
        NULLIF((SELECT COUNT(DISTINCT rut) FROM entradasalida WHERE rut IS NOT NULL AND rut != ''), 0) * 100, 
        2
    ) as porcentaje_sincronizacion;

-- PASO 9: Mostrar el resumen
SELECT * FROM vista_sincronizacion_residentes;

-- Comentarios finales
-- ✅ Este script maneja todos los casos edge:
-- ✅ - RUTs nulos o vacíos
-- ✅ - RUTs con solo espacios en blanco
-- ✅ - Duplicados en entradasalida
-- ✅ - Residentes ya existentes
-- ✅ - Restricciones de la tabla residentes
-- ✅ - Estadísticas detalladas
