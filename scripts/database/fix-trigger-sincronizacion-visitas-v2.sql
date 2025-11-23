-- =====================================================
-- CORRECCIÓN V2: TRIGGER DE SINCRONIZACIÓN DE VISITAS
-- Sistema de Control de Acceso V2
-- =====================================================
--
-- CORRECCIÓN CRÍTICA: Orden temporal y asignación correcta de horas
-- PROBLEMA: Las horas se intercambiaban si los registros llegaban fuera de orden
-- SOLUCIÓN: Verificar orden temporal y asegurar entrada antes de salida
--
-- Fecha: 2025-11-19
-- =====================================================

-- PASO 1: Deshabilitar triggers temporalmente
ALTER TABLE entradasalida DISABLE TRIGGER ALL;

-- PASO 2: Limpiar triggers y funciones existentes
DROP TRIGGER IF EXISTS tr_sync_entradasalida_insert ON entradasalida;
DROP TRIGGER IF EXISTS tr_sync_entradasalida_update ON entradasalida;
DROP FUNCTION IF EXISTS sync_entradasalida_to_visitas_insert() CASCADE;
DROP FUNCTION IF EXISTS sync_entradasalida_to_visitas_update() CASCADE;

-- PASO 3: Nueva función CORREGIDA con verificación de orden temporal
CREATE OR REPLACE FUNCTION sync_entradasalida_to_visitas_insert()
RETURNS TRIGGER AS $$
DECLARE
    fecha_parseada DATE;
    hora_parseada TIME;
    visita_activa_id INTEGER;
    hora_entrada_existente TIME;
    hora_salida_existente TIME;
BEGIN
    -- Solo procesar si el RUT no es nulo y no está vacío
    IF NEW.rut IS NOT NULL AND NEW.rut != '' AND LENGTH(TRIM(NEW.rut)) > 0 THEN
        -- Extraer fecha y hora (con segundos)
        fecha_parseada := NEW.fecha::DATE;
        hora_parseada := (NEW.fecha::TIMESTAMP)::TIME;
        
        -- Buscar visita activa para este RUT en la misma fecha
        SELECT id, hora_entrada, hora_salida INTO visita_activa_id, hora_entrada_existente, hora_salida_existente
        FROM visitas 
        WHERE documento_visitante = NEW.rut 
          AND fecha_visita = fecha_parseada
          AND estado = 'activa'
        ORDER BY created_at DESC
        LIMIT 1;
        
        -- LÓGICA CORREGIDA CON VERIFICACIÓN DE ORDEN:
        IF NEW.i_o = 'I' OR NEW.i_o = 'ENTRADA' THEN
            -- CASO 1: Es una ENTRADA
            IF visita_activa_id IS NULL THEN
                -- No hay visita activa, crear nueva entrada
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
                    hora_parseada,  -- HORA DE ENTRADA
                    NULL,
                    'activa',
                    'Ingreso sincronizado desde entradasalida - ID: ' || NEW.id || ' - Tipo: ' || NEW.i_o || ' - Fecha: ' || NEW.fecha,
                    NOW(), 
                    NOW()
                );
            ELSE
                -- Ya existe una visita activa
                -- Si la hora de entrada existente es NULL o es posterior a esta, actualizar
                IF hora_entrada_existente IS NULL OR hora_parseada < hora_entrada_existente THEN
                    UPDATE visitas 
                    SET hora_entrada = hora_parseada,
                        observaciones = observaciones || ' | Entrada actualizada: ' || NEW.fecha,
                        updated_at = NOW()
                    WHERE id = visita_activa_id;
                END IF;
            END IF;
            
        ELSIF NEW.i_o = 'O' OR NEW.i_o = 'SALIDA' THEN
            -- CASO 2: Es una SALIDA
            IF visita_activa_id IS NOT NULL THEN
                -- Hay visita activa, actualizar con hora de salida
                -- Verificar que la hora de salida sea posterior a la de entrada
                IF hora_entrada_existente IS NULL OR hora_parseada >= hora_entrada_existente THEN
                    UPDATE visitas 
                    SET 
                        estado = 'completada',
                        hora_salida = hora_parseada,  -- HORA DE SALIDA
                        observaciones = observaciones || ' | Salida registrada: ' || NEW.fecha,
                        updated_at = NOW()
                    WHERE id = visita_activa_id;
                ELSE
                    -- La salida es anterior a la entrada (error de orden)
                    -- Crear nueva visita completada con ambas horas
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
                        hora_parseada,  -- Usar la hora de salida como entrada (caso anómalo)
                        hora_parseada,  -- Y también como salida
                        'completada',
                        'Salida registrada sin entrada previa válida - ID: ' || NEW.id || ' - Fecha: ' || NEW.fecha || ' - ADVERTENCIA: Orden temporal incorrecto',
                        NOW(), 
                        NOW()
                    );
                END IF;
            ELSE
                -- No hay visita activa, buscar si hay alguna visita completada en la misma fecha
                SELECT id INTO visita_activa_id
                FROM visitas 
                WHERE documento_visitante = NEW.rut 
                  AND fecha_visita = fecha_parseada
                  AND estado = 'completada'
                  AND hora_salida IS NULL
                ORDER BY created_at DESC
                LIMIT 1;
                
                IF visita_activa_id IS NOT NULL THEN
                    -- Hay visita completada sin hora de salida, actualizar
                    UPDATE visitas 
                    SET 
                        hora_salida = hora_parseada,
                        observaciones = observaciones || ' | Salida registrada: ' || NEW.fecha,
                        updated_at = NOW()
                    WHERE id = visita_activa_id;
                ELSE
                    -- No hay ninguna visita, crear una completada directamente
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
                        NULL,  -- No hay hora de entrada
                        hora_parseada,  -- HORA DE SALIDA
                        'completada',
                        'Salida registrada sin entrada previa - ID: ' || NEW.id || ' - Fecha: ' || NEW.fecha,
                        NOW(), 
                        NOW()
                    );
                END IF;
            END IF;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- PASO 4: Función de UPDATE (misma lógica)
