-- =====================================================
-- DIAGNÓSTICO Y CORRECCIÓN: Heatmap - Entradasalida
-- Sistema de Control de Acceso V2
-- =====================================================
-- 
-- Este script diagnostica y corrige problemas con el heatmap
-- relacionados con la tabla entradasalida
-- =====================================================

-- =====================================================
-- PARTE 1: DIAGNÓSTICO - Verificar datos de entradasalida
-- =====================================================

SELECT 
    'DIAGNÓSTICO ENTRADASALIDA' as "Sección",
    COUNT(*) as "Total registros",
    COUNT(CASE WHEN i_o = 'I' OR i_o = 'ENTRADA' THEN 1 END) as "Solo entradas",
    COUNT(CASE WHEN i_o = 'O' OR i_o = 'SALIDA' THEN 1 END) as "Solo salidas",
    COUNT(CASE WHEN i_o IS NULL OR i_o = '' THEN 1 END) as "Sin tipo",
    COUNT(CASE WHEN fecha >= (NOW() - INTERVAL '7 days') THEN 1 END) as "Últimos 7 días",
    COUNT(CASE WHEN fecha >= (NOW() - INTERVAL '7 days') AND (i_o = 'I' OR i_o = 'ENTRADA') THEN 1 END) as "Entradas últimos 7 días"
FROM entradasalida;

-- =====================================================
-- PARTE 2: Verificar distribución por día y hora
-- =====================================================

SELECT 
    DATE(fecha) as "Fecha",
    EXTRACT(DOW FROM fecha) as "Día semana (0=Dom, 1=Lun...)",
    EXTRACT(HOUR FROM fecha) as "Hora",
    i_o as "Tipo",
    COUNT(*) as "Cantidad"
FROM entradasalida
WHERE fecha >= (NOW() - INTERVAL '7 days')
GROUP BY DATE(fecha), EXTRACT(DOW FROM fecha), EXTRACT(HOUR FROM fecha), i_o
ORDER BY DATE(fecha) DESC, EXTRACT(HOUR FROM fecha), i_o;

-- =====================================================
-- PARTE 3: Verificar registros problemáticos
-- =====================================================

-- Registros sin RUT
SELECT 
    'Registros sin RUT' as "Problema",
    COUNT(*) as "Cantidad"
FROM entradasalida
WHERE fecha >= (NOW() - INTERVAL '7 days')
  AND (rut IS NULL OR rut = '' OR LENGTH(TRIM(rut)) = 0);

-- Registros con tipo de entrada/salida inválido
SELECT 
    'Tipos inválidos' as "Problema",
    i_o as "Tipo actual",
    COUNT(*) as "Cantidad"
FROM entradasalida
WHERE fecha >= (NOW() - INTERVAL '7 days')
  AND i_o IS NOT NULL
  AND i_o NOT IN ('I', 'O', 'ENTRADA', 'SALIDA')
GROUP BY i_o;

-- =====================================================
-- PARTE 4: Comparar con visitas sincronizadas
-- =====================================================

-- Verificar cuántos registros de entradasalida están sincronizados en visitas
SELECT 
    'ENTRADASALIDA vs VISITAS' as "Comparación",
    (SELECT COUNT(DISTINCT es.id)
     FROM entradasalida es
     WHERE es.fecha >= (NOW() - INTERVAL '7 days')
       AND (es.i_o = 'I' OR es.i_o = 'ENTRADA')
       AND es.rut IS NOT NULL
       AND es.rut != ''
       AND LENGTH(TRIM(es.rut)) > 0) as "Total entradas entradasalida",
    (SELECT COUNT(DISTINCT v.id)
     FROM visitas v
     WHERE v.fecha_visita >= (NOW() - INTERVAL '7 days')::DATE
       AND v.observaciones LIKE '%entradasalida%') as "Visitas sincronizadas",
    (SELECT COUNT(DISTINCT es.id)
     FROM entradasalida es
     WHERE es.fecha >= (NOW() - INTERVAL '7 days')
       AND (es.i_o = 'I' OR es.i_o = 'ENTRADA')
       AND es.rut IS NOT NULL
       AND es.rut != ''
       AND LENGTH(TRIM(es.rut)) > 0
       AND NOT EXISTS (
           SELECT 1 
           FROM visitas v
           WHERE v.documento_visitante = es.rut
             AND v.fecha_visita = DATE(es.fecha)
             AND (v.observaciones LIKE '%entradasalida%' 
                  OR v.observaciones LIKE '%Sincronizado%'
                  OR v.observaciones LIKE '%sincronizado%')
       )) as "Entradasalida NO sincronizadas";

