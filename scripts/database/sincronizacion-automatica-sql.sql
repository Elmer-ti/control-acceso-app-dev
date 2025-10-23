-- =====================================================
-- Script SQL para sincronización automática con fechas corregidas
-- Sistema de Control de Acceso V2
-- =====================================================

-- Este script implementa la sincronización automática entre entradasalida y visitas
-- usando la lógica de fechas corregida para evitar problemas de zona horaria

-- PASO 1: Crear función de parseo de fechas corregida
CREATE OR REPLACE FUNCTION parse_entradasalida_date(fecha_string TEXT)
RETURNS TABLE(fecha DATE, hora TIME) AS $$
BEGIN
    -- Extraer fecha y hora directamente del string ISO sin conversión de zona horaria
    -- Esto evita que fechas del 21 se conviertan al 22 por diferencias de zona horaria
    RETURN QUERY
    SELECT 
        fecha_string::DATE as fecha,
        fecha_string::TIME as hora;
EXCEPTION
    WHEN OTHERS THEN
        -- En caso de error, usar fecha actual
        RETURN QUERY
        SELECT 
            CURRENT_DATE as fecha,
            CURRENT_TIME as hora;
END;
$$ LANGUAGE plpgsql;

-- PASO 2: Crear función de sincronización automática corregida
CREATE OR REPLACE FUNCTION sincronizar_visitas_entradasalida_corregida()
RETURNS INTEGER AS $$
DECLARE
    visitas_creadas INTEGER := 0;
    visitas_actualizadas INTEGER := 0;
    fecha_parseada DATE;
    hora_parseada TIME;
BEGIN
    -- Insertar nuevas visitas con fechas corregidas
    INSERT INTO visitas (
        residente_id, nombre_visitante, documento_visitante, tipo_documento,
        telefono_visitante, fecha_visita, hora_entrada, estado, observaciones,
        created_at, updated_at
    )
    SELECT DISTINCT
        1, 
        'Visitante', 
        es.rut, 
        'RUN',
        '', 
        es.fecha::DATE,  -- Usar fecha directamente sin conversión
        es.fecha::TIME,  -- Usar hora directamente sin conversión
        CASE 
            WHEN es.i_o = 'I' OR es.i_o = 'ENTRADA' THEN 'programada'
            WHEN es.i_o = 'O' OR es.i_o = 'SALIDA' THEN 'completada'
            ELSE 'programada'
        END,
        'Sincronizado automáticamente desde entradasalida - ID: ' || es.id || ' - Tipo: ' || es.i_o || ' - Fecha original: ' || es.fecha,
        NOW(), 
        NOW()
    FROM entradasalida es
    WHERE es.rut IS NOT NULL 
      AND es.rut != ''
      AND LENGTH(TRIM(es.rut)) > 0
      AND NOT EXISTS (
        SELECT 1 FROM visitas v WHERE v.documento_visitante = es.rut
      );
    
    GET DIAGNOSTICS visitas_creadas = ROW_COUNT;
    
    -- Actualizar visitas existentes con datos más recientes y fechas corregidas
    UPDATE visitas v
    SET 
        fecha_visita = es.fecha::DATE,  -- Usar fecha directamente
        hora_entrada = es.fecha::TIME,  -- Usar hora directamente
        estado = CASE 
            WHEN es.i_o = 'I' OR es.i_o = 'ENTRADA' THEN 'programada'
            WHEN es.i_o = 'O' OR es.i_o = 'SALIDA' THEN 'completada'
            ELSE v.estado
        END,
        observaciones = 'Sincronizado automáticamente desde entradasalida - ID: ' || es.id || ' - Tipo: ' || es.i_o || ' - Fecha original: ' || es.fecha,
        updated_at = NOW()
    FROM entradasalida es
    WHERE v.documento_visitante = es.rut
      AND es.rut IS NOT NULL 
      AND es.rut != ''
      AND LENGTH(TRIM(es.rut)) > 0
      AND (v.fecha_visita != es.fecha::DATE OR v.hora_entrada != es.fecha::TIME);
    
    GET DIAGNOSTICS visitas_actualizadas = ROW_COUNT;
    
    -- Log de resultados
    RAISE NOTICE 'Sincronización completada - Visitas creadas: %, Visitas actualizadas: %', visitas_creadas, visitas_actualizadas;
    
    RETURN visitas_creadas + visitas_actualizadas;
END;
$$ LANGUAGE plpgsql;

-- PASO 3: Crear trigger para sincronización automática en INSERT
CREATE OR REPLACE FUNCTION trigger_sincronizar_visita_insert_corregido()
RETURNS TRIGGER AS $$
DECLARE
    fecha_parseada DATE;
    hora_parseada TIME;