CREATE OR REPLACE FUNCTION sync_entradasalida_to_visitas_update()
RETURNS TRIGGER AS $$
DECLARE
    fecha_parseada DATE;
    hora_parseada TIME;
    visita_activa_id INTEGER;
    hora_entrada_existente TIME;
BEGIN
    -- Solo procesar si hay cambios relevantes
    IF (OLD.rut IS DISTINCT FROM NEW.rut) OR 
       (OLD.fecha IS DISTINCT FROM NEW.fecha) OR
       (OLD.i_o IS DISTINCT FROM NEW.i_o) THEN
        
        IF NEW.rut IS NOT NULL AND NEW.rut != '' AND LENGTH(TRIM(NEW.rut)) > 0 THEN
            fecha_parseada := NEW.fecha::DATE;
            hora_parseada := (NEW.fecha::TIMESTAMP)::TIME;
            
            -- Buscar visita activa
            SELECT id, hora_entrada INTO visita_activa_id, hora_entrada_existente
            FROM visitas 
            WHERE documento_visitante = NEW.rut 
              AND fecha_visita = fecha_parseada
              AND estado = 'activa'
            ORDER BY created_at DESC
            LIMIT 1;
            
            -- Aplicar misma lógica que INSERT
            IF NEW.i_o = 'I' OR NEW.i_o = 'ENTRADA' THEN
                IF visita_activa_id IS NULL THEN
                    INSERT INTO visitas (
                        residente_id, nombre_visitante, documento_visitante, 
                        tipo_documento, telefono_visitante, fecha_visita, 
                        hora_entrada, hora_salida, estado, observaciones,
                        created_at, updated_at
                    )
                    VALUES (
                        1, 'Visitante', NEW.rut, 'RUN', '', fecha_parseada,
                        hora_parseada, NULL, 'activa',
                        'Entrada actualizada desde entradasalida - ID: ' || NEW.id,
                        NOW(), NOW()
                    );
                ELSE
                    -- Actualizar hora de entrada si es anterior
                    IF hora_entrada_existente IS NULL OR hora_parseada < hora_entrada_existente THEN
                        UPDATE visitas 
                        SET hora_entrada = hora_parseada,
                            observaciones = observaciones || ' | Entrada actualizada: ' || NEW.fecha,
                            updated_at = NOW()
                        WHERE id = visita_activa_id;
                    END IF;
                END IF;
            ELSIF NEW.i_o = 'O' OR NEW.i_o = 'SALIDA' THEN
                IF visita_activa_id IS NOT NULL THEN
                    -- Verificar orden temporal
                    IF hora_entrada_existente IS NULL OR hora_parseada >= hora_entrada_existente THEN
                        UPDATE visitas 
                        SET estado = 'completada',
                            hora_salida = hora_parseada,
                            observaciones = observaciones || ' | Salida actualizada: ' || NEW.fecha,
                            updated_at = NOW()
                        WHERE id = visita_activa_id;
                    END IF;
                END IF;
            END IF;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- PASO 5: Crear los triggers
CREATE TRIGGER tr_sync_entradasalida_insert
    AFTER INSERT ON entradasalida
    FOR EACH ROW
    EXECUTE FUNCTION sync_entradasalida_to_visitas_insert();

CREATE TRIGGER tr_sync_entradasalida_update
    AFTER UPDATE ON entradasalida
    FOR EACH ROW
    EXECUTE FUNCTION sync_entradasalida_to_visitas_update();

-- PASO 6: Rehabilitar todos los triggers
ALTER TABLE entradasalida ENABLE TRIGGER ALL;

-- PASO 7: Verificar que los triggers fueron creados
SELECT 
    tgname as "Nombre del Trigger",
    tgtype as "Tipo",
    CASE 
        WHEN tgenabled = 'O' THEN 'Habilitado'
        WHEN tgenabled = 'D' THEN 'Deshabilitado'
        ELSE 'Otro'
    END as "Estado"
FROM pg_trigger 
WHERE tgname LIKE '%sync_entradasalida%'
ORDER BY tgname;






