-- =====================================================
-- TRIGGER DE SINCRONIZACIÓN COMPLETO
-- Sistema de Control de Acceso V2
-- =====================================================

-- Este script crea un trigger que sincroniza AUTOMÁTICAMENTE
-- cada registro de entradasalida hacia visitas

-- PASO 1: Crear función de sincronización simple
CREATE OR REPLACE FUNCTION sync_entradasalida_to_visitas_simple()
RETURNS TRIGGER AS $$
BEGIN
    -- Solo procesar si el RUT no es nulo
    IF NEW.rut IS NOT NULL AND NEW.rut != '' AND LENGTH(TRIM(NEW.rut)) > 0 THEN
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
            1, 
            'Visitante', 
            NEW.rut, 
            'RUN',
            '', 
            NEW.fecha::DATE,
            -- ✅ CORREGIDO: Reconoce tanto 'I' como 'ENTRADA'
            CASE WHEN NEW.i_o = 'I' OR NEW.i_o = 'ENTRADA' THEN NEW.fecha::TIME ELSE NULL END,
            -- ✅ CORREGIDO: Reconoce tanto 'O' como 'SALIDA'
            CASE WHEN NEW.i_o = 'O' OR NEW.i_o = 'SALIDA' THEN NEW.fecha::TIME ELSE NULL END,
            CASE 
                WHEN NEW.i_o = 'I' OR NEW.i_o = 'ENTRADA' THEN 'activa'
                WHEN NEW.i_o = 'O' OR NEW.i_o = 'SALIDA' THEN 'completada'
                ELSE 'activa'
            END,
            'Sincronizado automáticamente desde entradasalida - ID: ' || NEW.id || ' - Tipo: ' || NEW.i_o || ' - Fecha original: ' || NEW.fecha,
            NOW(), 
            NOW()
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- PASO 2: Eliminar triggers existentes (si los hay)
DROP TRIGGER IF EXISTS tr_sync_entradasalida_simple ON entradasalida;
DROP TRIGGER IF EXISTS tr_sync_entradasalida_insert ON entradasalida;
DROP TRIGGER IF EXISTS tr_sync_entradasalida_update ON entradasalida;

-- PASO 3: Crear el trigger
CREATE TRIGGER tr_sync_entradasalida_simple
    AFTER INSERT ON entradasalida
    FOR EACH ROW
    EXECUTE FUNCTION sync_entradasalida_to_visitas_simple();

-- PASO 4: Comentarios y documentación
COMMENT ON FUNCTION sync_entradasalida_to_visitas_simple() IS 'Función para sincronizar automáticamente visitas cuando se inserta en entradasalida';
COMMENT ON TRIGGER tr_sync_entradasalida_simple ON entradasalida IS 'Trigger para sincronización automática de visitas';

-- PASO 5: Mensaje de confirmación
DO $$
BEGIN
    RAISE NOTICE '✅ Trigger de sincronización configurado exitosamente';
    RAISE NOTICE '📊 Ahora cada registro insertado en entradasalida se sincronizará automáticamente a visitas';
    RAISE NOTICE '🚀 La sincronización automática está activa';
END $$;

