-- =====================================================
-- LIMPIEZA: Registros Duplicados en Visitas
-- Sistema de Control de Acceso V2
-- =====================================================
-- 
-- Este script identifica y consolida registros duplicados
-- que ya existen en la tabla visitas.
-- 
-- IMPORTANTE: Ejecutar DESPUÉS de aplicar el fix del trigger
-- =====================================================

-- =====================================================
-- PARTE 1: DIAGNÓSTICO - Ver duplicados existentes
-- =====================================================

-- Ver cuántos duplicados hay
SELECT 
    'Diagnóstico de Duplicados' as titulo,
    COUNT(*) as total_grupos_duplicados,
    SUM(total_duplicados - 1) as registros_a_eliminar
FROM (
    SELECT 
        documento_visitante,
        fecha_visita,
        COUNT(*) as total_duplicados
    FROM visitas
    WHERE observaciones LIKE '%entradasalida%'
       OR observaciones LIKE '%Sincronizado%'
    GROUP BY documento_visitante, fecha_visita
    HAVING COUNT(*) > 1
) duplicados;

-- Ver detalles de los duplicados
SELECT 
    v.documento_visitante as RUT,
    v.fecha_visita as Fecha,
    v.id,
    v.hora_entrada,
    v.hora_salida,
    v.estado,
    v.created_at,
    v.observaciones
FROM visitas v
WHERE (documento_visitante, fecha_visita) IN (
    SELECT documento_visitante, fecha_visita
    FROM visitas
    WHERE observaciones LIKE '%entradasalida%'
       OR observaciones LIKE '%Sincronizado%'
    GROUP BY documento_visitante, fecha_visita
    HAVING COUNT(*) > 1
)
ORDER BY v.documento_visitante, v.fecha_visita, v.created_at
LIMIT 100;

-- =====================================================
-- PARTE 2: CONSOLIDACIÓN - Combinar duplicados
-- =====================================================

-- IMPORTANTE: Revisa los resultados del diagnóstico antes de ejecutar esto

DO $$
DECLARE
    grupo RECORD;
    registro_principal RECORD;
    hora_entrada_final TIME;
    hora_salida_final TIME;
    registros_procesados INT := 0;
    grupos_procesados INT := 0;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '=======================================================';
    RAISE NOTICE '🔄 Iniciando consolidación de duplicados...';
    RAISE NOTICE '=======================================================';
    RAISE NOTICE '';
    
    -- Recorrer cada grupo de duplicados
    FOR grupo IN (
        SELECT 
            documento_visitante,
            fecha_visita,
            COUNT(*) as total_duplicados
        FROM visitas
        WHERE observaciones LIKE '%entradasalida%'
           OR observaciones LIKE '%Sincronizado%'
        GROUP BY documento_visitante, fecha_visita
        HAVING COUNT(*) > 1
    ) LOOP
        grupos_procesados := grupos_procesados + 1;
        
        -- Obtener el primer registro (será el principal)
        SELECT * INTO registro_principal
        FROM visitas
        WHERE documento_visitante = grupo.documento_visitante
          AND fecha_visita = grupo.fecha_visita
          AND (observaciones LIKE '%entradasalida%' OR observaciones LIKE '%Sincronizado%')
        ORDER BY created_at ASC
        LIMIT 1;
        
        -- Determinar la hora de entrada y salida correctas
        -- (tomar el primer hora_entrada y el último hora_salida)
        SELECT 
            MIN(hora_entrada) FILTER (WHERE hora_entrada IS NOT NULL),
            MAX(hora_salida) FILTER (WHERE hora_salida IS NOT NULL)
        INTO hora_entrada_final, hora_salida_final
        FROM visitas
        WHERE documento_visitante = grupo.documento_visitante
          AND fecha_visita = grupo.fecha_visita;
        
        -- Actualizar el registro principal con las horas correctas
        UPDATE visitas
        SET 
            hora_entrada = COALESCE(hora_entrada_final, hora_entrada),
            hora_salida = COALESCE(hora_salida_final, hora_salida),
            estado = CASE 
                WHEN hora_salida_final IS NOT NULL THEN 'completada'
                ELSE 'activa'
            END,
            observaciones = observaciones || ' | Consolidado de ' || grupo.total_duplicados || ' registros',
            updated_at = NOW()
        WHERE id = registro_principal.id;
        
        -- Eliminar los duplicados (todos menos el principal)
        DELETE FROM visitas
        WHERE documento_visitante = grupo.documento_visitante
          AND fecha_visita = grupo.fecha_visita
          AND id != registro_principal.id
          AND (observaciones LIKE '%entradasalida%' OR observaciones LIKE '%Sincronizado%');
        
        GET DIAGNOSTICS registros_procesados = ROW_COUNT;
        
        RAISE NOTICE '✅ Consolidado: RUT % - Fecha % (eliminados % duplicados)',
            grupo.documento_visitante, 
            grupo.fecha_visita,
            registros_procesados;
    END LOOP;
    
    RAISE NOTICE '';
    RAISE NOTICE '=======================================================';
    RAISE NOTICE '✅ Consolidación completada';
    RAISE NOTICE '=======================================================';
    RAISE NOTICE '📊 Grupos procesados: %', grupos_procesados;
    RAISE NOTICE '';
END $$;

-- =====================================================
-- PARTE 3: VERIFICACIÓN - Confirmar que no hay duplicados
-- =====================================================

SELECT 
    'Verificación Post-Consolidación' as titulo,
    COUNT(*) as grupos_duplicados_restantes
FROM (
    SELECT 
        documento_visitante,
        fecha_visita,
        COUNT(*) as total
    FROM visitas
    WHERE observaciones LIKE '%entradasalida%'
       OR observaciones LIKE '%Sincronizado%'
    GROUP BY documento_visitante, fecha_visita
    HAVING COUNT(*) > 1
) duplicados_restantes;

-- Si este query retorna 0, ¡perfecto! No hay más duplicados

RAISE NOTICE '';
RAISE NOTICE '=======================================================';
RAISE NOTICE '🎉 Script de limpieza completado';
RAISE NOTICE '=======================================================';
RAISE NOTICE '';
RAISE NOTICE 'Verifica el resultado del query anterior:';
RAISE NOTICE '  - Si "grupos_duplicados_restantes" = 0: ¡Éxito total!';
RAISE NOTICE '  - Si hay algunos restantes, revisa manualmente';
RAISE NOTICE '';
