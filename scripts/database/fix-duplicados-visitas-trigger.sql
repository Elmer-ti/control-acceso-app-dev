-- =====================================================
-- FIX: Duplicación de Registros de Visitas
-- Sistema de Control de Acceso V2
-- =====================================================
-- 
-- Este script corrige el trigger que está creando registros
-- duplicados en la tabla visitas.
-- 
-- PROBLEMA:
-- - El trigger actual INSERTA un nuevo registro para cada INSERT en entradasalida
-- - Esto crea registros separados para entrada y salida del mismo visitante
-- 
-- SOLUCIÓN:
-- - Para entradas: Crear nuevo registro solo si no existe visita activa
-- - Para salidas: Actualizar registro existente con hora de salida
-- =====================================================

-- PASO 1: Crear función corregida
CREATE OR REPLACE FUNCTION sync_entradasalida_to_visitas_simple()
RETURNS TRIGGER AS $$
DECLARE
    residente_record RECORD;
    nombre_completo TEXT;
    residente_id_val INTEGER;
    telefono_val VARCHAR(20);
    visita_existente RECORD;
BEGIN
    -- Solo procesar si el RUT no es nulo
    IF NEW.rut IS NOT NULL AND NEW.rut != '' AND LENGTH(TRIM(NEW.rut)) > 0 THEN
        
        -- Buscar si ya existe una visita ACTIVA para este RUT en la misma fecha
        SELECT id, estado, hora_entrada, hora_salida
        INTO visita_existente
        FROM visitas
        WHERE documento_visitante = TRIM(NEW.rut)
          AND fecha_visita = NEW.fecha::DATE
          AND estado IN ('activa', 'programada')
        ORDER BY created_at DESC
        LIMIT 1;
        
        -- Decidir si CREAR o ACTUALIZAR según i_o
        IF NEW.i_o = 'ENTRADA' THEN
            -- ENTRADA: Solo crear si NO existe una visita activa
            IF visita_existente IS NULL THEN
                -- Buscar información del residente (si existe)
                SELECT id, nombre, apellido_paterno, apellido_materno, telefono
                INTO residente_record
                FROM residentes
                WHERE documento = TRIM(NEW.rut) AND estado = 'activo'
                LIMIT 1;
                
                -- Determinar valores
                IF residente_record IS NOT NULL THEN
                    nombre_completo := residente_record.nombre || ' ' || residente_record.apellido_paterno;
                    IF residente_record.apellido_materno IS NOT NULL THEN
                        nombre_completo := nombre_completo || ' ' || residente_record.apellido_materno;
                    END IF;
                    residente_id_val := residente_record.id;
                    telefono_val := COALESCE(residente_record.telefono, '');
                ELSE
                    nombre_completo := 'Visitante';
                    residente_id_val := 1;
                    telefono_val := '';
                END IF;
                
                -- CREAR nueva visita
                INSERT INTO visitas (
                    residente_id, nombre_visitante, documento_visitante, tipo_documento,
                    telefono_visitante, fecha_visita, hora_entrada, hora_salida,
                    estado, observaciones, created_at, updated_at
                )
                VALUES (
                    residente_id_val, nombre_completo, NEW.rut, 'RUN',
                    telefono_val, NEW.fecha::DATE, NEW.fecha::TIME, NULL,
                    'activa',
                    'Sincronizado desde entradasalida ID: ' || NEW.id,
                    NOW(), NOW()
                );
            ELSE
                -- Ya existe una visita activa, actualizar hora_entrada si es null
                IF visita_existente.hora_entrada IS NULL THEN
                    UPDATE visitas
                    SET hora_entrada = NEW.fecha::TIME,
                        observaciones = observaciones || ' | Hora entrada actualizada',
                        updated_at = NOW()
                    WHERE id = visita_existente.id;
                END IF;
            END IF;
            
        ELSIF NEW.i_o = 'SALIDA' THEN
            -- SALIDA: Buscar y ACTUALIZAR la visita activa existente
            IF visita_existente IS NOT NULL THEN
                UPDATE visitas
                SET hora_salida = NEW.fecha::TIME,
                    estado = 'completada',
                    observaciones = observaciones || ' | Salida desde entradasalida ID: ' || NEW.id,
                    updated_at = NOW()
                WHERE id = visita_existente.id;
            END IF;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- PASO 2: Eliminar triggers existentes
DROP TRIGGER IF EXISTS tr_sync_entradasalida_simple ON entradasalida;
DROP TRIGGER IF EXISTS tr_sync_entradasalida_insert ON entradasalida;
DROP TRIGGER IF EXISTS tr_sync_entradasalida_update ON entradasalida;

-- PASO 3: Crear el trigger
CREATE TRIGGER tr_sync_entradasalida_simple
    AFTER INSERT ON entradasalida
    FOR EACH ROW
    EXECUTE FUNCTION sync_entradasalida_to_visitas_simple();

-- Mensaje de confirmación
SELECT '✅ Trigger de sincronización CORREGIDO exitosamente' as resultado;
SELECT '📊 ENTRADAS: Ya no se crean registros duplicados' as detalle;
SELECT '📊 SALIDAS: Actualizan el registro de entrada existente' as detalle;
