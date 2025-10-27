-- =====================================================
-- SINCRONIZACIÓN EN TIEMPO REAL DEFINITIVA
-- Sistema de Control de Acceso V2
-- =====================================================

-- Este script crea una sincronización robusta y en tiempo real
-- entre las tablas entradasalida y visitas

-- PASO 1: Limpiar triggers y funciones existentes
DROP TRIGGER IF EXISTS tr_sincronizar_visita_insert ON entradasalida;
DROP TRIGGER IF EXISTS tr_sincronizar_visita_update ON entradasalida;
DROP FUNCTION IF EXISTS trigger_sincronizar_visita_insert_corregido();
DROP FUNCTION IF EXISTS trigger_sincronizar_visita_update_corregido();
DROP FUNCTION IF EXISTS trigger_sincronizar_visita();
DROP FUNCTION IF EXISTS trigger_sincronizar_visita_update();

-- PASO 2: Función principal de sincronización para INSERT
CREATE OR REPLACE FUNCTION sync_entradasalida_to_visitas_insert()
RETURNS TRIGGER AS $$
DECLARE
    fecha_parseada DATE;
    hora_parseada TIME;
    estado_visita TEXT;
BEGIN
    -- Solo procesar si el RUT no es nulo y no está vacío
    IF NEW.rut IS NOT NULL AND NEW.rut != '' AND LENGTH(TRIM(NEW.rut)) > 0 THEN
        -- Extraer fecha y hora
        fecha_parseada := NEW.fecha::DATE;
        hora_parseada := NEW.fecha::TIME;
        
        -- Determinar estado según el tipo de entrada
        estado_visita := CASE 
            WHEN NEW.i_o = 'I' OR NEW.i_o = 'ENTRADA' THEN 'activa'
            WHEN NEW.i_o = 'O' OR NEW.i_o = 'SALIDA' THEN 'completada'
            ELSE 'activa'
        END;
        
        -- Insertar visita solo si no existe una visita activa con el mismo RUT
        INSERT INTO visitas (
            residente_id, 
            nombre_visitante, 
            documento_visitante, 
            tipo_documento,
            telefono_visitante, 
            fecha_visita, 
            hora_entrada, 
            hora_salida,
            estado, 
            observaciones,
            created_at, 
            updated_at
        )
        VALUES (
            1, 
            'Visitante', 
            NEW.rut, 
            'RUN',
            '', 
            fecha_parseada,
            CASE WHEN estado_visita = 'activa' THEN hora_parseada ELSE NULL END,
            CASE WHEN estado_visita = 'completada' THEN hora_parseada ELSE NULL END,
            estado_visita,
            'Sincronizado automáticamente desde entradasalida - ID: ' || NEW.id || ' - Tipo: ' || NEW.i_o || ' - Fecha original: ' || NEW.fecha,
            NOW(), 
            NOW()
        )
        WHERE NOT EXISTS (
            SELECT 1 FROM visitas v 
            WHERE v.documento_visitante = NEW.rut 
            AND v.estado = 'activa'
        );
        
        -- Si es una salida, actualizar la visita activa existente
        IF estado_visita = 'completada' THEN
            UPDATE visitas 
            SET 
                estado = 'completada',
                hora_salida = hora_parseada,
                observaciones = observaciones || ' | Salida registrada: ' || NEW.fecha,
                updated_at = NOW()
            WHERE documento_visitante = NEW.rut 
            AND estado = 'activa';
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- PASO 3: Función para sincronización de UPDATE
CREATE OR REPLACE FUNCTION sync_entradasalida_to_visitas_update()
RETURNS TRIGGER AS $$
DECLARE
    fecha_parseada DATE;
    hora_parseada TIME;
    estado_visita TEXT;
