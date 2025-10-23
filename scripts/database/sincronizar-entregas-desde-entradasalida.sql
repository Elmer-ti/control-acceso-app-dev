-- =====================================================
-- Script para sincronizar entregas_servicios desde tabla entradasalida
-- Sistema de Control de Acceso V2
-- =====================================================

-- Este script sincroniza los RUTs de la tabla entradasalida hacia la tabla entregas_servicios
-- Los registros se crean con información mínima y pueden ser editados posteriormente

-- PASO 1: Insertar RUTs únicos de entradasalida que no existen en entregas_servicios
INSERT INTO entregas_servicios (
    nombre_completo,
    documento,
    tipo_documento,
    telefono,
    email,
    empresa,
    motivo_visita,
    ubicacion_destino,
    fecha_entrada,
    hora_entrada,
    estado,
    observaciones,
    created_at,
    updated_at
)
SELECT DISTINCT
    'Visitante' as nombre_completo,
    es.rut as documento,
    'RUN' as tipo_documento,
    '' as telefono,
    '' as email,
    'Sin especificar' as empresa,
    'Sincronizado desde entradasalida' as motivo_visita,
    'Sin especificar' as ubicacion_destino,
    es.fecha::date as fecha_entrada,
    es.fecha::time as hora_entrada,
    'activa' as estado,
    'Sincronizado desde entradasalida' as observaciones,
    NOW() as created_at,
    NOW() as updated_at
FROM entradasalida es
WHERE es.rut IS NOT NULL 
  AND es.rut != ''
  AND LENGTH(TRIM(es.rut)) > 0
  AND NOT EXISTS (
    SELECT 1 FROM entregas_servicios e 
    WHERE e.documento = es.rut
  );

-- PASO 2: Verificar cuántas entregas se crearon
SELECT 
    COUNT(*) as entregas_creadas,
    'Entregas sincronizadas desde entradasalida' as descripcion
FROM entregas_servicios e
WHERE e.created_at >= NOW() - INTERVAL '1 minute'
  AND e.nombre_completo = 'Visitante'
  AND e.observaciones = 'Sincronizado desde entradasalida';

-- PASO 3: Mostrar estadísticas de la sincronización
SELECT 
    'Estadísticas de sincronización entregas' as titulo,
    (SELECT COUNT(DISTINCT rut) FROM entradasalida WHERE rut IS NOT NULL AND rut != '') as ruts_entradasalida,
    (SELECT COUNT(*) FROM entregas_servicios WHERE documento IN (SELECT DISTINCT rut FROM entradasalida WHERE rut IS NOT NULL AND rut != '')) as entregas_sincronizadas,
    (SELECT COUNT(*) FROM entregas_servicios WHERE nombre_completo = 'Visitante' AND observaciones = 'Sincronizado desde entradasalida') as entregas_pendientes_edicion;

-- PASO 4: Crear vista para facilitar la identificación de entregas pendientes de edición
CREATE OR REPLACE VIEW entregas_pendientes_edicion AS
SELECT 
    e.id,
    e.documento,
    e.nombre_completo,
    e.estado,
    e.fecha_entrada,
    e.hora_entrada,
    e.created_at,
    COUNT(es.id) as total_entradas,
    MAX(es.fecha) as ultima_entrada
FROM entregas_servicios e
LEFT JOIN entradasalida es ON es.rut = e.documento
WHERE e.nombre_completo = 'Visitante' 
  AND e.observaciones = 'Sincronizado desde entradasalida'
GROUP BY e.id, e.documento, e.nombre_completo, e.estado, e.fecha_entrada, e.hora_entrada, e.created_at
ORDER BY e.created_at DESC;

-- PASO 5: Crear función para sincronización automática de entregas
CREATE OR REPLACE FUNCTION sincronizar_entregas_entradasalida()
RETURNS INTEGER AS $$
DECLARE
    entregas_creadas INTEGER := 0;
BEGIN
    -- Insertar nuevas entregas
    INSERT INTO entregas_servicios (
        nombre_completo, documento, tipo_documento, telefono, email,
        empresa, motivo_visita, ubicacion_destino, fecha_entrada, hora_entrada,
        estado, observaciones, created_at, updated_at
    )
    SELECT DISTINCT
        'Visitante', es.rut, 'RUN', '', '',
        'Sin especificar', 'Sincronizado desde entradasalida', 'Sin especificar', 
        es.fecha::date, es.fecha::time, 'activa', 'Sincronizado desde entradasalida',
        NOW(), NOW()
    FROM entradasalida es
    WHERE es.rut IS NOT NULL 
      AND es.rut != ''
      AND LENGTH(TRIM(es.rut)) > 0
      AND NOT EXISTS (
        SELECT 1 FROM entregas_servicios e WHERE e.documento = es.rut
      );
    
    GET DIAGNOSTICS entregas_creadas = ROW_COUNT;
    
    RETURN entregas_creadas;
END;
$$ LANGUAGE plpgsql;

-- PASO 6: Crear trigger para sincronización automática de entregas
CREATE OR REPLACE FUNCTION trigger_sincronizar_entrega()
RETURNS TRIGGER AS $$
BEGIN
    -- Solo procesar si el RUT no es nulo y no existe en entregas_servicios
    IF NEW.rut IS NOT NULL AND NEW.rut != '' AND LENGTH(TRIM(NEW.rut)) > 0 THEN
        INSERT INTO entregas_servicios (
            nombre_completo, documento, tipo_documento, telefono, email,
            empresa, motivo_visita, ubicacion_destino, fecha_entrada, hora_entrada,
            estado, observaciones, created_at, updated_at
        )
        SELECT 
            'Visitante', NEW.rut, 'RUN', '', '',
            'Sin especificar', 'Sincronizado desde entradasalida', 'Sin especificar',
            NEW.fecha::date, NEW.fecha::time, 'activa', 'Sincronizado desde entradasalida',
            NOW(), NOW()
        WHERE NOT EXISTS (
            SELECT 1 FROM entregas_servicios e WHERE e.documento = NEW.rut
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Crear el trigger
DROP TRIGGER IF EXISTS tr_sincronizar_entrega ON entradasalida;
CREATE TRIGGER tr_sincronizar_entrega
    AFTER INSERT ON entradasalida
    FOR EACH ROW
    EXECUTE FUNCTION trigger_sincronizar_entrega();

-- Comentarios finales
COMMENT ON FUNCTION sincronizar_entregas_entradasalida() IS 'Función para sincronizar automáticamente entregas desde entradasalida';
COMMENT ON VIEW entregas_pendientes_edicion IS 'Vista que muestra entregas creadas automáticamente que necesitan ser editadas';
COMMENT ON FUNCTION trigger_sincronizar_entrega() IS 'Trigger que sincroniza automáticamente nuevas entregas de entradasalida';
