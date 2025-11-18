-- =====================================================
-- CORRECCIÓN DE HORA_ENTRADA EN VISITAS EXISTENTES
-- Sistema de Control de Acceso V2
-- =====================================================
-- Este script corrige las visitas existentes que tienen hora_salida
-- pero no tienen hora_entrada debido al bug del trigger anterior

-- PASO 1: Mostrar estadísticas antes de la corrección
DO $$
DECLARE
    visitas_sin_hora_entrada INTEGER;
    visitas_con_hora_salida_sin_entrada INTEGER;
BEGIN
    SELECT COUNT(*) INTO visitas_sin_hora_entrada
    FROM visitas
    WHERE hora_entrada IS NULL;
    
    SELECT COUNT(*) INTO visitas_con_hora_salida_sin_entrada
    FROM visitas
    WHERE hora_entrada IS NULL AND hora_salida IS NOT NULL;
    
    RAISE NOTICE '📊 Estadísticas ANTES de la corrección:';
    RAISE NOTICE '   - Visitas sin hora_entrada: %', visitas_sin_hora_entrada;
    RAISE NOTICE '   - Visitas con hora_salida pero sin hora_entrada: %', visitas_con_hora_salida_sin_entrada;
END $$;

-- PASO 2: Corregir visitas que tienen hora_salida pero no hora_entrada
-- Esto ocurre porque el registro en entradasalida era de tipo 'O' (salida)
-- pero debería haber guardado la hora en hora_entrada en lugar de hora_salida
WITH visitas_corregidas AS (
    UPDATE visitas
    SET 
        hora_entrada = hora_salida,
        hora_salida = NULL,
        estado = 'activa',
        observaciones = observaciones || ' | CORREGIDO: hora movida de salida a entrada',
        updated_at = NOW()
    WHERE hora_entrada IS NULL 
      AND hora_salida IS NOT NULL
      AND observaciones LIKE '%entradasalida%'
      AND (observaciones LIKE '%Tipo: O%' OR observaciones LIKE '%i_o = ''O''%')
    RETURNING id
)
SELECT COUNT(*) AS visitas_corregidas FROM visitas_corregidas;

-- PASO 3: Actualizar visitas desde entradasalida donde hora_entrada es NULL
-- pero existe el registro de entrada en entradasalida
WITH visitas_actualizadas AS (
    UPDATE visitas v
    SET 
        hora_entrada = es.fecha::TIME,
        observaciones = v.observaciones || ' | Hora entrada recuperada desde entradasalida',
        updated_at = NOW()
    FROM entradasalida es
    WHERE v.documento_visitante = es.rut
      AND v.hora_entrada IS NULL
      AND (es.i_o = 'I' OR es.i_o = 'ENTRADA')
      AND es.fecha::DATE = v.fecha_visita
    RETURNING v.id
)
SELECT COUNT(*) AS visitas_actualizadas_desde_entradasalida FROM visitas_actualizadas;

-- PASO 4: Mostrar estadísticas después de la corrección
DO $$
DECLARE
    visitas_sin_hora_entrada INTEGER;
    visitas_con_hora_salida_sin_entrada INTEGER;
    visitas_corregidas_total INTEGER;
BEGIN
    SELECT COUNT(*) INTO visitas_sin_hora_entrada
    FROM visitas
    WHERE hora_entrada IS NULL;
    
    SELECT COUNT(*) INTO visitas_con_hora_salida_sin_entrada
    FROM visitas
    WHERE hora_entrada IS NULL AND hora_salida IS NOT NULL;
    
    RAISE NOTICE '✅ Estadísticas DESPUÉS de la corrección:';
    RAISE NOTICE '   - Visitas sin hora_entrada: %', visitas_sin_hora_entrada;
    RAISE NOTICE '   - Visitas con hora_salida pero sin hora_entrada: %', visitas_con_hora_salida_sin_entrada;
    RAISE NOTICE '';
    RAISE NOTICE '🎉 Corrección completada exitosamente!';
END $$;

-- PASO 5: Vista para verificar visitas problemáticas
CREATE OR REPLACE VIEW vista_visitas_sin_hora_entrada AS
SELECT 
    id,
    nombre_visitante,
    documento_visitante,
    fecha_visita,
    hora_entrada,
    hora_salida,
    estado,
    observaciones,
    created_at
FROM visitas
WHERE hora_entrada IS NULL
ORDER BY created_at DESC;

COMMENT ON VIEW vista_visitas_sin_hora_entrada IS 'Vista para monitorear visitas que no tienen hora_entrada registrada';

-- Mensaje final
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '📝 Puedes verificar visitas sin hora_entrada con:';
    RAISE NOTICE '   SELECT * FROM vista_visitas_sin_hora_entrada;';
END $$;

