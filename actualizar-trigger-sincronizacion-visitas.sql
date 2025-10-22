-- =====================================================
-- Script para actualizar la sincronización de visitas
-- Sistema de Control de Acceso V2
-- =====================================================

-- Este script mejora la sincronización entre entradasalida y visitas
-- para manejar tanto INSERTs como UPDATEs

-- PASO 1: Crear función para sincronización de updates
CREATE OR REPLACE FUNCTION trigger_sincronizar_visita_update()
RETURNS TRIGGER AS $$
BEGIN
    -- Solo procesar si el RUT cambió o si hay cambios relevantes
    IF (OLD.rut IS DISTINCT FROM NEW.rut) OR 
       (OLD.fecha IS DISTINCT FROM NEW.fecha) THEN
        
        -- Si el RUT cambió, actualizar la visita existente
        IF OLD.rut IS DISTINCT FROM NEW.rut AND OLD.rut IS NOT NULL THEN
            UPDATE visitas 
            SET documento_visitante = NEW.rut,
                fecha_visita = NEW.fecha::date,
                hora_entrada = NEW.fecha::time,
                updated_at = NOW()
            WHERE documento_visitante = OLD.rut;
        END IF;
        
        -- Si hay un nuevo RUT, crear visita si no existe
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
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- PASO 2: Crear trigger para updates
DROP TRIGGER IF EXISTS tr_sincronizar_visita_update ON entradasalida;
CREATE TRIGGER tr_sincronizar_visita_update
    AFTER UPDATE ON entradasalida
    FOR EACH ROW
    EXECUTE FUNCTION trigger_sincronizar_visita_update();

-- PASO 3: Mejorar la función de sincronización existente
CREATE OR REPLACE FUNCTION sincronizar_visitas_entradasalida()
RETURNS INTEGER AS $$
DECLARE
    visitas_creadas INTEGER := 0;
    visitas_actualizadas INTEGER := 0;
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
    
    -- Actualizar visitas existentes con datos más recientes
    UPDATE visitas v
    SET fecha_visita = es.fecha::date,
        hora_entrada = es.fecha::time,
        updated_at = NOW()
    FROM entradasalida es
    WHERE v.documento_visitante = es.rut
      AND es.rut IS NOT NULL 
      AND es.rut != ''
      AND LENGTH(TRIM(es.rut)) > 0
      AND (v.fecha_visita != es.fecha::date OR v.hora_entrada != es.fecha::time);
    
    GET DIAGNOSTICS visitas_actualizadas = ROW_COUNT;
    
    -- Retornar estadísticas
    RAISE NOTICE 'Visitas creadas: %, Visitas actualizadas: %', visitas_creadas, visitas_actualizadas;
    
    RETURN visitas_creadas + visitas_actualizadas;
END;
$$ LANGUAGE plpgsql;

-- PASO 4: Crear vista para monitorear sincronización
CREATE OR REPLACE VIEW vista_sincronizacion_visitas AS
SELECT 
    'Estadísticas de Sincronización' as titulo,
    (SELECT COUNT(DISTINCT rut) FROM entradasalida WHERE rut IS NOT NULL AND rut != '') as ruts_entradasalida,
    (SELECT COUNT(*) FROM visitas WHERE documento_visitante IN (
        SELECT DISTINCT rut FROM entradasalida WHERE rut IS NOT NULL AND rut != ''
    )) as visitas_sincronizadas,
    (SELECT COUNT(*) FROM visitas WHERE nombre_visitante = 'Visitante' 
     AND observaciones = 'Sincronizado desde entradasalida') as visitas_pendientes_edicion,
    (SELECT COUNT(DISTINCT rut) FROM entradasalida WHERE rut IS NOT NULL AND rut != ''
     AND rut NOT IN (SELECT documento_visitante FROM visitas)) as ruts_pendientes_sincronizacion;

-- PASO 5: Crear función para verificar sincronización
CREATE OR REPLACE FUNCTION verificar_sincronizacion_visitas()
RETURNS TABLE (
    ruts_entradasalida BIGINT,
    visitas_sincronizadas BIGINT,
    visitas_pendientes_edicion BIGINT,
    ruts_pendientes_sincronizacion BIGINT,
    porcentaje_sincronizacion NUMERIC
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        (SELECT COUNT(DISTINCT rut) FROM entradasalida WHERE rut IS NOT NULL AND rut != '') as ruts_entradasalida,
        (SELECT COUNT(*) FROM visitas WHERE documento_visitante IN (
            SELECT DISTINCT rut FROM entradasalida WHERE rut IS NOT NULL AND rut != ''
        )) as visitas_sincronizadas,
        (SELECT COUNT(*) FROM visitas WHERE nombre_visitante = 'Visitante' 
         AND observaciones = 'Sincronizado desde entradasalida') as visitas_pendientes_edicion,
        (SELECT COUNT(DISTINCT rut) FROM entradasalida WHERE rut IS NOT NULL AND rut != ''
         AND rut NOT IN (SELECT documento_visitante FROM visitas)) as ruts_pendientes_sincronizacion,
        CASE 
            WHEN (SELECT COUNT(DISTINCT rut) FROM entradasalida WHERE rut IS NOT NULL AND rut != '') > 0 THEN
                ROUND(
                    (SELECT COUNT(*) FROM visitas WHERE documento_visitante IN (
                        SELECT DISTINCT rut FROM entradasalida WHERE rut IS NOT NULL AND rut != ''
                    ))::NUMERIC / 
                    (SELECT COUNT(DISTINCT rut) FROM entradasalida WHERE rut IS NOT NULL AND rut != '')::NUMERIC * 100, 
                    2
                )
            ELSE 0
        END as porcentaje_sincronizacion;
END;
$$ LANGUAGE plpgsql;

-- PASO 6: Ejecutar sincronización inicial
SELECT sincronizar_visitas_entradasalida() as resultado_sincronizacion;

-- PASO 7: Mostrar estadísticas
SELECT * FROM verificar_sincronizacion_visitas();

-- Comentarios finales
COMMENT ON FUNCTION trigger_sincronizar_visita_update() IS 'Trigger que sincroniza automáticamente updates de entradasalida hacia visitas';
COMMENT ON FUNCTION sincronizar_visitas_entradasalida() IS 'Función mejorada para sincronizar visitas desde entradasalida (crear y actualizar)';
COMMENT ON VIEW vista_sincronizacion_visitas IS 'Vista que muestra estadísticas de sincronización entre entradasalida y visitas';
COMMENT ON FUNCTION verificar_sincronizacion_visitas() IS 'Función para verificar el estado de sincronización entre entradasalida y visitas';
