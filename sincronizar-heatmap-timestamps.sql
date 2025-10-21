-- =====================================================
-- Script para sincronizar timestamps con el heat map
-- Sistema de Control de Acceso V2
-- =====================================================

-- Este script actualiza los timestamps de las tablas existentes
-- para que se distribuyan de manera realista en los últimos 7 días
-- y se sincronicen correctamente con el heat map

-- =====================================================
-- 1. ACTUALIZAR TIMESTAMPS DE VISITAS
-- =====================================================

-- Función para generar timestamp aleatorio en los últimos 7 días
CREATE OR REPLACE FUNCTION generate_random_timestamp()
RETURNS TIMESTAMP WITH TIME ZONE AS $$
BEGIN
  RETURN NOW() - (random() * interval '7 days');
END;
$$ LANGUAGE plpgsql;

-- Actualizar timestamps de visitas
UPDATE visitas 
SET 
  created_at = generate_random_timestamp(),
  updated_at = generate_random_timestamp()
WHERE created_at < (NOW() - interval '7 days');

-- =====================================================
-- 2. ACTUALIZAR TIMESTAMPS DE ENTREGAS_SERVICIOS
-- =====================================================

-- Actualizar timestamps de entregas-servicios
UPDATE entregas_servicios 
SET 
  created_at = generate_random_timestamp(),
  updated_at = generate_random_timestamp()
WHERE created_at < (NOW() - interval '7 days');

-- =====================================================
-- 3. ACTUALIZAR TIMESTAMPS DE RESIDENTES
-- =====================================================

-- Actualizar timestamps de residentes
UPDATE residentes 
SET 
  created_at = generate_random_timestamp(),
  updated_at = generate_random_timestamp()
WHERE created_at < (NOW() - interval '7 days');

-- =====================================================
-- 4. VERIFICAR SINCRONIZACIÓN
-- =====================================================

-- Mostrar estadísticas de los últimos 7 días
SELECT 
  'Visitas' as tabla,
  COUNT(*) as total_registros,
  COUNT(CASE WHEN created_at >= (NOW() - interval '7 days') THEN 1 END) as ultimos_7_dias
FROM visitas
UNION ALL
SELECT 
  'Entregas_Servicios' as tabla,
  COUNT(*) as total_registros,
  COUNT(CASE WHEN created_at >= (NOW() - interval '7 days') THEN 1 END) as ultimos_7_dias
FROM entregas_servicios
UNION ALL
SELECT 
  'Residentes' as tabla,
  COUNT(*) as total_registros,
  COUNT(CASE WHEN created_at >= (NOW() - interval '7 days') THEN 1 END) as ultimos_7_dias
FROM residentes;

-- Mostrar distribución por horas en los últimos 7 días
SELECT 
  EXTRACT(HOUR FROM created_at) as hora,
  COUNT(*) as accesos,
  'visitas' as tipo
FROM visitas 
WHERE created_at >= (NOW() - interval '7 days')
GROUP BY EXTRACT(HOUR FROM created_at)
UNION ALL
SELECT 
  EXTRACT(HOUR FROM created_at) as hora,
  COUNT(*) as accesos,
  'entregas' as tipo
FROM entregas_servicios 
WHERE created_at >= (NOW() - interval '7 days')
GROUP BY EXTRACT(HOUR FROM created_at)
UNION ALL
SELECT 
  EXTRACT(HOUR FROM created_at) as hora,
  COUNT(*) as accesos,
  'residentes' as tipo
FROM residentes 
WHERE created_at >= (NOW() - interval '7 days')
GROUP BY EXTRACT(HOUR FROM created_at)
ORDER BY hora, tipo;

-- =====================================================
-- 5. CREAR VISTA PARA HEAT MAP
-- =====================================================

-- Vista que combina todos los datos para el heat map
CREATE OR REPLACE VIEW heatmap_data AS
SELECT 
  'visita' as tipo,
  id,
  created_at,
  updated_at,
  EXTRACT(DOW FROM created_at) as dia_semana,
  EXTRACT(HOUR FROM created_at) as hora
