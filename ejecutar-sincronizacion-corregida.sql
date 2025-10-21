-- =====================================================
-- Script CORREGIDO para sincronizar residentes desde entradasalida
-- Sistema de Control de Acceso V2 - CORREGIDO
-- =====================================================

-- Este script sincroniza los RUTs de la tabla entradasalida hacia la tabla residentes
-- CORREGIDO: Usa tipo_documento = 'RUN' en lugar de 'RUT' para cumplir con las restricciones

-- PASO 1: Insertar RUTs únicos de entradasalida que no existen en residentes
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
    'RUN' as tipo_documento,  -- CORREGIDO: Usar 'RUN' en lugar de 'RUT'
    'activo' as estado,
    'propietario' as tipo_residente,
    NOW() as created_at,
    NOW() as updated_at
FROM entradasalida es
WHERE es.rut IS NOT NULL 
  AND es.rut != ''
  AND NOT EXISTS (
    SELECT 1 FROM residentes r 
    WHERE r.documento = es.rut
  );

-- PASO 2: Verificar cuántos residentes se crearon
SELECT 
    COUNT(*) as residentes_creados,
    'Residentes sincronizados desde entradasalida' as descripcion
FROM residentes r
WHERE r.created_at >= NOW() - INTERVAL '1 minute'
  AND r.nombre = 'Residente'
  AND r.apellido_paterno = 'Sin';

-- PASO 3: Mostrar estadísticas de la sincronización
SELECT 
    'Estadísticas de sincronización' as titulo,
    (SELECT COUNT(DISTINCT rut) FROM entradasalida WHERE rut IS NOT NULL AND rut != '') as ruts_entradasalida,
    (SELECT COUNT(*) FROM residentes WHERE documento IN (SELECT DISTINCT rut FROM entradasalida WHERE rut IS NOT NULL AND rut != '')) as residentes_sincronizados,
    (SELECT COUNT(*) FROM residentes WHERE nombre = 'Residente' AND apellido_paterno = 'Sin') as residentes_pendientes_edicion;

-- PASO 4: Mostrar los residentes creados
SELECT 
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

-- PASO 5: Verificar que no hay errores de restricciones
SELECT 
    'Verificación de restricciones' as titulo,
    CASE 
        WHEN COUNT(*) = 0 THEN '✅ No hay violaciones de restricciones'
        ELSE '❌ Hay ' || COUNT(*) || ' violaciones de restricciones'
    END as resultado
FROM residentes 
WHERE tipo_documento NOT IN ('RUN', 'PASAPORTE', 'DNI')
   OR estado NOT IN ('activo', 'inactivo', 'suspendido')
   OR tipo_residente NOT IN ('propietario', 'arrendatario', 'invitado');

-- Comentarios finales
-- ✅ CORRECCIÓN APLICADA: Se cambió tipo_documento de 'RUT' a 'RUN' para cumplir con las restricciones CHECK
-- ✅ Los residentes creados tendrán tipo_documento = 'RUN' que es válido según las restricciones
-- ✅ Los residentes pueden ser editados posteriormente en el frontend para completar su información
