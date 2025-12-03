-- =====================================================
-- CORREGIR TRIGGER PARA ACEPTAR ENTRADA Y SALIDA
-- Sistema de Control de Acceso V2
-- =====================================================
--
-- Este script:
-- 1. Verifica el constraint del campo i_o
-- 2. Corrige el trigger para que NO intente acceder a departamento
-- 3. Asegura que maneje correctamente 'ENTRADA' y 'SALIDA'
--
-- =====================================================

-- PASO 1: Verificar constraint actual
SELECT 
    con.conname AS constraint_name,
    pg_get_constraintdef(con.oid) AS constraint_definition
FROM pg_constraint con
JOIN pg_class rel ON rel.oid = con.conrelid
JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
WHERE nsp.nspname = 'public'
  AND rel.relname = 'entradasalida'
  AND con.conname LIKE '%i_o%';

-- PASO 2: Deshabilitar triggers temporalmente
ALTER TABLE entradasalida DISABLE TRIGGER ALL;

-- PASO 3: Eliminar triggers y funciones existentes
DROP TRIGGER IF EXISTS tr_sync_entradasalida_insert ON entradasalida;
DROP TRIGGER IF EXISTS tr_sync_entradasalida_update ON entradasalida;
DROP TRIGGER IF EXISTS tr_sync_entradasalida_simple ON entradasalida;
DROP FUNCTION IF EXISTS sync_entradasalida_to_visitas_insert() CASCADE;
DROP FUNCTION IF EXISTS sync_entradasalida_to_visitas_update() CASCADE;
DROP FUNCTION IF EXISTS sync_entradasalida_to_visitas_simple() CASCADE;

-- PASO 4: Crear función CORREGIDA para INSERT (sin referencia a departamento)
CREATE OR REPLACE FUNCTION sync_entradasalida_to_visitas_insert()
RETURNS TRIGGER 
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    fecha_parseada DATE;
    hora_parseada TIME;
    visita_activa_id INTEGER;
    residente_record RECORD;
    nombre_completo TEXT;
    residente_id_val INTEGER;
    telefono_val VARCHAR(20);
BEGIN
    -- Solo procesar si el RUT no es nulo y no está vacío
    IF NEW.rut IS NOT NULL AND NEW.rut != '' AND LENGTH(TRIM(NEW.rut)) > 0 THEN
        -- Extraer fecha y hora
        fecha_parseada := NEW.fecha::DATE;
        hora_parseada := (NEW.fecha::TIMESTAMP)::TIME;
        
        -- Buscar si el RUT pertenece a un residente (SIN campo departamento)
        SELECT id, nombre, apellido_paterno, apellido_materno, telefono
        INTO residente_record
        FROM residentes
        WHERE documento = TRIM(NEW.rut)
          AND estado = 'activo'
        LIMIT 1;
        
        -- Si es residente, usar su información
        IF residente_record IS NOT NULL THEN
            nombre_completo := residente_record.nombre || ' ' || residente_record.apellido_paterno;
            IF residente_record.apellido_materno IS NOT NULL AND residente_record.apellido_materno != '' THEN
                nombre_completo := nombre_completo || ' ' || residente_record.apellido_materno;
            END IF;
            residente_id_val := residente_record.id;
            telefono_val := COALESCE(residente_record.telefono, '');
        ELSE
            nombre_completo := 'Visitante';
            residente_id_val := 1;
            telefono_val := '';
        END IF;
        
        -- LÓGICA CORREGIDA: Maneja 'ENTRADA' y 'SALIDA'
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
                    residente_id_val, 
                    nombre_completo, 
                    NEW.rut, 
                    'RUN',
                    telefono_val, 
                    fecha_parseada,
                    hora_parseada,
                    NULL,
                    'activa',
                    CASE 
                        WHEN residente_record IS NOT NULL THEN 
                            'RESIDENTE - Sincronizado desde entradasalida - ID: ' || NEW.id || ' - Tipo: ' || NEW.i_o
                        ELSE 
                            'Sincronizado desde entradasalida - ID: ' || NEW.id || ' - Tipo: ' || NEW.i_o
                    END,
                    NOW(), 
                    NOW()
                );
            ELSE
                -- Ya existe una visita activa, actualizar hora de entrada si es más temprana
                UPDATE visitas
                SET hora_entrada = LEAST(COALESCE(hora_entrada, hora_parseada), hora_parseada),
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
                -- No hay visita activa, crear una completada directamente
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
                    residente_id_val, 
                    nombre_completo, 
                    NEW.rut, 
                    'RUN',
                    telefono_val, 
                    fecha_parseada,
                    NULL,
                    hora_parseada,
                    'completada',
                    CASE 
                        WHEN residente_record IS NOT NULL THEN 
                            'RESIDENTE - Salida sin entrada previa - ID: ' || NEW.id || ' - Tipo: ' || NEW.i_o
                        ELSE 
                            'Salida sin entrada previa - ID: ' || NEW.id || ' - Tipo: ' || NEW.i_o
                    END,
                    NOW(), 
                    NOW()
                );
            END IF;
        END IF;
    END IF;
    
    RETURN NEW;
EXCEPTION
    WHEN OTHERS THEN
        -- Log del error pero no fallar la inserción en entradasalida
        RAISE WARNING 'Error en sync_entradasalida_to_visitas_insert: %', SQLERRM;
        RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- PASO 5: Crear función para UPDATE
CREATE OR REPLACE FUNCTION sync_entradasalida_to_visitas_update()
RETURNS TRIGGER 
SECURITY DEFINER
SET search_path = public
AS $$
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

-- PASO 6: Crear los triggers
CREATE TRIGGER tr_sync_entradasalida_insert
    AFTER INSERT ON entradasalida
    FOR EACH ROW
    EXECUTE FUNCTION sync_entradasalida_to_visitas_insert();

CREATE TRIGGER tr_sync_entradasalida_update
    AFTER UPDATE ON entradasalida
    FOR EACH ROW
    EXECUTE FUNCTION sync_entradasalida_to_visitas_update();

-- PASO 7: Rehabilitar todos los triggers
ALTER TABLE entradasalida ENABLE TRIGGER ALL;

-- PASO 8: Verificar que los triggers fueron creados correctamente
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

-- PASO 9: Verificar que las funciones tienen SECURITY DEFINER
SELECT 
    p.proname as funcion_nombre,
    CASE 
        WHEN p.prosecdef THEN '✅ SÍ - CORRECTO'
        ELSE '❌ NO - PROBLEMA'
    END as tiene_security_definer
FROM pg_proc p
WHERE p.proname LIKE '%sync%entradasalida%'
ORDER BY p.proname;

-- PASO 10: Mensaje de confirmación
DO $$
BEGIN
    RAISE NOTICE '✅ Trigger corregido y aplicado correctamente';
    RAISE NOTICE '📊 El trigger ahora acepta: ENTRADA, SALIDA, I, O';
    RAISE NOTICE '🔒 Las funciones tienen SECURITY DEFINER';
    RAISE NOTICE '🚫 NO intenta acceder al campo departamento que no existe';
END $$;


