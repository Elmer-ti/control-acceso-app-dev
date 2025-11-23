-- =====================================================
-- CORRECCIÓN: Horas Intercambiadas en Visitas
-- Sistema de Control de Acceso V2
-- =====================================================
--
-- Este script corrige las visitas donde las horas están intercambiadas
-- o donde hay problemas de orden temporal
--
-- =====================================================

-- PASO 1: Identificar visitas con problemas
SELECT 
    COUNT(*) as "Total con problemas",
    SUM(CASE WHEN hora_entrada IS NOT NULL AND hora_salida IS NOT NULL AND hora_salida < hora_entrada THEN 1 ELSE 0 END) as "Salida antes que entrada",
    SUM(CASE WHEN hora_entrada IS NULL AND hora_salida IS NOT NULL THEN 1 ELSE 0 END) as "Solo salida sin entrada"
FROM visitas
WHERE (hora_entrada IS NOT NULL AND hora_salida IS NOT NULL AND hora_salida < hora_entrada)
   OR (hora_entrada IS NULL AND hora_salida IS NOT NULL);

-- PASO 2: Corregir visitas donde hora_salida < hora_entrada
-- Buscar en entradasalida las horas correctas y corregir
UPDATE visitas v
SET 
    hora_entrada = COALESCE(
        (SELECT es.fecha::TIME 
         FROM entradasalida es 
         WHERE es.rut = v.documento_visitante 
           AND es.fecha::DATE = v.fecha_visita
           AND (es.i_o = 'I' OR es.i_o = 'ENTRADA')
         ORDER BY es.fecha ASC
         LIMIT 1),
        v.hora_entrada
    ),
    hora_salida = COALESCE(
        (SELECT es.fecha::TIME 
         FROM entradasalida es 
         WHERE es.rut = v.documento_visitante 
           AND es.fecha::DATE = v.fecha_visita
           AND (es.i_o = 'O' OR es.i_o = 'SALIDA')
         ORDER BY es.fecha ASC
         LIMIT 1),
        v.hora_salida
    ),
    observaciones = v.observaciones || ' | Horas corregidas automáticamente',
    updated_at = NOW()
WHERE (v.hora_entrada IS NOT NULL AND v.hora_salida IS NOT NULL AND v.hora_salida < v.hora_entrada)
   OR (v.hora_entrada IS NULL AND v.hora_salida IS NOT NULL);

-- PASO 3: Corregir visitas donde solo hay salida sin entrada
-- Buscar la entrada correspondiente en entradasalida
UPDATE visitas v
SET 
    hora_entrada = (
        SELECT es.fecha::TIME 
        FROM entradasalida es 
        WHERE es.rut = v.documento_visitante 
          AND es.fecha::DATE = v.fecha_visita
          AND (es.i_o = 'I' OR es.i_o = 'ENTRADA')
        ORDER BY es.fecha ASC
        LIMIT 1
    ),
    observaciones = v.observaciones || ' | Hora de entrada recuperada desde entradasalida',
    updated_at = NOW()
WHERE v.hora_entrada IS NULL 
  AND v.hora_salida IS NOT NULL
  AND EXISTS (
      SELECT 1 FROM entradasalida es 
      WHERE es.rut = v.documento_visitante 
        AND es.fecha::DATE = v.fecha_visita
        AND (es.i_o = 'I' OR es.i_o = 'ENTRADA')
  );

-- PASO 4: Intercambiar horas si están claramente invertidas
-- (solo si la diferencia es muy grande, probablemente están invertidas)
UPDATE visitas
SET 
    hora_entrada = hora_salida,
    hora_salida = hora_entrada,
    observaciones = observaciones || ' | Horas intercambiadas (corregido automáticamente)',
    updated_at = NOW()
WHERE hora_entrada IS NOT NULL 
  AND hora_salida IS NOT NULL
  AND hora_salida < hora_entrada
  AND (hora_entrada - hora_salida) > INTERVAL '12 hours';  -- Si la diferencia es > 12 horas, probablemente están invertidas

-- PASO 5: Verificar resultado
SELECT 
    COUNT(*) as "Total visitas",
    SUM(CASE WHEN hora_entrada IS NOT NULL AND hora_salida IS NOT NULL AND hora_salida < hora_entrada THEN 1 ELSE 0 END) as "Aún con problemas",
    SUM(CASE WHEN hora_entrada IS NOT NULL AND hora_salida IS NOT NULL AND hora_salida >= hora_entrada THEN 1 ELSE 0 END) as "Horas correctas",
    SUM(CASE WHEN hora_entrada IS NULL AND hora_salida IS NOT NULL THEN 1 ELSE 0 END) as "Solo salida sin entrada"
FROM visitas
WHERE hora_entrada IS NOT NULL OR hora_salida IS NOT NULL;

-- PASO 6: Mostrar ejemplos de visitas corregidas
SELECT 
    id,
    documento_visitante as "RUT",
    fecha_visita as "Fecha",
    hora_entrada as "Hora Entrada",
    hora_salida as "Hora Salida",
    estado,
    CASE 
        WHEN hora_entrada IS NOT NULL AND hora_salida IS NOT NULL AND hora_salida >= hora_entrada 
        THEN '✅ Correcto'
        ELSE '❌ Aún con problema'
    END as "Estado"
FROM visitas
WHERE hora_entrada IS NOT NULL OR hora_salida IS NOT NULL
ORDER BY fecha_visita DESC, documento_visitante
LIMIT 20;






