-- =====================================================
-- LIMPIEZA DE VISITAS DUPLICADAS
-- Sistema de Control de Acceso V2
-- =====================================================
--
-- Este script elimina los registros duplicados de visitas
-- dejando solo un registro por visitante por día
--
-- Fecha: 2025-11-19
-- Objetivo: Limpiar datos antes de activar el nuevo trigger
-- =====================================================

-- PASO 1: Análisis de duplicados
SELECT 
    COUNT(*) as total_visitas,
    (SELECT COUNT(*) FROM (
        SELECT documento_visitante, fecha_visita, COUNT(*) as cantidad
        FROM visitas
        GROUP BY documento_visitante, fecha_visita
        HAVING COUNT(*) > 1
    ) duplicados) as total_duplicadas
FROM visitas;

-- PASO 2: Mostrar los duplicados antes de eliminar (para auditoría)
SELECT 
    documento_visitante as "RUT",
    fecha_visita as "Fecha",
    COUNT(*) as "Cantidad de registros",
    STRING_AGG(id::TEXT, ', ' ORDER BY id) as "IDs duplicados"
FROM visitas
GROUP BY documento_visitante, fecha_visita
HAVING COUNT(*) > 1
ORDER BY fecha_visita DESC, documento_visitante;

-- PASO 3: Crear tabla temporal con registros a conservar
-- Estrategia: Para cada visitante por día, conservar:
-- - Si hay una visita con hora_entrada Y hora_salida -> conservar esa
-- - Si no, conservar la más antigua con hora_entrada
-- - Si no hay con hora_entrada, conservar la más antigua
CREATE TEMP TABLE visitas_a_conservar AS
SELECT DISTINCT ON (documento_visitante, fecha_visita)
    id,
    documento_visitante,
    fecha_visita,
    hora_entrada,
    hora_salida,
    estado,
    CASE 
        WHEN hora_entrada IS NOT NULL AND hora_salida IS NOT NULL THEN 1
        WHEN hora_entrada IS NOT NULL THEN 2
        ELSE 3
    END as prioridad
FROM visitas
ORDER BY 
    documento_visitante, 
    fecha_visita,
    CASE 
        WHEN hora_entrada IS NOT NULL AND hora_salida IS NOT NULL THEN 1
        WHEN hora_entrada IS NOT NULL THEN 2
        ELSE 3
    END,
    created_at ASC;

-- PASO 4: Mostrar qué se va a conservar
SELECT 
    COUNT(*) as "Total a conservar",
    SUM(CASE WHEN prioridad = 1 THEN 1 ELSE 0 END) as "Completas (entrada+salida)",
    SUM(CASE WHEN prioridad = 2 THEN 1 ELSE 0 END) as "Solo con entrada",
    SUM(CASE WHEN prioridad = 3 THEN 1 ELSE 0 END) as "Otras"
FROM visitas_a_conservar;

-- PASO 5: Consolidar datos de registros duplicados en el registro a conservar
UPDATE visitas v
SET 
    hora_entrada = COALESCE(v.hora_entrada, dup.hora_entrada),
    hora_salida = COALESCE(v.hora_salida, dup.hora_salida),
    estado = CASE 
        WHEN COALESCE(v.hora_entrada, dup.hora_entrada) IS NOT NULL 
         AND COALESCE(v.hora_salida, dup.hora_salida) IS NOT NULL 
        THEN 'completada'
        WHEN COALESCE(v.hora_entrada, dup.hora_entrada) IS NOT NULL 
        THEN 'activa'
        ELSE v.estado
    END,
    observaciones = v.observaciones || 
        CASE WHEN dup.hora_entrada IS NOT NULL OR dup.hora_salida IS NOT NULL 
        THEN ' | Consolidado con datos de duplicados'
        ELSE ''
        END
FROM visitas_a_conservar vac
LEFT JOIN LATERAL (
    SELECT 
        MAX(hora_entrada) as hora_entrada,
        MAX(hora_salida) as hora_salida
    FROM visitas v2
    WHERE v2.documento_visitante = vac.documento_visitante
      AND v2.fecha_visita = vac.fecha_visita
      AND v2.id != vac.id
) dup ON true
WHERE v.id = vac.id
  AND (v.hora_entrada IS NULL OR v.hora_salida IS NULL)
  AND (dup.hora_entrada IS NOT NULL OR dup.hora_salida IS NOT NULL);

-- PASO 6: Crear tabla de auditoría antes de eliminar
CREATE TEMP TABLE visitas_eliminadas AS
SELECT 
    v.*,
    NOW() as fecha_eliminacion
FROM visitas v
WHERE NOT EXISTS (
    SELECT 1 FROM visitas_a_conservar vac
    WHERE vac.id = v.id
);

-- PASO 7: Mostrar qué se va a eliminar
SELECT 
    COUNT(*) as "Total a eliminar",
    COUNT(DISTINCT documento_visitante) as "Visitantes únicos afectados"
FROM visitas_eliminadas;

-- PASO 8: Eliminar duplicados
DELETE FROM visitas
WHERE NOT EXISTS (
    SELECT 1 FROM visitas_a_conservar vac
    WHERE vac.id = visitas.id
);

-- PASO 9: Verificar resultado
SELECT 
    (SELECT COUNT(*) FROM visitas) as total_visitas_final,
    (SELECT COUNT(*) FROM (
        SELECT documento_visitante, fecha_visita, COUNT(*) as cantidad
        FROM visitas
        GROUP BY documento_visitante, fecha_visita
        HAVING COUNT(*) > 1
    ) duplicados) as total_duplicadas_final,
    (SELECT COUNT(*) FROM visitas_eliminadas) as registros_eliminados;

-- PASO 10: Verificar integridad final
SELECT 
    documento_visitante as "RUT",
    fecha_visita as "Fecha",
    COUNT(*) as "Cantidad",
    CASE WHEN COUNT(*) > 1 THEN 'AÚN DUPLICADO' ELSE 'OK' END as "Estado"
FROM visitas
GROUP BY documento_visitante, fecha_visita
ORDER BY COUNT(*) DESC, fecha_visita DESC
LIMIT 20;
