-- =====================================================
-- CONSOLIDAR VISITAS DUPLICADAS
-- Sistema de Control de Acceso V2
-- =====================================================
--
-- Este script consolida registros duplicados de visitas
-- donde un registro tiene la entrada y otro tiene la salida
-- para el mismo visitante en la misma fecha
--
-- Fecha: 2025-11-19
-- Objetivo: Consolidar registros duplicados existentes
-- =====================================================

-- PASO 1: Identificar registros duplicados que necesitan consolidación
-- Buscar casos donde hay:
-- - Un registro con hora_entrada pero sin hora_salida (estado activa)
-- - Otro registro con hora_salida pero sin hora_entrada (estado completada)
-- Para el mismo documento_visitante y fecha_visita

DO $$
DECLARE
    registro RECORD;
    visita_entrada_id INTEGER;
    visita_salida_id INTEGER;
    visitas_consolidadas INTEGER := 0;
    visitas_eliminadas INTEGER := 0;
    hora_salida_consolidar TIME;
    observaciones_consolidar TEXT;
    observaciones_entrada TEXT;
BEGIN
    RAISE NOTICE '🔍 Buscando registros duplicados para consolidar...';
    
    -- Iterar sobre grupos de visitas duplicadas
    FOR registro IN
        SELECT 
            documento_visitante,
            fecha_visita,
            COUNT(*) as total_registros,
            COUNT(CASE WHEN hora_entrada IS NOT NULL AND hora_salida IS NULL AND estado = 'activa' THEN 1 END) as con_entrada,
            COUNT(CASE WHEN hora_entrada IS NULL AND hora_salida IS NOT NULL AND estado = 'completada' THEN 1 END) as con_salida
        FROM visitas
        WHERE documento_visitante IS NOT NULL
          AND documento_visitante != ''
        GROUP BY documento_visitante, fecha_visita
        HAVING COUNT(*) > 1
          AND COUNT(CASE WHEN hora_entrada IS NOT NULL AND hora_salida IS NULL AND estado = 'activa' THEN 1 END) > 0
          AND COUNT(CASE WHEN hora_entrada IS NULL AND hora_salida IS NOT NULL AND estado = 'completada' THEN 1 END) > 0
    LOOP
        RAISE NOTICE '📋 Procesando: Documento % - Fecha %', registro.documento_visitante, registro.fecha_visita;
        
        -- Obtener ID del registro con entrada
        SELECT id INTO visita_entrada_id
        FROM visitas
        WHERE documento_visitante = registro.documento_visitante
          AND fecha_visita = registro.fecha_visita
          AND hora_entrada IS NOT NULL
          AND hora_salida IS NULL
          AND estado = 'activa'
        ORDER BY created_at ASC
        LIMIT 1;
        
        -- Obtener ID del registro con salida
        SELECT id INTO visita_salida_id
        FROM visitas
        WHERE documento_visitante = registro.documento_visitante
          AND fecha_visita = registro.fecha_visita
          AND hora_entrada IS NULL
          AND hora_salida IS NOT NULL
          AND estado = 'completada'
        ORDER BY created_at ASC
        LIMIT 1;
        
        -- Si encontramos ambos registros, consolidarlos
        IF visita_entrada_id IS NOT NULL AND visita_salida_id IS NOT NULL THEN
            -- Obtener la hora de salida del registro de salida
            SELECT hora_salida, observaciones 
            INTO hora_salida_consolidar, observaciones_consolidar
            FROM visitas
            WHERE id = visita_salida_id;
            
            SELECT observaciones
            INTO observaciones_entrada
            FROM visitas
            WHERE id = visita_entrada_id;
            
            -- Actualizar el registro de entrada con la hora de salida
            UPDATE visitas
            SET 
                hora_salida = hora_salida_consolidar,
                estado = 'completada',
                observaciones = COALESCE(observaciones_entrada, '') || 
                    CASE 
                        WHEN observaciones_consolidar IS NOT NULL AND observaciones_consolidar != '' 
                        THEN ' | Consolidado: ' || observaciones_consolidar
                        ELSE ' | Consolidado desde registro duplicado'
                    END,
                updated_at = NOW()
            WHERE id = visita_entrada_id;
            
            -- Eliminar el registro duplicado de salida
            DELETE FROM visitas
            WHERE id = visita_salida_id;
            
            visitas_consolidadas := visitas_consolidadas + 1;
            visitas_eliminadas := visitas_eliminadas + 1;
            
            RAISE NOTICE '   ✅ Consolidado: Registro % (entrada) + Registro % (salida) → Registro % actualizado', 
                visita_entrada_id, visita_salida_id, visita_entrada_id;
        END IF;
    END LOOP;
    
    RAISE NOTICE '';
    RAISE NOTICE '📊 Resumen de consolidación:';
    RAISE NOTICE '   ✅ Visitas consolidadas: %', visitas_consolidadas;
    RAISE NOTICE '   🗑️  Registros duplicados eliminados: %', visitas_eliminadas;
END $$;

-- PASO 2: Verificar que no queden duplicados
SELECT 
    documento_visitante,
    fecha_visita,
    COUNT(*) as total_registros,
    STRING_AGG(id::TEXT, ', ' ORDER BY created_at) as ids,
    STRING_AGG(
        CASE 
            WHEN hora_entrada IS NOT NULL AND hora_salida IS NULL THEN 'entrada'
            WHEN hora_entrada IS NULL AND hora_salida IS NOT NULL THEN 'salida'
            WHEN hora_entrada IS NOT NULL AND hora_salida IS NOT NULL THEN 'completa'
            ELSE 'sin_horas'
        END, 
        ', ' 
        ORDER BY created_at
    ) as tipos
FROM visitas
WHERE documento_visitante IS NOT NULL
  AND documento_visitante != ''
GROUP BY documento_visitante, fecha_visita
HAVING COUNT(*) > 1
ORDER BY total_registros DESC, documento_visitante, fecha_visita;

-- PASO 3: Mostrar estadísticas finales
SELECT 
    'Total visitas' as estadistica,
    COUNT(*)::TEXT as valor
FROM visitas
UNION ALL
SELECT 
    'Visitas activas',
    COUNT(*)::TEXT
FROM visitas
WHERE estado = 'activa'
UNION ALL
SELECT 
    'Visitas completadas',
    COUNT(*)::TEXT
FROM visitas
WHERE estado = 'completada'
UNION ALL
SELECT 
    'Visitas con entrada y salida',
    COUNT(*)::TEXT
FROM visitas
WHERE hora_entrada IS NOT NULL AND hora_salida IS NOT NULL
UNION ALL
SELECT 
    'Visitas solo con entrada',
    COUNT(*)::TEXT
FROM visitas
WHERE hora_entrada IS NOT NULL AND hora_salida IS NULL
UNION ALL
SELECT 
    'Visitas solo con salida',
    COUNT(*)::TEXT
FROM visitas
WHERE hora_entrada IS NULL AND hora_salida IS NOT NULL;

