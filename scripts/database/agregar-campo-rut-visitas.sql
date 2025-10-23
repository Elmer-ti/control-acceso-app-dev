-- =====================================================
-- Script para agregar campo rut a la tabla visitas
-- Sistema de Control de Acceso V2
-- =====================================================

-- Este script agrega el campo "rut" a la tabla visitas y migra los datos existentes

-- PASO 1: Verificar estructura actual de visitas
SELECT 
    'Estructura actual de visitas' as verificacion,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'visitas' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- PASO 2: Agregar campo rut a la tabla visitas
ALTER TABLE visitas 
ADD COLUMN IF NOT EXISTS rut VARCHAR(20);

-- PASO 3: Crear índice para el campo rut
CREATE INDEX IF NOT EXISTS idx_visitas_rut ON visitas(rut);

-- PASO 4: Migrar datos de documento_visitante a rut
UPDATE visitas 
SET rut = documento_visitante 
WHERE documento_visitante IS NOT NULL 
AND documento_visitante != ''
AND (rut IS NULL OR rut = '');

-- PASO 5: Verificar migración
SELECT 
    'Verificación de migración' as verificacion,
    COUNT(*) as total_visitas,
    COUNT(CASE WHEN rut IS NOT NULL AND rut != '' THEN 1 END) as visitas_con_rut,
    COUNT(CASE WHEN documento_visitante IS NOT NULL AND documento_visitante != '' THEN 1 END) as visitas_con_documento,
    COUNT(CASE WHEN rut = documento_visitante THEN 1 END) as visitas_migradas_correctamente
FROM visitas;

-- PASO 6: Mostrar muestra de datos migrados
SELECT 
    'Muestra de datos migrados' as verificacion,
    id,
    nombre_visitante,
    documento_visitante,
    rut,
    estado,
    observaciones
FROM visitas 
WHERE rut IS NOT NULL 
AND rut != ''
ORDER BY id DESC
LIMIT 5;

-- PASO 7: Verificar estructura final
SELECT 
    'Estructura final de visitas' as verificacion,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'visitas' 
AND table_schema = 'public'
AND column_name = 'rut';

-- PASO 8: Crear función para sincronización con campo rut
CREATE OR REPLACE FUNCTION sincronizar_visitas_con_rut()
RETURNS INTEGER AS $$
DECLARE
    visitas_creadas INTEGER := 0;
BEGIN
    -- Insertar nuevas visitas desde entradasalida
    INSERT INTO visitas (
        residente_id, nombre_visitante, documento_visitante, rut, tipo_documento,
        telefono_visitante, fecha_visita, hora_entrada, estado, observaciones,
        created_at, updated_at
    )
    SELECT DISTINCT
        1, 'Visitante', es.rut, es.rut, 'RUN',
        '', es.fecha::date, es.fecha::time, 
        CASE WHEN es.i_o = 'I' OR es.i_o = 'ENTRADA' THEN 'activa' ELSE 'completada' END,
        'Sincronizado desde entradasalida - ID: ' || es.id || ' - Tipo: ' || es.i_o,
        NOW(), NOW()
    FROM entradasalida es
    WHERE es.rut IS NOT NULL 
      AND es.rut != ''
      AND NOT EXISTS (
        SELECT 1 FROM visitas v WHERE v.rut = es.rut
      );
    
    GET DIAGNOSTICS visitas_creadas = ROW_COUNT;
    
    RETURN visitas_creadas;
END;
$$ LANGUAGE plpgsql;

-- PASO 9: Crear trigger para sincronización automática con campo rut
CREATE OR REPLACE FUNCTION trigger_sincronizar_visita_con_rut()
RETURNS TRIGGER AS $$
BEGIN
    -- Solo procesar si el RUT no es nulo y no existe en visitas
    IF NEW.rut IS NOT NULL AND NEW.rut != '' AND LENGTH(TRIM(NEW.rut)) > 0 THEN
        INSERT INTO visitas (
            residente_id, nombre_visitante, documento_visitante, rut, tipo_documento,
            telefono_visitante, fecha_visita, hora_entrada, estado, observaciones,
            created_at, updated_at
        )
        SELECT 
            1, 'Visitante', NEW.rut, NEW.rut, 'RUN',
            '', NEW.fecha::date, NEW.fecha::time, 
            CASE WHEN NEW.i_o = 'I' OR NEW.i_o = 'ENTRADA' THEN 'activa' ELSE 'completada' END,
            'Sincronizado desde entradasalida - ID: ' || NEW.id || ' - Tipo: ' || NEW.i_o,
            NOW(), NOW()
        WHERE NOT EXISTS (
            SELECT 1 FROM visitas v WHERE v.rut = NEW.rut
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Crear el trigger
DROP TRIGGER IF EXISTS tr_sincronizar_visita_con_rut ON entradasalida;
CREATE TRIGGER tr_sincronizar_visita_con_rut
    AFTER INSERT ON entradasalida
    FOR EACH ROW
    EXECUTE FUNCTION trigger_sincronizar_visita_con_rut();

-- PASO 10: Ejecutar sincronización con campo rut
SELECT sincronizar_visitas_con_rut() as visitas_creadas_con_rut;

-- PASO 11: Verificar sincronización final
SELECT 
    'Verificación final' as verificacion,
    (SELECT COUNT(*) FROM entradasalida WHERE rut IS NOT NULL AND rut != '') as ruts_entradasalida,
    (SELECT COUNT(*) FROM visitas WHERE rut IS NOT NULL AND rut != '') as visitas_con_rut,
    (SELECT COUNT(*) FROM visitas WHERE rut IN (SELECT DISTINCT rut FROM entradasalida WHERE rut IS NOT NULL AND rut != '')) as visitas_sincronizadas,
    CASE 
        WHEN (SELECT COUNT(*) FROM entradasalida WHERE rut IS NOT NULL AND rut != '') > 0 THEN
            ROUND(
                (SELECT COUNT(*) FROM visitas WHERE rut IN (SELECT DISTINCT rut FROM entradasalida WHERE rut IS NOT NULL AND rut != ''))::NUMERIC / 
                (SELECT COUNT(DISTINCT rut) FROM entradasalida WHERE rut IS NOT NULL AND rut != '')::NUMERIC * 100, 
                2
            )
        ELSE 0
    END as porcentaje_sincronizacion;

-- Comentarios finales
COMMENT ON COLUMN visitas.rut IS 'Campo RUT del visitante, sincronizado desde entradasalida';
COMMENT ON FUNCTION sincronizar_visitas_con_rut() IS 'Función para sincronizar visitas con campo rut desde entradasalida';
COMMENT ON FUNCTION trigger_sincronizar_visita_con_rut() IS 'Trigger que sincroniza automáticamente visitas con campo rut desde entradasalida';
