-- =====================================================
-- Script para sincronizar visitas desde tabla entradasalida
-- Sistema de Control de Acceso V2
-- =====================================================

-- Este script sincroniza los RUTs de la tabla entradasalida hacia la tabla visitas
-- Los visitantes se crean con información mínima y pueden ser editados posteriormente

-- PASO 1: Insertar RUTs únicos de entradasalida que no existen en visitas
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
SELECT DISTINCT
    1 as residente_id, -- ID temporal, se puede ajustar después
    'Visitante' as nombre_visitante,
    es.rut as documento_visitante,
    'RUN' as tipo_documento,
    '' as telefono_visitante,
    es.fecha::date as fecha_visita,
    es.fecha::time as hora_entrada,
    'programada' as estado,
    'Sincronizado desde entradasalida' as observaciones,
    NOW() as created_at,
    NOW() as updated_at
FROM entradasalida es
WHERE es.rut IS NOT NULL 
  AND es.rut != ''
  AND LENGTH(TRIM(es.rut)) > 0
  AND NOT EXISTS (
    SELECT 1 FROM visitas v 
    WHERE v.documento_visitante = es.rut
  );

-- PASO 2: Verificar cuántas visitas se crearon
SELECT 
    COUNT(*) as visitas_creadas,
    'Visitas sincronizadas desde entradasalida' as descripcion
FROM visitas v
WHERE v.created_at >= NOW() - INTERVAL '1 minute'
  AND v.nombre_visitante = 'Visitante'
  AND v.observaciones = 'Sincronizado desde entradasalida';

-- PASO 3: Mostrar estadísticas de la sincronización
SELECT 
    'Estadísticas de sincronización visitas' as titulo,
    (SELECT COUNT(DISTINCT rut) FROM entradasalida WHERE rut IS NOT NULL AND rut != '') as ruts_entradasalida,
    (SELECT COUNT(*) FROM visitas WHERE documento_visitante IN (SELECT DISTINCT rut FROM entradasalida WHERE rut IS NOT NULL AND rut != '')) as visitas_sincronizadas,
    (SELECT COUNT(*) FROM visitas WHERE nombre_visitante = 'Visitante' AND observaciones = 'Sincronizado desde entradasalida') as visitas_pendientes_edicion;

-- PASO 4: Crear vista para facilitar la identificación de visitas pendientes de edición
CREATE OR REPLACE VIEW visitas_pendientes_edicion AS
SELECT 
    v.id,
    v.documento_visitante,
    v.nombre_visitante,
    v.estado,
    v.fecha_visita,
    v.hora_entrada,
    v.created_at,
    COUNT(es.id) as total_entradas,
    MAX(es.fecha) as ultima_entrada
FROM visitas v
LEFT JOIN entradasalida es ON es.rut = v.documento_visitante
WHERE v.nombre_visitante = 'Visitante' 
  AND v.observaciones = 'Sincronizado desde entradasalida'
GROUP BY v.id, v.documento_visitante, v.nombre_visitante, v.estado, v.fecha_visita, v.hora_entrada, v.created_at
ORDER BY v.created_at DESC;

-- PASO 5: Crear función para sincronización automática de visitas
CREATE OR REPLACE FUNCTION sincronizar_visitas_entradasalida()
RETURNS INTEGER AS $$
DECLARE
    visitas_creadas INTEGER := 0;
BEGIN
    -- Insertar nuevas visitas
    INSERT INTO visitas (
        residente_id, nombre_visitante, documento_visitante, tipo_documento,
        telefono_visitante, fecha_visita, hora_entrada, estado, observaciones,
        created_at, updated_at
    )
    SELECT DISTINCT
        1, 'Visitante', es.rut, 'RUN',
        '', es.fecha::date, es.fecha::time, 'programada', 'Sincronizado desde entradasalida',
        NOW(), NOW()
    FROM entradasalida es
    WHERE es.rut IS NOT NULL 
      AND es.rut != ''
      AND LENGTH(TRIM(es.rut)) > 0
      AND NOT EXISTS (
        SELECT 1 FROM visitas v WHERE v.documento_visitante = es.rut
      );
    
    GET DIAGNOSTICS visitas_creadas = ROW_COUNT;
    
    RETURN visitas_creadas;
END;
$$ LANGUAGE plpgsql;

-- PASO 6: Crear trigger para sincronización automática de visitas
CREATE OR REPLACE FUNCTION trigger_sincronizar_visita()
RETURNS TRIGGER AS $$
BEGIN
    -- Solo procesar si el RUT no es nulo y no existe en visitas
    IF NEW.rut IS NOT NULL AND NEW.rut != '' AND LENGTH(TRIM(NEW.rut)) > 0 THEN
        INSERT INTO visitas (
            residente_id, nombre_visitante, documento_visitante, tipo_documento,
            telefono_visitante, fecha_visita, hora_entrada, estado, observaciones,
            created_at, updated_at
        )
        SELECT 
            1, 'Visitante', NEW.rut, 'RUN',
            '', NEW.fecha::date, NEW.fecha::time, 'programada', 'Sincronizado desde entradasalida',
            NOW(), NOW()
        WHERE NOT EXISTS (
            SELECT 1 FROM visitas v WHERE v.documento_visitante = NEW.rut
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Crear el trigger
DROP TRIGGER IF EXISTS tr_sincronizar_visita ON entradasalida;
CREATE TRIGGER tr_sincronizar_visita
    AFTER INSERT ON entradasalida
    FOR EACH ROW
    EXECUTE FUNCTION trigger_sincronizar_visita();

-- Comentarios finales
COMMENT ON FUNCTION sincronizar_visitas_entradasalida() IS 'Función para sincronizar automáticamente visitas desde entradasalida';
COMMENT ON VIEW visitas_pendientes_edicion IS 'Vista que muestra visitas creadas automáticamente que necesitan ser editadas';
COMMENT ON FUNCTION trigger_sincronizar_visita() IS 'Trigger que sincroniza automáticamente nuevas visitas de entradasalida';