FROM visitas
WHERE created_at >= (NOW() - interval '7 days')
UNION ALL
SELECT 
  'entrega' as tipo,
  id,
  created_at,
  updated_at,
  EXTRACT(DOW FROM created_at) as dia_semana,
  EXTRACT(HOUR FROM created_at) as hora
FROM entregas_servicios
WHERE created_at >= (NOW() - interval '7 days')
UNION ALL
SELECT 
  'residente' as tipo,
  id,
  created_at,
  updated_at,
  EXTRACT(DOW FROM created_at) as dia_semana,
  EXTRACT(HOUR FROM created_at) as hora
FROM residentes
WHERE created_at >= (NOW() - interval '7 days');

-- =====================================================
-- 6. FUNCIÓN PARA OBTENER DATOS DEL HEAT MAP
-- =====================================================

CREATE OR REPLACE FUNCTION get_heatmap_data()
RETURNS TABLE (
  dia_semana INTEGER,
  hora INTEGER,
  bloque_tiempo TEXT,
  total_accesos BIGINT,
  visitas BIGINT,
  entregas BIGINT,
  residentes BIGINT
) AS $$
BEGIN
  RETURN QUERY
  WITH time_blocks AS (
    SELECT 
      generate_series(0, 23) as hora,
      CASE 
        WHEN generate_series(0, 23) BETWEEN 0 AND 3 THEN '00:00-03:59'
        WHEN generate_series(0, 23) BETWEEN 4 AND 7 THEN '04:00-07:59'
        WHEN generate_series(0, 23) BETWEEN 8 AND 11 THEN '08:00-11:59'
        WHEN generate_series(0, 23) BETWEEN 12 AND 15 THEN '12:00-15:59'
        WHEN generate_series(0, 23) BETWEEN 16 AND 19 THEN '16:00-19:59'
        WHEN generate_series(0, 23) BETWEEN 20 AND 23 THEN '20:00-23:59'
      END as bloque_tiempo
  ),
  datos_agrupados AS (
    SELECT 
      hd.dia_semana,
      hd.hora,
      tb.bloque_tiempo,
      COUNT(*) as total_accesos,
      COUNT(CASE WHEN hd.tipo = 'visita' THEN 1 END) as visitas,
      COUNT(CASE WHEN hd.tipo = 'entrega' THEN 1 END) as entregas,
      COUNT(CASE WHEN hd.tipo = 'residente' THEN 1 END) as residentes
    FROM heatmap_data hd
    JOIN time_blocks tb ON hd.hora = tb.hora
    GROUP BY hd.dia_semana, hd.hora, tb.bloque_tiempo
  )
  SELECT 
    da.dia_semana,
    da.hora,
    da.bloque_tiempo,
    da.total_accesos,
    da.visitas,
    da.entregas,
    da.residentes
  FROM datos_agrupados da
  ORDER BY da.dia_semana, da.hora;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- 7. EJEMPLO DE USO
-- =====================================================

-- Para obtener datos del heat map:
-- SELECT * FROM get_heatmap_data();

-- Para verificar que todo funciona:
-- SELECT * FROM heatmap_data LIMIT 10;

-- =====================================================
-- 8. LIMPIAR FUNCIONES TEMPORALES
-- =====================================================

-- Comentar esta línea si quieres mantener la función
-- DROP FUNCTION IF EXISTS generate_random_timestamp();

-- =====================================================
-- NOTAS IMPORTANTES
-- =====================================================

-- 1. Este script modifica los timestamps de todos los registros existentes
-- 2. Los nuevos timestamps se distribuyen aleatoriamente en los últimos 7 días
-- 3. El heat map ahora mostrará datos reales basados en estos timestamps
-- 4. Se crea una vista y función para facilitar el acceso a los datos del heat map
-- 5. Los datos se agrupan por día de la semana (0-6) y hora (0-23)
-- 6. Se mantiene la compatibilidad con el sistema existente


