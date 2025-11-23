-- =====================================================
-- ENCONTRAR REGISTROS DE entradasalida SIN VISITA CORRESPONDIENTE
-- Ejecutar en Supabase SQL Editor
-- =====================================================

-- 1. Ver registros de entradasalida de HOY que NO tienen visita correspondiente
SELECT 
    e.id as entrada_id,
    e.rut,
    e.fecha,
    e.i_o,
    e.created_at,
    'NO TIENE VISITA' as problema,
    -- Verificar si el RUT es residente
    CASE 
        WHEN r.id IS NOT NULL THEN 'ES RESIDENTE'
        ELSE 'NO ES RESIDENTE'
    END as tipo_rut,
    r.nombre || ' ' || COALESCE(r.apellido_paterno, '') as nombre_residente
FROM entradasalida e
LEFT JOIN residentes r ON r.documento = e.rut
WHERE NOT EXISTS (
    SELECT 1 
    FROM visitas v 
    WHERE v.documento_visitante = e.rut 
      AND (
          v.observaciones LIKE '%ID: ' || e.id || '%'
          OR (v.fecha_visita = e.fecha::DATE 
              AND v.hora_entrada = e.fecha::TIME)
      )
)
AND e.created_at >= CURRENT_DATE
ORDER BY e.created_at DESC
LIMIT 20;

-- 2. Contar cuántos registros faltan por tipo
SELECT 
    COUNT(*) as total_sin_visita,
    COUNT(*) FILTER (WHERE i_o = 'I' OR i_o = 'ENTRADA') as entradas_sin_visita,
    COUNT(*) FILTER (WHERE i_o = 'O' OR i_o = 'SALIDA') as salidas_sin_visita,
    COUNT(*) FILTER (WHERE r.id IS NOT NULL) as de_residentes,
    COUNT(*) FILTER (WHERE r.id IS NULL) as de_no_residentes
FROM entradasalida e
LEFT JOIN residentes r ON r.documento = e.rut
WHERE NOT EXISTS (
    SELECT 1 
    FROM visitas v 
    WHERE v.documento_visitante = e.rut 
      AND v.observaciones LIKE '%ID: ' || e.id || '%'
)
AND e.created_at >= CURRENT_DATE;

-- 3. Ver los triggers activos
SELECT 
    t.tgname as trigger_name,
    CASE 
        WHEN t.tgenabled = 'O' THEN 'HABILITADO'
        WHEN t.tgenabled = 'D' THEN 'DESHABILITADO'
        ELSE t.tgenabled
    END as estado,
    p.proname as funcion
FROM pg_trigger t
JOIN pg_class c ON t.tgrelid = c.oid
JOIN pg_proc p ON t.tgfoid = p.oid
WHERE c.relname = 'entradasalida'
  AND t.tgname NOT LIKE 'RI_%'
ORDER BY t.tgname;

-- 4. Verificar si hay registros duplicados en visitas
SELECT 
    documento_visitante,
    fecha_visita,
    hora_entrada,
    COUNT(*) as cantidad_duplicados,
    STRING_AGG(id::TEXT, ', ') as ids_duplicados
FROM visitas
WHERE fecha_visita = CURRENT_DATE
GROUP BY documento_visitante, fecha_visita, hora_entrada
HAVING COUNT(*) > 1
ORDER BY cantidad_duplicados DESC
LIMIT 10;

-- 5. Comparar totales
SELECT 
    'entradasalida' as tabla,
    COUNT(*) as total_registros_hoy
FROM entradasalida
WHERE created_at >= CURRENT_DATE
UNION ALL
SELECT 
    'visitas' as tabla,
    COUNT(*) as total_registros_hoy
FROM visitas
WHERE fecha_visita = CURRENT_DATE;




