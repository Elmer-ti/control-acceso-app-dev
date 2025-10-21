-- =====================================================
-- Script para sincronizar residentes desde tabla entradasalida
-- Sistema de Control de Acceso V2
-- =====================================================

-- Este script sincroniza los RUTs de la tabla entradasalida hacia la tabla residentes
-- Los residentes se crean con información mínima y pueden ser editados posteriormente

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
    'RUN' as tipo_documento,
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

-- PASO 4: Crear vista para facilitar la identificación de residentes pendientes de edición
CREATE OR REPLACE VIEW residentes_pendientes_edicion AS
SELECT 
    r.id,
    r.documento,
    r.nombre,
    r.apellido_paterno,
    r.apellido_materno,
    r.estado,
    r.tipo_residente,
    r.created_at,
    COUNT(es.id) as total_entradas,
    MAX(es.fecha) as ultima_entrada
FROM residentes r
LEFT JOIN entradasalida es ON es.rut = r.documento
WHERE r.nombre = 'Residente' 
  AND r.apellido_paterno = 'Sin'
GROUP BY r.id, r.documento, r.nombre, r.apellido_paterno, r.apellido_materno, r.estado, r.tipo_residente, r.created_at
ORDER BY r.created_at DESC;

-- PASO 5: Crear función para sincronización automática (opcional)
CREATE OR REPLACE FUNCTION sincronizar_residentes_entradasalida()
RETURNS INTEGER AS $$
DECLARE
    residentes_creados INTEGER := 0;
BEGIN
    -- Insertar nuevos RUTs
    INSERT INTO residentes (
        nombre, apellido_paterno, apellido_materno, documento, tipo_documento, 
        estado, tipo_residente, created_at, updated_at
    )
    SELECT DISTINCT
        'Residente', 'Sin', 'Apellido', es.rut, 'RUN',
        'activo', 'propietario', NOW(), NOW()
    FROM entradasalida es
    WHERE es.rut IS NOT NULL 
      AND es.rut != ''
      AND NOT EXISTS (
        SELECT 1 FROM residentes r WHERE r.documento = es.rut
      );
    
    GET DIAGNOSTICS residentes_creados = ROW_COUNT;
    
    RETURN residentes_creados;
END;
$$ LANGUAGE plpgsql;

-- PASO 6: Crear trigger para sincronización automática (opcional)
-- Este trigger se ejecutará cada vez que se inserte un nuevo registro en entradasalida
CREATE OR REPLACE FUNCTION trigger_sincronizar_residente()
RETURNS TRIGGER AS $$
BEGIN
    -- Solo procesar si el RUT no es nulo y no existe en residentes
    IF NEW.rut IS NOT NULL AND NEW.rut != '' THEN
        INSERT INTO residentes (
            nombre, apellido_paterno, apellido_materno, documento, tipo_documento,
            estado, tipo_residente, created_at, updated_at
        )
        SELECT 
            'Residente', 'Sin', 'Apellido', NEW.rut, 'RUN',
            'activo', 'propietario', NOW(), NOW()
        WHERE NOT EXISTS (
            SELECT 1 FROM residentes r WHERE r.documento = NEW.rut
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Crear el trigger
DROP TRIGGER IF EXISTS tr_sincronizar_residente ON entradasalida;
CREATE TRIGGER tr_sincronizar_residente
    AFTER INSERT ON entradasalida
    FOR EACH ROW
    EXECUTE FUNCTION trigger_sincronizar_residente();

-- Comentarios finales
COMMENT ON FUNCTION sincronizar_residentes_entradasalida() IS 'Función para sincronizar automáticamente residentes desde entradasalida';
COMMENT ON VIEW residentes_pendientes_edicion IS 'Vista que muestra residentes creados automáticamente que necesitan ser editados';
COMMENT ON FUNCTION trigger_sincronizar_residente() IS 'Trigger que sincroniza automáticamente nuevos RUTs de entradasalida a residentes';
