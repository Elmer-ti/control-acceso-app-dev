-- =====================================================
-- APLICAR TRIGGER CORREGIDO DEFINITIVO
-- Sistema de Control de Acceso V2
-- =====================================================
--
-- Este script aplica el trigger CORREGIDO que:
-- 1. Para ENTRADAS: Solo crea visita si NO existe una activa para ese RUT y fecha
-- 2. Para SALIDAS: ACTUALIZA la visita activa existente (NO crea nueva)
--
-- Fecha: 2025-11-19
-- Objetivo: Evitar creación de registros duplicados
-- =====================================================

-- PASO 1: Deshabilitar todos los triggers temporalmente
ALTER TABLE entradasalida DISABLE TRIGGER ALL;

-- PASO 2: Eliminar triggers y funciones existentes
DROP TRIGGER IF EXISTS tr_sync_entradasalida_insert ON entradasalida;
DROP TRIGGER IF EXISTS tr_sync_entradasalida_update ON entradasalida;
DROP TRIGGER IF EXISTS tr_sync_entradasalida_simple ON entradasalida;
DROP TRIGGER IF EXISTS tr_sincronizar_visita ON entradasalida;
DROP TRIGGER IF EXISTS tr_sincronizar_visita_con_rut ON entradasalida;
DROP TRIGGER IF EXISTS tr_sincronizar_visita_update ON entradasalida;
DROP FUNCTION IF EXISTS sync_entradasalida_to_visitas_insert() CASCADE;
DROP FUNCTION IF EXISTS sync_entradasalida_to_visitas_update() CASCADE;
DROP FUNCTION IF EXISTS trigger_sincronizar_visita() CASCADE;
DROP FUNCTION IF EXISTS trigger_sincronizar_visita_con_rut() CASCADE;

-- PASO 3: Crear función CORREGIDA para INSERT
CREATE OR REPLACE FUNCTION sync_entradasalida_to_visitas_insert()
RETURNS TRIGGER AS $$
DECLARE
    fecha_parseada DATE;
    hora_parseada TIME;
    visita_activa_id INTEGER;
    hora_salida_existente TIME;
    diferencia_segundos INTEGER;
BEGIN
    -- Solo procesar si el RUT no es nulo y no está vacío
    IF NEW.rut IS NOT NULL AND NEW.rut != '' AND LENGTH(TRIM(NEW.rut)) > 0 THEN
        -- Extraer fecha y hora (con segundos)
        fecha_parseada := NEW.fecha::DATE;
        hora_parseada := (NEW.fecha::TIMESTAMP)::TIME;
        
        -- LÓGICA CORREGIDA:
        IF NEW.i_o = 'I' OR NEW.i_o = 'ENTRADA' THEN
            -- CASO 1: Es una ENTRADA
            -- Buscar si ya existe una visita ACTIVA para este RUT en la MISMA FECHA
            SELECT id INTO visita_activa_id
            FROM visitas 
            WHERE documento_visitante = NEW.rut 
              AND estado = 'activa'
              AND fecha_visita = fecha_parseada
              AND hora_salida IS NULL
            ORDER BY created_at DESC
            LIMIT 1;
            
            -- Solo crear visita si NO existe una activa
            IF visita_activa_id IS NULL THEN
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
                    hora_parseada,
                    NULL,
                    'activa',
                    'Ingreso sincronizado desde entradasalida - ID: ' || NEW.id || ' - Fecha: ' || NEW.fecha,
                    NOW(), 
                    NOW()
                );
            ELSE
                -- Ya existe una visita activa, actualizar hora de entrada si es más temprana
                UPDATE visitas
                SET hora_entrada = LEAST(hora_entrada, hora_parseada),
                    observaciones = COALESCE(observaciones, '') || ' | Entrada adicional: ' || NEW.fecha,
                    updated_at = NOW()
                WHERE id = visita_activa_id
                  AND (hora_entrada IS NULL OR hora_parseada < hora_entrada);
            END IF;
            
        ELSIF NEW.i_o = 'O' OR NEW.i_o = 'SALIDA' THEN
            -- CASO 2: Es una SALIDA
            -- Buscar visita ACTIVA para este RUT en la MISMA FECHA
            SELECT id INTO visita_activa_id
            FROM visitas 
            WHERE documento_visitante = NEW.rut 
              AND estado = 'activa'
              AND fecha_visita = fecha_parseada
              AND hora_salida IS NULL
            ORDER BY created_at DESC
            LIMIT 1;
            
            -- Si existe visita activa, ACTUALIZARLA (NO crear nueva)
            IF visita_activa_id IS NOT NULL THEN
                UPDATE visitas 
                SET 
                    estado = 'completada',
                    hora_salida = hora_parseada,
                    observaciones = COALESCE(observaciones, '') || ' | Salida registrada: ' || NEW.fecha,
                    updated_at = NOW()
                WHERE id = visita_activa_id;
            ELSE
                -- No hay visita activa, verificar si ya existe una completada con esta salida
                -- (solo si la hora de salida es muy similar, dentro de 2 minutos)
                SELECT id, hora_salida INTO visita_activa_id, hora_salida_existente
                FROM visitas 
                WHERE documento_visitante = NEW.rut 
                  AND fecha_visita = fecha_parseada
                  AND estado = 'completada'
                  AND hora_salida IS NOT NULL
                ORDER BY created_at DESC
                LIMIT 1;
                
                -- Si existe una visita completada, verificar diferencia de tiempo
                IF visita_activa_id IS NOT NULL AND hora_salida_existente IS NOT NULL THEN
                    diferencia_segundos := ABS(EXTRACT(EPOCH FROM (hora_salida_existente - hora_parseada))::INTEGER);
                    IF diferencia_segundos > 120 THEN
                        -- La diferencia es mayor a 2 minutos, crear nueva visita
                        visita_activa_id := NULL;
                    END IF;
                END IF;
                
                IF visita_activa_id IS NULL THEN
                    -- No existe ninguna visita o la diferencia es grande, crear una completada directamente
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
                        NULL,
                        hora_parseada,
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

