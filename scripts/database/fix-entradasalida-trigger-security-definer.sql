-- =====================================================
-- SOLUCIÓN: Permitir inserciones externas en entradasalida
-- Modificar el trigger para usar SECURITY DEFINER
-- =====================================================

-- PASO 1: Recrear la función con SECURITY DEFINER
CREATE OR REPLACE FUNCTION sync_entradasalida_to_visitas_simple()
RETURNS TRIGGER 
SECURITY DEFINER  -- ← ESTO ES CRÍTICO: Permite que el trigger bypasee RLS
SET search_path = public
AS $$
DECLARE
    residente_record RECORD;
    nombre_completo TEXT;
    residente_id_val INTEGER;
    telefono_val VARCHAR(20);
BEGIN
    -- Solo procesar si el RUT no es nulo
    IF NEW.rut IS NOT NULL AND NEW.rut != '' AND LENGTH(TRIM(NEW.rut)) > 0 THEN
        -- Buscar si el RUT pertenece a un residente
        SELECT id, nombre, apellido_paterno, apellido_materno, telefono
        INTO residente_record
        FROM residentes
        WHERE documento = TRIM(NEW.rut)
        AND estado = 'activo'
        LIMIT 1;
        
        -- Si es un residente, usar su información
        IF residente_record IS NOT NULL THEN
            -- Construir nombre completo del residente
            nombre_completo := residente_record.nombre || ' ' || residente_record.apellido_paterno;
            IF residente_record.apellido_materno IS NOT NULL AND residente_record.apellido_materno != '' THEN
                nombre_completo := nombre_completo || ' ' || residente_record.apellido_materno;
            END IF;
            
            residente_id_val := residente_record.id;
            telefono_val := COALESCE(residente_record.telefono, '');
        ELSE
            -- Si no es residente, usar valores por defecto
            nombre_completo := 'Visitante';
            residente_id_val := 1; -- ID temporal para visitantes
            telefono_val := '';
        END IF;
        
        -- Insertar visita para CADA registro de entradasalida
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
            CASE WHEN NEW.i_o IN ('I', 'ENTRADA') THEN NEW.fecha::TIME ELSE NULL END,
            CASE WHEN NEW.i_o IN ('O', 'SALIDA') THEN NEW.fecha::TIME ELSE NULL END,
            CASE 
                WHEN NEW.i_o IN ('I', 'ENTRADA') THEN 'activa'
                WHEN NEW.i_o IN ('O', 'SALIDA') THEN 'completada'
                ELSE 'activa'
            END,
            CASE 
                WHEN residente_record IS NOT NULL THEN 
                    'Residente - Sincronizado automáticamente desde entradasalida - ID: ' || NEW.id || ' - Tipo: ' || NEW.i_o || ' - Fecha original: ' || NEW.fecha
                ELSE 
                    'Sincronizado automáticamente desde entradasalida - ID: ' || NEW.id || ' - Tipo: ' || NEW.i_o || ' - Fecha original: ' || NEW.fecha
            END,
            NOW(), 
            NOW()
        );
    END IF;
    
    RETURN NEW;
EXCEPTION
    WHEN OTHERS THEN
        -- Log del error pero no fallar la inserción en entradasalida
        RAISE WARNING 'Error en sync_entradasalida_to_visitas_simple: %', SQLERRM;
        RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- PASO 2: Recrear el trigger (por si acaso)
DROP TRIGGER IF EXISTS tr_sync_entradasalida_simple ON entradasalida;

CREATE TRIGGER tr_sync_entradasalida_simple
    AFTER INSERT ON entradasalida
    FOR EACH ROW
    EXECUTE FUNCTION sync_entradasalida_to_visitas_simple();

-- PASO 3: Verificación
SELECT 
    p.proname as funcion,
    p.prosecdef as tiene_security_definer
FROM pg_proc p
WHERE p.proname = 'sync_entradasalida_to_visitas_simple';

-- PASO 4: Mensaje de confirmación
DO $$
BEGIN
    RAISE NOTICE '✅ Trigger actualizado con SECURITY DEFINER';
    RAISE NOTICE '📊 Ahora las inserciones externas en entradasalida deberían funcionar';
    RAISE NOTICE '🔒 El trigger puede insertar en visitas incluso con RLS habilitado';
END $$;
