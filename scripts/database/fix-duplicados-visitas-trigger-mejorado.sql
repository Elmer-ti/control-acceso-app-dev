-- =====================================================
-- FIX MEJORADO: Identificación de Residentes en Visitas
-- Sistema de Control de Acceso V2
-- =====================================================
-- 
-- Este script mejora el trigger para identificar correctamente
-- si quien ingresa es un residente o un visitante externo
-- 
-- MEJORAS:
-- - Busca en la tabla residentes por documento
-- - Si es residente: usa su nombre completo real
-- - Si NO es residente: marca como "Visitante"
-- - Agrega observación indicando si es residente
-- =====================================================

-- PASO 1: Crear función mejorada
CREATE OR REPLACE FUNCTION sync_entradasalida_to_visitas_simple()
RETURNS TRIGGER AS $$
DECLARE
    residente_record RECORD;
    nombre_completo TEXT;
    residente_id_val INTEGER;
    telefono_val VARCHAR(20);
    visita_existente RECORD;
    es_residente BOOLEAN;
    observacion_tipo TEXT;
BEGIN
    IF NEW.rut IS NOT NULL AND NEW.rut != '' AND LENGTH(TRIM(NEW.rut)) > 0 THEN
        
        -- Buscar visita activa existente
        SELECT id, estado, hora_entrada, hora_salida
        INTO visita_existente
        FROM visitas
        WHERE documento_visitante = TRIM(NEW.rut)
          AND fecha_visita = NEW.fecha::DATE
          AND estado IN ('activa', 'programada')
        ORDER BY created_at DESC
        LIMIT 1;
        
        IF NEW.i_o = 'ENTRADA' THEN
            IF visita_existente IS NULL THEN
                -- 🔍 BUSCAR SI ES RESIDENTE
                SELECT 
                    id, 
                    nombre, 
                    apellido_paterno, 
                    apellido_materno, 
                    telefono,
                    departamento
                INTO residente_record
                FROM residentes
                WHERE documento = TRIM(NEW.rut) 
                  AND estado = 'activo'
                LIMIT 1;
                
                -- Determinar si es residente
                es_residente := (residente_record IS NOT NULL);
                
                IF es_residente THEN
                    -- ✅ ES RESIDENTE: Usar su nombre real
                    nombre_completo := residente_record.nombre || ' ' || residente_record.apellido_paterno;
                    IF residente_record.apellido_materno IS NOT NULL AND residente_record.apellido_materno != '' THEN
                        nombre_completo := nombre_completo || ' ' || residente_record.apellido_materno;
                    END IF;
                    residente_id_val := residente_record.id;
                    telefono_val := COALESCE(residente_record.telefono, '');
                    observacion_tipo := 'RESIDENTE - Depto: ' || COALESCE(residente_record.departamento, 'N/A');
                ELSE
                    -- ❌ NO ES RESIDENTE: Marcar como visitante
                    nombre_completo := 'Visitante';
                    residente_id_val := 1;
                    telefono_val := '';
                    observacion_tipo := 'VISITANTE EXTERNO';
                END IF;
                
                -- CREAR nueva visita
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
                    NEW.fecha::DATE, 
                    NEW.fecha::TIME, 
                    NULL,
                    'activa',
                    observacion_tipo || ' | Sincronizado desde entradasalida ID: ' || NEW.id,
                    NOW(), 
                    NOW()
                );
            ELSE
                -- Ya existe visita activa, actualizar hora_entrada si es null
                IF visita_existente.hora_entrada IS NULL THEN
                    UPDATE visitas
                    SET hora_entrada = NEW.fecha::TIME,
                        observaciones = observaciones || ' | Hora entrada actualizada',
                        updated_at = NOW()
                    WHERE id = visita_existente.id;
                END IF;
            END IF;
            
        ELSIF NEW.i_o = 'SALIDA' THEN
            IF visita_existente IS NOT NULL THEN
                -- ACTUALIZAR con salida
                UPDATE visitas
                SET hora_salida = NEW.fecha::TIME,
                    estado = 'completada',
                    observaciones = observaciones || ' | Salida registrada',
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
SELECT '✅ Trigger mejorado aplicado exitosamente' as resultado;
SELECT '📊 Ahora identifica correctamente residentes vs visitantes' as detalle;
SELECT '👤 Residentes: Aparecerán con su nombre real' as info_residentes;
SELECT '🚶 Visitantes: Aparecerán como "Visitante"' as info_visitantes;
