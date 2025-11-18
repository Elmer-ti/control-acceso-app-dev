-- =====================================================
-- FUNCIÓN SQL PARA DASHBOARD: VISITAS SIN DUPLICADOS
-- Sistema de Control de Acceso V2
-- =====================================================
-- 
-- OBJETIVO:
-- Calcular el total de visitas de hoy incluyendo:
-- 1. Todas las visitas de la tabla visitas con fecha_visita = hoy
-- 2. Registros de entradasalida de hoy que NO están sincronizados en visitas
-- 
-- Esto evita duplicados ya que si un registro de entradasalida
-- ya fue sincronizado a visitas, solo se cuenta una vez
--
-- IMPORTANTE: 
-- - Este script debe ejecutarse en Supabase SQL Editor
-- - Se requiere rol de superadmin
-- - Hacer backup antes de ejecutar
--
-- =====================================================

-- =====================================================
-- PARTE 1: FUNCIÓN PARA CONTAR VISITAS DE HOY SIN DUPLICADOS
-- =====================================================

CREATE OR REPLACE FUNCTION get_visitas_hoy_sin_duplicados()
RETURNS TABLE (
    total_visitas_hoy BIGINT,
    visitas_tabla_visitas BIGINT,
    visitas_desde_entradasalida BIGINT,
    entradasalida_no_sincronizadas BIGINT
) AS $$
DECLARE
    fecha_hoy DATE;
    fecha_hoy_inicio TIMESTAMP;
    fecha_hoy_fin TIMESTAMP;
    visitas_count BIGINT;
    entradasalida_count BIGINT;
    entradasalida_no_sync_count BIGINT;
BEGIN
    -- Obtener fecha de hoy
    fecha_hoy := CURRENT_DATE;
    fecha_hoy_inicio := fecha_hoy::TIMESTAMP;
    fecha_hoy_fin := (fecha_hoy + INTERVAL '1 day')::TIMESTAMP;
    
    -- Contar visitas de la tabla visitas con fecha_visita = hoy
    SELECT COUNT(*) INTO visitas_count
    FROM visitas
    WHERE fecha_visita = fecha_hoy;
    
    -- Contar registros de entradasalida de hoy que NO están sincronizados
    -- (registros que no tienen una visita correspondiente con el mismo RUT y fecha)
    SELECT COUNT(*) INTO entradasalida_no_sync_count
    FROM entradasalida es
    WHERE es.fecha >= fecha_hoy_inicio
      AND es.fecha < fecha_hoy_fin
      AND es.rut IS NOT NULL
      AND es.rut != ''
      AND LENGTH(TRIM(es.rut)) > 0
      AND NOT EXISTS (
          SELECT 1 
          FROM visitas v
          WHERE v.documento_visitante = es.rut
            AND v.fecha_visita = fecha_hoy
            AND (v.observaciones LIKE '%entradasalida%' OR v.observaciones LIKE '%Sincronizado%')
      );
    
    -- Contar total de registros de entradasalida de hoy (para estadísticas)
    -- 🚀 OPTIMIZACIÓN: Solo contar ENTRADAS para estadísticas
    SELECT COUNT(*) INTO entradasalida_count
    FROM entradasalida
    WHERE fecha >= fecha_hoy_inicio
      AND fecha < fecha_hoy_fin
      AND rut IS NOT NULL
      AND rut != ''
      AND LENGTH(TRIM(rut)) > 0
      AND (i_o = 'I' OR i_o = 'ENTRADA');  -- Solo entradas
    
    -- Retornar resultados
    RETURN QUERY SELECT 
        visitas_count + entradasalida_no_sync_count as total_visitas_hoy,
        visitas_count as visitas_tabla_visitas,
        (entradasalida_count - entradasalida_no_sync_count) as visitas_desde_entradasalida,
        entradasalida_no_sync_count as entradasalida_no_sincronizadas;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- PARTE 2: FUNCIÓN OPTIMIZADA PARA DASHBOARD (MÁS RÁPIDA)
-- =====================================================
-- Esta función es más eficiente y solo retorna el total

CREATE OR REPLACE FUNCTION get_total_visitas_hoy()
RETURNS BIGINT AS $$
DECLARE
    fecha_hoy DATE;
    fecha_hoy_inicio TIMESTAMP;
    fecha_hoy_fin TIMESTAMP;
    visitas_count BIGINT;
    entradasalida_no_sync_count BIGINT;
