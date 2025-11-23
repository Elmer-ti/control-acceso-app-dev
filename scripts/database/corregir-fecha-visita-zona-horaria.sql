-- =====================================================
-- CORREGIR FECHA_VISITA POR PROBLEMA DE ZONA HORARIA
-- Sistema de Control de Acceso V2
-- =====================================================
-- 
-- PROBLEMA DETECTADO:
-- Los registros se crean HOY pero fecha_visita está en AYER
-- debido a un problema de zona horaria en los triggers
--
-- SOLUCIÓN:
-- Actualizar fecha_visita para que coincida con la fecha real
-- basándose en created_at o en la fecha correcta
--
-- IMPORTANTE: 
-- - Este script debe ejecutarse en Supabase SQL Editor
-- - Revisar los resultados antes de confirmar
--
-- =====================================================

-- =====================================================
-- PARTE 1: VERIFICAR REGISTROS CON FECHA INCORRECTA
-- =====================================================

SELECT 
    '🔍 REGISTROS CON FECHA_VISITA INCORRECTA' as titulo,
    id,
    documento_visitante,
    fecha_visita,
    DATE(created_at) as fecha_creacion,
    created_at,
    observaciones
FROM visitas
WHERE DATE(created_at) != fecha_visita
  AND created_at >= CURRENT_DATE - INTERVAL '7 days'
ORDER BY created_at DESC
LIMIT 50;

-- =====================================================
-- PARTE 2: CONTAR REGISTROS A CORREGIR
-- =====================================================

SELECT 
    '📊 ESTADÍSTICAS DE CORRECCIÓN' as titulo,
    COUNT(*) as total_a_corregir,
    COUNT(*) FILTER (WHERE DATE(created_at) = CURRENT_DATE) as de_hoy,
    COUNT(*) FILTER (WHERE DATE(created_at) = CURRENT_DATE - INTERVAL '1 day') as de_ayer,
    COUNT(*) FILTER (WHERE DATE(created_at) >= CURRENT_DATE - INTERVAL '7 days') as ultimos_7_dias
FROM visitas
WHERE DATE(created_at) != fecha_visita
  AND created_at >= CURRENT_DATE - INTERVAL '7 days';

-- =====================================================
-- PARTE 3: CORREGIR FECHA_VISITA (OPCIÓN 1: Basado en created_at)
-- =====================================================
-- ACTUALIZAR: Usar la fecha de created_at como fecha_visita

UPDATE visitas
SET 
    fecha_visita = DATE(created_at),
    updated_at = NOW(),
    observaciones = COALESCE(observaciones, '') || ' | CORREGIDO: fecha_visita ajustada por zona horaria'
WHERE DATE(created_at) != fecha_visita
  AND created_at >= CURRENT_DATE - INTERVAL '7 days'
  AND (observaciones LIKE '%entradasalida%' OR observaciones LIKE '%Sincronizado%');

-- Ver cuántos se actualizaron
SELECT 
    '✅ REGISTROS CORREGIDOS' as resultado,
    COUNT(*) as total_corregidos
FROM visitas
WHERE observaciones LIKE '%CORREGIDO: fecha_visita ajustada por zona horaria%'
  AND updated_at >= NOW() - INTERVAL '1 minute';

-- =====================================================
-- PARTE 4: CORREGIR FECHA_VISITA (OPCIÓN 2: Basado en entradasalida)
-- =====================================================
-- ACTUALIZAR: Usar la fecha de entradasalida si existe

UPDATE visitas v
SET 
    fecha_visita = DATE(es.fecha),
    updated_at = NOW(),
    observaciones = COALESCE(v.observaciones, '') || ' | CORREGIDO: fecha_visita desde entradasalida'
FROM entradasalida es
WHERE v.documento_visitante = es.rut
  AND DATE(v.created_at) != v.fecha_visita
  AND DATE(es.fecha) != v.fecha_visita
  AND v.created_at >= CURRENT_DATE - INTERVAL '7 days'
  AND es.created_at >= CURRENT_DATE - INTERVAL '7 days'
  AND (v.observaciones LIKE '%entradasalida%' OR v.observaciones LIKE '%Sincronizado%')
  AND ABS(EXTRACT(EPOCH FROM (v.created_at - es.created_at))) < 300; -- 5 minutos de diferencia

-- =====================================================
-- PARTE 5: VERIFICAR RESULTADO
-- =====================================================

SELECT 
    '✅ VERIFICACIÓN POST-CORRECCIÓN' as titulo,
    COUNT(*) as total_registros_hoy,
    COUNT(*) FILTER (WHERE fecha_visita = CURRENT_DATE) as con_fecha_visita_hoy,
    COUNT(*) FILTER (WHERE DATE(created_at) = CURRENT_DATE) as creados_hoy,
    COUNT(*) FILTER (WHERE fecha_visita = CURRENT_DATE AND DATE(created_at) = CURRENT_DATE) as correctos_hoy
FROM visitas
WHERE created_at >= CURRENT_DATE - INTERVAL '1 day';

-- =====================================================
-- PARTE 6: MOSTRAR REGISTROS CORREGIDOS
-- =====================================================

SELECT 
    '📋 REGISTROS CORREGIDOS (ÚLTIMOS 20)' as titulo,
    id,
    documento_visitante,
    fecha_visita,
    DATE(created_at) as fecha_creacion,
    hora_entrada,
    observaciones
FROM visitas
WHERE observaciones LIKE '%CORREGIDO: fecha_visita%'
  AND updated_at >= NOW() - INTERVAL '1 minute'
ORDER BY updated_at DESC
LIMIT 20;

-- =====================================================
-- FIN DEL SCRIPT
-- =====================================================

/*
NOTAS IMPORTANTES:

1. PROBLEMA IDENTIFICADO:
   - Los triggers están asignando fecha_visita incorrecta debido a zona horaria
   - created_at es correcto (UTC), pero fecha_visita se calcula mal

2. SOLUCIÓN APLICADA:
   - Actualiza fecha_visita basándose en DATE(created_at)
   - También intenta corregir desde entradasalida si hay coincidencia

3. PRÓXIMOS PASOS:
   - Revisar los triggers para corregir el cálculo de fecha_visita
   - Asegurar que usen la zona horaria correcta (America/Santiago)
   - Verificar que fecha_visita se calcule correctamente desde el inicio

4. VERIFICACIÓN:
   - Ejecutar este script periódicamente hasta que no haya más registros a corregir
   - Monitorear que los nuevos registros tengan fecha_visita correcta
*/