BEGIN
    -- Solo procesar si hay cambios relevantes
    IF (OLD.rut IS DISTINCT FROM NEW.rut) OR 
       (OLD.fecha IS DISTINCT FROM NEW.fecha) OR
       (OLD.i_o IS DISTINCT FROM NEW.i_o) THEN
        
        -- Si el RUT cambió, actualizar la visita existente
        IF OLD.rut IS DISTINCT FROM NEW.rut AND OLD.rut IS NOT NULL THEN
            UPDATE visitas 
            SET documento_visitante = NEW.rut,
                updated_at = NOW()
            WHERE documento_visitante = OLD.rut;
        END IF;
        
        -- Si hay un nuevo RUT o cambios en fecha/tipo, crear/actualizar visita
        IF NEW.rut IS NOT NULL AND NEW.rut != '' AND LENGTH(TRIM(NEW.rut)) > 0 THEN
            fecha_parseada := NEW.fecha::DATE;
            hora_parseada := NEW.fecha::TIME;
            
            estado_visita := CASE 
                WHEN NEW.i_o = 'I' OR NEW.i_o = 'ENTRADA' THEN 'activa'
                WHEN NEW.i_o = 'O' OR NEW.i_o = 'SALIDA' THEN 'completada'
                ELSE 'activa'
            END;
            
            -- Insertar nueva visita si no existe
            INSERT INTO visitas (
                residente_id, 
                nombre_visitante, 
                documento_visitante, 
                tipo_documento,
                telefono_visitante, 
                fecha_visita, 
                hora_entrada, 
                hora_salida,
                estado, 
                observaciones,
                created_at, 
                updated_at
            )
            VALUES (
                1, 
                'Visitante', 
                NEW.rut, 
                'RUN',
                '', 
                fecha_parseada,
                CASE WHEN estado_visita = 'activa' THEN hora_parseada ELSE NULL END,
                CASE WHEN estado_visita = 'completada' THEN hora_parseada ELSE NULL END,
                estado_visita,
                'Sincronizado automáticamente desde entradasalida - ID: ' || NEW.id || ' - Tipo: ' || NEW.i_o || ' - Fecha original: ' || NEW.fecha,
                NOW(), 
                NOW()
            )
            WHERE NOT EXISTS (
                SELECT 1 FROM visitas v 
                WHERE v.documento_visitante = NEW.rut 
                AND v.estado = 'activa'
            );
            
            -- Actualizar visita existente si es una salida
            IF estado_visita = 'completada' THEN
                UPDATE visitas 
                SET 
                    estado = 'completada',
                    hora_salida = hora_parseada,
                    observaciones = observaciones || ' | Salida registrada: ' || NEW.fecha,
                    updated_at = NOW()
                WHERE documento_visitante = NEW.rut 
                AND estado = 'activa';
            END IF;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- PASO 4: Crear los triggers
CREATE TRIGGER tr_sync_entradasalida_insert
    AFTER INSERT ON entradasalida
    FOR EACH ROW
    EXECUTE FUNCTION sync_entradasalida_to_visitas_insert();

CREATE TRIGGER tr_sync_entradasalida_update
    AFTER UPDATE ON entradasalida
    FOR EACH ROW
    EXECUTE FUNCTION sync_entradasalida_to_visitas_update();

-- PASO 5: Función para sincronización manual completa
CREATE OR REPLACE FUNCTION sincronizar_todas_las_visitas()
RETURNS TABLE (
    visitas_creadas BIGINT,
    visitas_actualizadas BIGINT,
    total_procesadas BIGINT
) AS $$
DECLARE
    visitas_creadas_count BIGINT := 0;
    visitas_actualizadas_count BIGINT := 0;
    total_procesadas_count BIGINT := 0;
