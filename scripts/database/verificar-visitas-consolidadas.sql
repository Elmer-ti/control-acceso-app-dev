-- =====================================================
-- VERIFICAR VISITAS CONSOLIDADAS
-- Sistema de Control de Acceso V2
-- =====================================================
--
-- Este script verifica que no haya registros duplicados
-- después de la consolidación
--
-- =====================================================

-- Verificar duplicados por documento y fecha
SELECT 
    '⚠️ REGISTROS DUPLICADOS ENCONTRADOS' as tipo,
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
    ) as tipos,
    STRING_AGG(estado, ', ' ORDER BY created_at) as estados
FROM visitas
WHERE documento_visitante IS NOT NULL
  AND documento_visitante != ''
GROUP BY documento_visitante, fecha_visita
HAVING COUNT(*) > 1
ORDER BY total_registros DESC, documento_visitante, fecha_visita;

-- Mostrar casos problemáticos específicos
SELECT 
    '🔍 CASOS PROBLEMÁTICOS' as tipo,
    id,
    documento_visitante,
    fecha_visita,
    hora_entrada,
    hora_salida,
    estado,
    created_at
FROM visitas
WHERE documento_visitante IS NOT NULL
  AND documento_visitante != ''
  AND (
    -- Caso 1: Tiene salida pero no entrada
    (hora_entrada IS NULL AND hora_salida IS NOT NULL AND estado = 'completada')
    OR
    -- Caso 2: Tiene entrada pero no salida y está completada
    (hora_entrada IS NOT NULL AND hora_salida IS NULL AND estado = 'completada')
  )
ORDER BY fecha_visita DESC, created_at DESC;

-- Estadísticas generales
SELECT 
    '📊 ESTADÍSTICAS' as tipo,
    estadistica,
    valor
FROM (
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
        'Visitas solo con entrada (activas)',
        COUNT(*)::TEXT
    FROM visitas
    WHERE hora_entrada IS NOT NULL AND hora_salida IS NULL AND estado = 'activa'
    UNION ALL
    SELECT 
        'Visitas solo con salida (problemáticas)',
        COUNT(*)::TEXT
    FROM visitas
    WHERE hora_entrada IS NULL AND hora_salida IS NOT NULL
) stats
ORDER BY estadistica;