-- PASO 4: Crear función CORREGIDA para UPDATE
CREATE OR REPLACE FUNCTION sync_entradasalida_to_visitas_update()
RETURNS TRIGGER AS $$
DECLARE
    fecha_parseada DATE;
    hora_parseada TIME;
    visita_activa_id INTEGER;
BEGIN
    -- Solo procesar si hay cambios relevantes
    IF (OLD.rut IS DISTINCT FROM NEW.rut) OR 
       (OLD.fecha IS DISTINCT FROM NEW.fecha) OR
       (OLD.i_o IS DISTINCT FROM NEW.i_o) THEN
        
        IF NEW.rut IS NOT NULL AND NEW.rut != '' AND LENGTH(TRIM(NEW.rut)) > 0 THEN
            fecha_parseada := NEW.fecha::DATE;
            hora_parseada := (NEW.fecha::TIMESTAMP)::TIME;
            
            -- Aplicar misma lógica que INSERT
            IF NEW.i_o = 'I' OR NEW.i_o = 'ENTRADA' THEN
                SELECT id INTO visita_activa_id
                FROM visitas 
                WHERE documento_visitante = NEW.rut 
                  AND estado = 'activa'
                  AND fecha_visita = fecha_parseada
                  AND hora_salida IS NULL
                ORDER BY created_at DESC
                LIMIT 1;
                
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
                END IF;
            ELSIF NEW.i_o = 'O' OR NEW.i_o = 'SALIDA' THEN
                SELECT id INTO visita_activa_id
                FROM visitas 
                WHERE documento_visitante = NEW.rut 
                  AND estado = 'activa'
                  AND fecha_visita = fecha_parseada
                  AND hora_salida IS NULL
                ORDER BY created_at DESC
                LIMIT 1;
                
                IF visita_activa_id IS NOT NULL THEN
                    UPDATE visitas 
                    SET estado = 'completada',
                        hora_salida = hora_parseada,
                        observaciones = COALESCE(observaciones, '') || ' | Salida actualizada: ' || NEW.fecha,
                        updated_at = NOW()
                    WHERE id = visita_activa_id;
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

-- PASO 7: Verificar que los triggers fueron creados correctamente
SELECT 
    tgname as "Nombre del Trigger",
    CASE 
        WHEN tgenabled = 'O' THEN '✅ Habilitado'
        WHEN tgenabled = 'D' THEN '❌ Deshabilitado'
        ELSE '⚠️ Otro'
    END as "Estado",
    pg_get_triggerdef(oid) as "Definición"
FROM pg_trigger 
WHERE tgrelid = 'entradasalida'::regclass
  AND tgname LIKE '%sync%'
ORDER BY tgname;

-- PASO 8: Mostrar resumen
SELECT 
    '✅ Trigger aplicado correctamente' as mensaje,
    'Los nuevos registros de ENTRADA crearán visitas solo si no existe una activa' as detalle_entrada,
    'Los nuevos registros de SALIDA actualizarán la visita activa existente' as detalle_salida;