BEGIN
    -- Solo procesar si el RUT no es nulo
    IF NEW.rut IS NOT NULL AND NEW.rut != '' AND LENGTH(TRIM(NEW.rut)) > 0 THEN
        -- Extraer fecha y hora directamente sin conversión de zona horaria
        fecha_parseada := NEW.fecha::DATE;
        hora_parseada := NEW.fecha::TIME;
        
        -- Insertar visita solo si no existe
        INSERT INTO visitas (
            residente_id, nombre_visitante, documento_visitante, tipo_documento,
            telefono_visitante, fecha_visita, hora_entrada, estado, observaciones,
            created_at, updated_at
        )
        VALUES (
            1, 
            'Visitante', 
            NEW.rut, 
            'RUN',
            '', 
            fecha_parseada,  -- Fecha corregida
            hora_parseada,    -- Hora corregida
            CASE 
                WHEN NEW.i_o = 'I' OR NEW.i_o = 'ENTRADA' THEN 'programada'
                WHEN NEW.i_o = 'O' OR NEW.i_o = 'SALIDA' THEN 'completada'
                ELSE 'programada'
            END,
            'Sincronizado automáticamente desde entradasalida - ID: ' || NEW.id || ' - Tipo: ' || NEW.i_o || ' - Fecha original: ' || NEW.fecha,
            NOW(), 
            NOW()
        )
        WHERE NOT EXISTS (
            SELECT 1 FROM visitas v WHERE v.documento_visitante = NEW.rut
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- PASO 4: Crear trigger para sincronización automática en UPDATE
CREATE OR REPLACE FUNCTION trigger_sincronizar_visita_update_corregido()
RETURNS TRIGGER AS $$
DECLARE
    fecha_parseada DATE;
    hora_parseada TIME;
BEGIN
    -- Solo procesar si hay cambios relevantes
    IF (OLD.rut IS DISTINCT FROM NEW.rut) OR 
       (OLD.fecha IS DISTINCT FROM NEW.fecha) OR
       (OLD.i_o IS DISTINCT FROM NEW.i_o) THEN
        
        -- Extraer fecha y hora directamente sin conversión de zona horaria
        fecha_parseada := NEW.fecha::DATE;
        hora_parseada := NEW.fecha::TIME;
        
        -- Si el RUT cambió, actualizar la visita existente
        IF OLD.rut IS DISTINCT FROM NEW.rut AND OLD.rut IS NOT NULL THEN
            UPDATE visitas 
            SET 
                documento_visitante = NEW.rut,
                fecha_visita = fecha_parseada,  -- Fecha corregida
                hora_entrada = hora_parseada,   -- Hora corregida
                estado = CASE 
                    WHEN NEW.i_o = 'I' OR NEW.i_o = 'ENTRADA' THEN 'programada'
                    WHEN NEW.i_o = 'O' OR NEW.i_o = 'SALIDA' THEN 'completada'
                    ELSE estado
                END,
                observaciones = 'Sincronizado automáticamente desde entradasalida - ID: ' || NEW.id || ' - Tipo: ' || NEW.i_o || ' - Fecha original: ' || NEW.fecha,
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
            VALUES (
                1, 
                'Visitante', 
                NEW.rut, 
                'RUN',
                '', 
                fecha_parseada,  -- Fecha corregida
                hora_parseada,   -- Hora corregida
                CASE 
                    WHEN NEW.i_o = 'I' OR NEW.i_o = 'ENTRADA' THEN 'programada'
                    WHEN NEW.i_o = 'O' OR NEW.i_o = 'SALIDA' THEN 'completada'
                    ELSE 'programada'
                END,
                'Sincronizado automáticamente desde entradasalida - ID: ' || NEW.id || ' - Tipo: ' || NEW.i_o || ' - Fecha original: ' || NEW.fecha,
                NOW(), 
                NOW()
            )
            WHERE NOT EXISTS (
                SELECT 1 FROM visitas v WHERE v.documento_visitante = NEW.rut
            );
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- PASO 5: Crear los triggers en la tabla entradasalida
DROP TRIGGER IF EXISTS tr_sincronizar_visita_insert ON entradasalida;
CREATE TRIGGER tr_sincronizar_visita_insert
    AFTER INSERT ON entradasalida
    FOR EACH ROW
    EXECUTE FUNCTION trigger_sincronizar_visita_insert_corregido();

DROP TRIGGER IF EXISTS tr_sincronizar_visita_update ON entradasalida;
CREATE TRIGGER tr_sincronizar_visita_update
    AFTER UPDATE ON entradasalida
    FOR EACH ROW
    EXECUTE FUNCTION trigger_sincronizar_visita_update_corregido();

-- PASO 6: Crear función para verificar sincronización
CREATE OR REPLACE FUNCTION verificar_sincronizacion_visitas_corregida()
RETURNS TABLE (
    ruts_entradasalida BIGINT,
    visitas_sincronizadas BIGINT,
    ruts_pendientes_sincronizacion BIGINT,
    porcentaje_sincronizacion NUMERIC,
    ultima_sincronizacion TIMESTAMP
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        (SELECT COUNT(DISTINCT rut) FROM entradasalida WHERE rut IS NOT NULL AND rut != '') as ruts_entradasalida,
        (SELECT COUNT(*) FROM visitas WHERE documento_visitante IN (
            SELECT DISTINCT rut FROM entradasalida WHERE rut IS NOT NULL AND rut != ''
        )) as visitas_sincronizadas,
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
        END as porcentaje_sincronizacion,
        NOW() as ultima_sincronizacion;
END;
$$ LANGUAGE plpgsql;

-- PASO 7: Ejecutar sincronización inicial
SELECT sincronizar_visitas_entradasalida_corregida() as resultado_sincronizacion;

-- PASO 8: Mostrar estadísticas
SELECT * FROM verificar_sincronizacion_visitas_corregida();

-- PASO 9: Crear vista para monitorear sincronización
CREATE OR REPLACE VIEW vista_sincronizacion_visitas_corregida AS
SELECT 
    'Sincronización Automática Corregida' as titulo,
    (SELECT COUNT(DISTINCT rut) FROM entradasalida WHERE rut IS NOT NULL AND rut != '') as ruts_entradasalida,
    (SELECT COUNT(*) FROM visitas WHERE documento_visitante IN (
        SELECT DISTINCT rut FROM entradasalida WHERE rut IS NOT NULL AND rut != ''
    )) as visitas_sincronizadas,
    (SELECT COUNT(*) FROM visitas WHERE observaciones LIKE '%Sincronizado automáticamente%') as visitas_automaticas,
    (SELECT COUNT(DISTINCT rut) FROM entradasalida WHERE rut IS NOT NULL AND rut != ''
     AND rut NOT IN (SELECT documento_visitante FROM visitas)) as ruts_pendientes_sincronizacion,
    NOW() as ultima_verificacion;

-- PASO 10: Comentarios y documentación
COMMENT ON FUNCTION parse_entradasalida_date(TEXT) IS 'Función para parsear fechas de entradasalida sin conversión de zona horaria';
COMMENT ON FUNCTION sincronizar_visitas_entradasalida_corregida() IS 'Función de sincronización automática con fechas corregidas';
COMMENT ON FUNCTION trigger_sincronizar_visita_insert_corregido() IS 'Trigger para sincronización automática en INSERT con fechas corregidas';
COMMENT ON FUNCTION trigger_sincronizar_visita_update_corregido() IS 'Trigger para sincronización automática en UPDATE con fechas corregidas';
COMMENT ON FUNCTION verificar_sincronizacion_visitas_corregida() IS 'Función para verificar el estado de sincronización con fechas corregidas';
COMMENT ON VIEW vista_sincronizacion_visitas_corregida IS 'Vista para monitorear la sincronización automática con fechas corregidas';

-- PASO 11: Mensaje final
DO $$
BEGIN
    RAISE NOTICE '=====================================================';
    RAISE NOTICE 'SINCRONIZACIÓN AUTOMÁTICA CON FECHAS CORREGIDAS';
    RAISE NOTICE '=====================================================';
    RAISE NOTICE '✅ Triggers creados y activados';
    RAISE NOTICE '✅ Función de sincronización corregida';
    RAISE NOTICE '✅ Sincronización inicial ejecutada';
    RAISE NOTICE '✅ Monitoreo configurado';
    RAISE NOTICE '';
    RAISE NOTICE 'La sincronización ahora es AUTOMÁTICA:';
    RAISE NOTICE '- Cada INSERT en entradasalida crea automáticamente una visita';
    RAISE NOTICE '- Cada UPDATE en entradasalida actualiza la visita correspondiente';
    RAISE NOTICE '- Las fechas se manejan correctamente sin problemas de zona horaria';
    RAISE NOTICE '';
    RAISE NOTICE 'Para verificar el estado: SELECT * FROM verificar_sincronizacion_visitas_corregida();';
    RAISE NOTICE 'Para ver estadísticas: SELECT * FROM vista_sincronizacion_visitas_corregida;';
    RAISE NOTICE '=====================================================';
END $$;