-- =====================================================
-- PARTE 5: Verificar datos que deberían aparecer en el heatmap
-- =====================================================

-- Entradas de entradasalida que NO están sincronizadas (deberían aparecer)
SELECT 
    DATE(es.fecha) as "Fecha",
    EXTRACT(DOW FROM es.fecha) as "Día semana",
    EXTRACT(HOUR FROM es.fecha) as "Hora",
    es.rut as "RUT",
    es.i_o as "Tipo",
    es.fecha as "Timestamp completo"
FROM entradasalida es
WHERE es.fecha >= (NOW() - INTERVAL '7 days')
  AND (es.i_o = 'I' OR es.i_o = 'ENTRADA')
  AND es.rut IS NOT NULL
  AND es.rut != ''
  AND LENGTH(TRIM(es.rut)) > 0
  AND NOT EXISTS (
      SELECT 1 
      FROM visitas v
      WHERE v.documento_visitante = es.rut
        AND v.fecha_visita = DATE(es.fecha)
        AND (v.observaciones LIKE '%entradasalida%' 
             OR v.observaciones LIKE '%Sincronizado%'
             OR v.observaciones LIKE '%sincronizado%')
  )
ORDER BY es.fecha DESC
LIMIT 50;

-- =====================================================
-- PARTE 6: RESUMEN FINAL
-- =====================================================

SELECT 
    'RESUMEN FINAL' as "Sección",
    (SELECT COUNT(*)
     FROM entradasalida
     WHERE fecha >= (NOW() - INTERVAL '7 days')
       AND (i_o = 'I' OR i_o = 'ENTRADA')
       AND rut IS NOT NULL
       AND rut != ''
       AND LENGTH(TRIM(rut)) > 0) as "Total entradas válidas",
    (SELECT COUNT(*)
     FROM visitas
     WHERE fecha_visita >= (NOW() - INTERVAL '7 days')::DATE
       AND estado IN ('activa', 'completada')) as "Total visitas",
    (SELECT COUNT(*)
     FROM entregas_servicios
     WHERE fecha_entrada >= (NOW() - INTERVAL '7 days')::DATE
       AND estado IN ('activa', 'completada')) as "Total entregas",
    (SELECT COUNT(*)
     FROM entradasalida es
     WHERE es.fecha >= (NOW() - INTERVAL '7 days')
       AND (es.i_o = 'I' OR es.i_o = 'ENTRADA')
       AND es.rut IS NOT NULL
       AND es.rut != ''
       AND LENGTH(TRIM(es.rut)) > 0
       AND NOT EXISTS (
           SELECT 1 
           FROM visitas v
           WHERE v.documento_visitante = es.rut
             AND v.fecha_visita = DATE(es.fecha)
             AND (v.observaciones LIKE '%entradasalida%' 
                  OR v.observaciones LIKE '%Sincronizado%'
                  OR v.observaciones LIKE '%sincronizado%')
       )) as "Entradasalida para heatmap";

-- =====================================================
-- FIN DEL SCRIPT
-- =====================================================

/*
NOTAS IMPORTANTES:

1. Este script NO modifica datos, solo diagnostica
2. Si encuentras problemas, revisa:
   - Registros con i_o NULL o vacío
   - Registros con tipos inválidos (no 'I', 'O', 'ENTRADA', 'SALIDA')
   - Registros sin RUT
   - Discrepancias entre entradasalida y visitas sincronizadas

3. El heatmap debería mostrar:
   - Todas las visitas (activas y completadas)
   - Entradas de entradasalida NO sincronizadas
   - Todas las entregas (activas y completadas)

4. Si el heatmap muestra datos incorrectos, verifica:
   - Que los filtros en el código TypeScript estén aplicados
   - Que no haya problemas de zona horaria
   - Que los datos en la BD sean correctos
*/