BEGIN
    -- Obtener fecha de hoy
    fecha_hoy := CURRENT_DATE;
    fecha_hoy_inicio := fecha_hoy::TIMESTAMP;
    fecha_hoy_fin := (fecha_hoy + INTERVAL '1 day')::TIMESTAMP;
    
    -- Contar visitas de la tabla visitas con fecha_visita = hoy
    -- 🚀 OPTIMIZACIÓN: Solo contar ingresos (entradas), no salidas
    -- Las salidas se identifican por: estado='completada' Y observaciones contienen 'SALIDA'
    SELECT COUNT(*) INTO visitas_count
    FROM visitas
    WHERE fecha_visita = fecha_hoy
      AND NOT (
        estado = 'completada' 
        AND (observaciones LIKE '%SALIDA%' OR observaciones LIKE '%i_o = ''O''%' OR observaciones LIKE '%Tipo: O%')
      );
    
    -- Contar registros de entradasalida de hoy que NO están sincronizados
    -- 🚀 OPTIMIZACIÓN: Solo contar ENTRADAS (i_o = 'I' o 'ENTRADA'), no salidas
    SELECT COUNT(*) INTO entradasalida_no_sync_count
    FROM entradasalida es
    WHERE es.fecha >= fecha_hoy_inicio
      AND es.fecha < fecha_hoy_fin
      AND es.rut IS NOT NULL
      AND es.rut != ''
      AND LENGTH(TRIM(es.rut)) > 0
      AND (es.i_o = 'I' OR es.i_o = 'ENTRADA')  -- Solo entradas
      AND NOT EXISTS (
          SELECT 1 
          FROM visitas v
          WHERE v.documento_visitante = es.rut
            AND v.fecha_visita = fecha_hoy
            AND (v.observaciones LIKE '%entradasalida%' OR v.observaciones LIKE '%Sincronizado%')
      );
    
    -- Retornar total sin duplicados
    RETURN visitas_count + entradasalida_no_sync_count;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- PARTE 3: VISTA PARA MONITOREO Y VERIFICACIÓN
-- =====================================================

CREATE OR REPLACE VIEW vista_dashboard_visitas AS
SELECT 
    'Dashboard - Visitas de Hoy' as titulo,
    (SELECT COUNT(*) 
     FROM visitas 
     WHERE fecha_visita = CURRENT_DATE
       AND NOT (
         estado = 'completada' 
         AND (observaciones LIKE '%SALIDA%' OR observaciones LIKE '%i_o = ''O''%' OR observaciones LIKE '%Tipo: O%')
       )) as visitas_tabla_visitas,
    (SELECT COUNT(*) 
     FROM entradasalida 
     WHERE fecha >= CURRENT_DATE::TIMESTAMP 
       AND fecha < (CURRENT_DATE + INTERVAL '1 day')::TIMESTAMP
       AND rut IS NOT NULL 
       AND rut != ''
       AND LENGTH(TRIM(rut)) > 0
       AND (i_o = 'I' OR i_o = 'ENTRADA')) as total_entradasalida_hoy,
    (SELECT COUNT(*) 
     FROM entradasalida es
     WHERE es.fecha >= CURRENT_DATE::TIMESTAMP
       AND es.fecha < (CURRENT_DATE + INTERVAL '1 day')::TIMESTAMP
       AND es.rut IS NOT NULL
       AND es.rut != ''
       AND LENGTH(TRIM(es.rut)) > 0
       AND (es.i_o = 'I' OR es.i_o = 'ENTRADA')  -- Solo entradas
       AND NOT EXISTS (
           SELECT 1 
           FROM visitas v
           WHERE v.documento_visitante = es.rut
             AND v.fecha_visita = CURRENT_DATE
             AND (v.observaciones LIKE '%entradasalida%' OR v.observaciones LIKE '%Sincronizado%')
       )) as entradasalida_no_sincronizadas,
    get_total_visitas_hoy() as total_visitas_hoy_sin_duplicados;

-- =====================================================
-- PARTE 4: COMENTARIOS Y DOCUMENTACIÓN
-- =====================================================

COMMENT ON FUNCTION get_visitas_hoy_sin_duplicados() IS 
'Función que calcula el total de visitas de hoy sin duplicados. Incluye visitas de la tabla visitas + registros de entradasalida no sincronizados.';

COMMENT ON FUNCTION get_total_visitas_hoy() IS 
'Función optimizada que retorna solo el total de visitas de hoy sin duplicados. Usar esta para el dashboard.';

COMMENT ON VIEW vista_dashboard_visitas IS 
'Vista para monitorear y verificar el cálculo de visitas del dashboard sin duplicados.';

-- =====================================================
-- PARTE 5: VERIFICACIÓN Y PRUEBAS
-- =====================================================

-- Probar la función completa
SELECT * FROM get_visitas_hoy_sin_duplicados();

-- Probar la función optimizada
SELECT get_total_visitas_hoy() as total_visitas_hoy;

-- Ver la vista de monitoreo
SELECT * FROM vista_dashboard_visitas;

-- =====================================================
-- FIN DEL SCRIPT
-- =====================================================

/*
NOTAS IMPORTANTES:

1. LÓGICA SIN DUPLICADOS:
   - La función cuenta visitas de la tabla visitas con fecha_visita = hoy
   - Suma registros de entradasalida de hoy que NO tienen una visita sincronizada
   - Esto evita duplicar conteos cuando el trigger ya sincronizó el registro

2. RENDIMIENTO:
   - get_total_visitas_hoy() es más rápida (solo retorna el total)
   - get_visitas_hoy_sin_duplicados() retorna desglose detallado
   - Usar get_total_visitas_hoy() para el dashboard

3. SINCRONIZACIÓN:
   - Si el trigger funciona correctamente, entradasalida_no_sincronizadas debería ser 0
   - Si hay registros no sincronizados, se cuentan para mantener el total correcto
   - Esto asegura que el dashboard siempre muestre el total real

4. ACTUALIZACIÓN INMEDIATA:
   - Esta función se ejecuta en tiempo real
   - No depende de caché, siempre retorna datos actualizados
   - El dashboard debe llamar esta función directamente

5. TESTING:
   - Ejecutar las consultas de verificación para validar resultados
   - Comparar con conteos manuales para asegurar precisión
   - Monitorear vista_dashboard_visitas para detectar problemas
*/

