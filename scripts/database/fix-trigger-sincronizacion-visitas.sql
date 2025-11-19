-- =====================================================
-- CORRECCIÓN DE TRIGGER DE SINCRONIZACIÓN DE VISITAS
-- Sistema de Control de Acceso V2
-- =====================================================
--
-- Este script CORRIGE el problema de registros duplicados
-- PROBLEMA ANTERIOR: Se creaba un nuevo registro para cada entrada Y salida
-- SOLUCIÓN: Solo crear UN registro en entrada, actualizar ese mismo en salida
--
-- Fecha: 2025-11-19
-- Objetivo: Eliminar duplicación de registros de visitas
-- =====================================================

-- IMPORTANTE: Ejecutar este script cuando no haya actividad en las tablas
-- Si hay deadlock, esperar unos segundos y volver a ejecutar

-- PASO 1: Deshabilitar triggers temporalmente (más seguro que DROP)
-- Esto evita deadlocks al no requerir AccessExclusiveLock
ALTER TABLE entradasalida DISABLE TRIGGER ALL;

-- PASO 2: Limpiar triggers y funciones existentes (ahora es seguro)
DROP TRIGGER IF EXISTS tr_sync_entradasalida_insert ON entradasalida;
DROP TRIGGER IF EXISTS tr_sync_entradasalida_update ON entradasalida;
DROP FUNCTION IF EXISTS sync_entradasalida_to_visitas_insert() CASCADE;
DROP FUNCTION IF EXISTS sync_entradasalida_to_visitas_update() CASCADE;

-- PASO 3: Nueva función CORREGIDA para sincronización de INSERT
-- Esta función SOLO crea visitas en ENTRADA, y SOLO actualiza en SALIDA
CREATE OR REPLACE FUNCTION sync_entradasalida_to_visitas_insert()
RETURNS TRIGGER AS $$
DECLARE
    fecha_parseada DATE;
    hora_parseada TIME;
    visita_activa_id INTEGER;
BEGIN
    -- Solo procesar si el RUT no es nulo y no está vacío
    IF NEW.rut IS NOT NULL AND NEW.rut != '' AND LENGTH(TRIM(NEW.rut)) > 0 THEN
        -- Extraer fecha y hora (con segundos)
        fecha_parseada := NEW.fecha::DATE;
        -- Asegurar que se preserven los segundos al convertir a TIME
        hora_parseada := (NEW.fecha::TIMESTAMP)::TIME;
        
        -- Buscar si ya existe una visita ACTIVA para este RUT en la fecha de HOY
        SELECT id INTO visita_activa_id
        FROM visitas 
        WHERE documento_visitante = NEW.rut 
          AND estado = 'activa'
          AND fecha_visita = fecha_parseada
        LIMIT 1;
        
        -- LÓGICA CORREGIDA:
        IF NEW.i_o = 'I' OR NEW.i_o = 'ENTRADA' THEN
            -- CASO 1: Es una ENTRADA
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
            END IF;
            
        ELSIF NEW.i_o = 'O' OR NEW.i_o = 'SALIDA' THEN
            -- CASO 2: Es una SALIDA
            -- Solo actualizar si EXISTE una visita activa
            IF visita_activa_id IS NOT NULL THEN
                UPDATE visitas 
                SET 
                    estado = 'completada',
                    hora_salida = hora_parseada,
                    observaciones = COALESCE(observaciones, '') || ' | Salida registrada: ' || NEW.fecha,
                    updated_at = NOW()
                WHERE id = visita_activa_id;
            ELSE
                -- Si no hay visita activa, crear una visita completada directamente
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
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- PASO 4: Nueva función CORREGIDA para sincronización de UPDATE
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
        
        -- Si hay un nuevo RUT o cambios en fecha/tipo, aplicar la misma lógica
        IF NEW.rut IS NOT NULL AND NEW.rut != '' AND LENGTH(TRIM(NEW.rut)) > 0 THEN
            fecha_parseada := NEW.fecha::DATE;
            -- Asegurar que se preserven los segundos al convertir a TIME
            hora_parseada := (NEW.fecha::TIMESTAMP)::TIME;
            
            -- Buscar visita activa
            SELECT id INTO visita_activa_id
            FROM visitas 
            WHERE documento_visitante = NEW.rut 
              AND estado = 'activa'
              AND fecha_visita = fecha_parseada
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
                END IF;
            ELSIF NEW.i_o = 'O' OR NEW.i_o = 'SALIDA' THEN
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