BEGIN
    -- Insertar nuevas visitas desde entradasalida
    WITH nuevas_visitas AS (
        INSERT INTO visitas (
            residente_id, 
            nombre_visitante, 
            documento_visitante, 
            tipo_documento,
            telefono_visitante, 
            fecha_visita, 
            hora_entrada, 
            hora_salida,
            estado, 
            observaciones,
            created_at, 
            updated_at
        )
        SELECT DISTINCT
            1, 
            'Visitante', 
            es.rut, 
            'RUN',
            '', 
            es.fecha::DATE,
            CASE WHEN es.i_o = 'I' OR es.i_o = 'ENTRADA' THEN es.fecha::TIME ELSE NULL END,
            CASE WHEN es.i_o = 'O' OR es.i_o = 'SALIDA' THEN es.fecha::TIME ELSE NULL END,
            CASE 
                WHEN es.i_o = 'I' OR es.i_o = 'ENTRADA' THEN 'activa'
                WHEN es.i_o = 'O' OR es.i_o = 'SALIDA' THEN 'completada'
                ELSE 'activa'
            END,
            'Sincronizado automáticamente desde entradasalida - ID: ' || es.id || ' - Tipo: ' || es.i_o || ' - Fecha original: ' || es.fecha,
            NOW(), 
            NOW()
        FROM entradasalida es
        WHERE es.rut IS NOT NULL 
          AND es.rut != ''
          AND LENGTH(TRIM(es.rut)) > 0
          AND NOT EXISTS (
            SELECT 1 FROM visitas v 
            WHERE v.documento_visitante = es.rut
          )
        RETURNING 1
    )
    SELECT COUNT(*) INTO visitas_creadas_count FROM nuevas_visitas;
    
    -- Actualizar visitas existentes
    WITH visitas_actualizadas AS (
        UPDATE visitas v
        SET 
            fecha_visita = es.fecha::DATE,
            hora_entrada = CASE WHEN es.i_o = 'I' OR es.i_o = 'ENTRADA' THEN es.fecha::TIME ELSE v.hora_entrada END,
            hora_salida = CASE WHEN es.i_o = 'O' OR es.i_o = 'SALIDA' THEN es.fecha::TIME ELSE v.hora_salida END,
            estado = CASE 
                WHEN es.i_o = 'I' OR es.i_o = 'ENTRADA' THEN 'activa'
                WHEN es.i_o = 'O' OR es.i_o = 'SALIDA' THEN 'completada'
                ELSE v.estado
            END,
            observaciones = v.observaciones || ' | Actualizado: ' || es.fecha,
            updated_at = NOW()
        FROM entradasalida es
        WHERE v.documento_visitante = es.rut
          AND es.rut IS NOT NULL 
          AND es.rut != ''
          AND LENGTH(TRIM(es.rut)) > 0
          AND (v.fecha_visita != es.fecha::DATE OR v.hora_entrada != es.fecha::TIME)
        RETURNING 1
    )
    SELECT COUNT(*) INTO visitas_actualizadas_count FROM visitas_actualizadas;
    
    total_procesadas_count := visitas_creadas_count + visitas_actualizadas_count;
    
    RETURN QUERY SELECT visitas_creadas_count, visitas_actualizadas_count, total_procesadas_count;
END;
$$ LANGUAGE plpgsql;

-- PASO 6: Crear vista para monitorear sincronización
CREATE OR REPLACE VIEW vista_sincronizacion_visitas AS
SELECT 
    'Estadísticas de Sincronización' as titulo,
    (SELECT COUNT(*) FROM entradasalida WHERE rut IS NOT NULL AND rut != '') as registros_entradasalida,
    (SELECT COUNT(*) FROM visitas WHERE observaciones LIKE '%entradasalida%') as visitas_sincronizadas,
    (SELECT COUNT(*) FROM visitas) as total_visitas,
    ROUND(
        (SELECT COUNT(*) FROM visitas WHERE observaciones LIKE '%entradasalida%')::DECIMAL / 
        NULLIF((SELECT COUNT(*) FROM entradasalida WHERE rut IS NOT NULL AND rut != ''), 0) * 100, 
        2
    ) as porcentaje_sincronizacion;

-- PASO 7: Comentarios y documentación
COMMENT ON FUNCTION sync_entradasalida_to_visitas_insert() IS 'Función para sincronizar automáticamente visitas cuando se inserta en entradasalida';
COMMENT ON FUNCTION sync_entradasalida_to_visitas_update() IS 'Función para sincronizar automáticamente visitas cuando se actualiza entradasalida';
COMMENT ON FUNCTION sincronizar_todas_las_visitas() IS 'Función para sincronización manual completa de todas las visitas';
COMMENT ON VIEW vista_sincronizacion_visitas IS 'Vista para monitorear el estado de la sincronización entre entradasalida y visitas';

-- PASO 8: Mensaje de confirmación
DO $$
BEGIN
    RAISE NOTICE '✅ Sincronización en tiempo real configurada exitosamente';
    RAISE NOTICE '📊 Triggers creados: tr_sync_entradasalida_insert, tr_sync_entradasalida_update';
    RAISE NOTICE '🔧 Funciones creadas: sync_entradasalida_to_visitas_insert, sync_entradasalida_to_visitas_update, sincronizar_todas_las_visitas';
    RAISE NOTICE '📈 Vista de monitoreo: vista_sincronizacion_visitas';
    RAISE NOTICE '🚀 La sincronización automática está activa';
END $$;

