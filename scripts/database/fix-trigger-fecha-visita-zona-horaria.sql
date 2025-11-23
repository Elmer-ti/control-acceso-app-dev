-- =====================================================
-- CORREGIR TRIGGER: FECHA_VISITA CON ZONA HORARIA CORRECTA
-- Sistema de Control de Acceso V2
-- =====================================================
-- 
-- PROBLEMA:
-- El trigger usa NEW.fecha::DATE que puede estar en UTC
-- y causa que fecha_visita sea del día anterior
--
-- SOLUCIÓN:
-- Usar la zona horaria de Chile (America/Santiago) para
-- calcular correctamente la fecha_visita
--
-- IMPORTANTE: 
-- - Este script debe ejecutarse en Supabase SQL Editor
-- - Hacer backup antes de ejecutar
--
-- =====================================================

-- =====================================================
-- PARTE 1: VERIFICAR TRIGGER ACTUAL
-- =====================================================

SELECT 
    'TRIGGER ACTUAL' as titulo,
    p.proname as funcion,
    pg_get_functiondef(p.oid) as definicion
FROM pg_proc p
WHERE p.proname LIKE '%sync_entradasalida%'
ORDER BY p.proname;

-- =====================================================
-- PARTE 2: CORREGIR FUNCIÓN DE INSERT
-- =====================================================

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
        -- CORRECCION: Convertir a zona horaria de Chile antes de extraer fecha y hora
        -- Si NEW.fecha es TIMESTAMPTZ, convertirlo a la zona horaria local de Chile
        -- Usar timezone() que convierte directamente a la zona especificada
        fecha_parseada := (timezone('America/Santiago', NEW.fecha))::DATE;
        hora_parseada := (timezone('America/Santiago', NEW.fecha))::TIME;
        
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
                    fecha_parseada,  -- FECHA CORREGIDA
                    hora_parseada,   -- HORA CORREGIDA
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
                        hora_salida = hora_parseada,  -- HORA CORREGIDA
                        observaciones = observaciones || ' | Salida registrada: ' || NEW.fecha,
                        updated_at = NOW()
                    WHERE id = visita_activa_id;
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
                        hora_salida = hora_parseada,  -- HORA CORREGIDA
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
                        fecha_parseada,  -- FECHA CORREGIDA
                        NULL,  -- No hay hora de entrada
                        hora_parseada,  -- HORA CORREGIDA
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

-- =====================================================
-- PARTE 3: CORREGIR FUNCIÓN DE UPDATE
-- =====================================================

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
            -- CORRECCION: Convertir a zona horaria de Chile antes de extraer fecha y hora
            -- Usar timezone() que convierte directamente a la zona especificada
            fecha_parseada := (timezone('America/Santiago', NEW.fecha))::DATE;
            hora_parseada := (timezone('America/Santiago', NEW.fecha))::TIME;
            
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
                        1, 'Visitante', NEW.rut, 'RUN', '', fecha_parseada,  -- FECHA CORREGIDA
                        hora_parseada, NULL, 'activa',  -- HORA CORREGIDA
                        'Entrada actualizada desde entradasalida - ID: ' || NEW.id,
                        NOW(), NOW()
                    );
                ELSE
                    -- Actualizar hora de entrada si es anterior
                    IF hora_entrada_existente IS NULL OR hora_parseada < hora_entrada_existente THEN
                        UPDATE visitas 
                        SET hora_entrada = hora_parseada,  -- HORA CORREGIDA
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
                            hora_salida = hora_parseada,  -- HORA CORREGIDA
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

-- =====================================================
-- PARTE 4: VERIFICAR QUE LOS TRIGGERS ESTÉN HABILITADOS
-- =====================================================

-- Verificar triggers
SELECT 
    'TRIGGERS ACTUALIZADOS' as titulo,
    t.tgname as trigger_name,
    CASE 
        WHEN t.tgenabled = 'O' THEN 'HABILITADO'
        WHEN t.tgenabled = 'D' THEN 'DESHABILITADO - ACTIVAR'
        ELSE t.tgenabled
    END as estado,
    p.proname as funcion_ejecutada
FROM pg_trigger t
JOIN pg_class c ON t.tgrelid = c.oid
JOIN pg_proc p ON t.tgfoid = p.oid
WHERE c.relname = 'entradasalida'
  AND t.tgname NOT LIKE 'RI_%'
  AND (t.tgname LIKE '%sync%' OR t.tgname LIKE '%visita%')
ORDER BY t.tgname;

-- Habilitar triggers si están deshabilitados
ALTER TABLE entradasalida ENABLE TRIGGER ALL;

-- =====================================================
-- PARTE 5: PROBAR CON UN REGISTRO DE PRUEBA
-- =====================================================

-- Verificar que la corrección funciona
-- Probar conversión usando timezone()
SELECT 
    'PRUEBA: Verificar conversion de zona horaria' as titulo,
    NOW() as ahora_utc,
    timezone('America/Santiago', NOW()) as ahora_chile,
    (timezone('America/Santiago', NOW()))::DATE as fecha_chile,
    (timezone('America/Santiago', NOW()))::TIME as hora_chile,
    CURRENT_DATE as fecha_actual;

-- =====================================================
-- FIN DEL SCRIPT
-- =====================================================

/*
NOTAS IMPORTANTES:

1. CORRECCIÓN APLICADA:
   - Los triggers ahora convierten la fecha a zona horaria de Chile (America/Santiago)
   - Esto asegura que fecha_visita sea correcta independientemente de cómo se guarde en entradasalida

2. FÓRMULA USADA:
   fecha_local := (NEW.fecha AT TIME ZONE 'UTC') AT TIME ZONE 'America/Santiago';
   
   Esto convierte:
   - Si NEW.fecha está en UTC, lo convierte a America/Santiago
   - Luego extrae DATE y TIME en la zona horaria correcta

3. PRÓXIMOS PASOS:
   - Ejecutar el script de corrección de datos existentes
   - Verificar que los nuevos registros tengan fecha_visita correcta
   - Monitorear que no haya más problemas de zona horaria

4. VERIFICACIÓN:
   - Los nuevos registros deberían tener fecha_visita = fecha local correcta
   - No debería haber más registros con fecha_visita del día anterior
*/

