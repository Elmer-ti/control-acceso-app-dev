-- =====================================================
-- VERIFICAR TRIGGERS EN entradasalida
-- Ejecutar en Supabase SQL Editor
-- =====================================================

-- 1. Ver TODOS los triggers en entradasalida
SELECT 
    t.tgname as trigger_name,
    CASE 
        WHEN t.tgenabled = 'O' THEN 'HABILITADO'
        WHEN t.tgenabled = 'D' THEN 'DESHABILITADO'
        ELSE t.tgenabled
    END as estado,
    p.proname as funcion_ejecutada,
    CASE 
        WHEN t.tgtype::integer & 2 = 2 THEN 'BEFORE'
        WHEN t.tgtype::integer & 64 = 64 THEN 'INSTEAD OF'
        ELSE 'AFTER'
    END as cuando_ejecuta,
    CASE 
        WHEN t.tgtype::integer & 4 = 4 THEN 'INSERT'
        WHEN t.tgtype::integer & 8 = 8 THEN 'DELETE'
        WHEN t.tgtype::integer & 16 = 16 THEN 'UPDATE'
        ELSE 'OTRO'
    END as evento
FROM pg_trigger t
JOIN pg_class c ON t.tgrelid = c.oid
JOIN pg_proc p ON t.tgfoid = p.oid
WHERE c.relname = 'entradasalida'
  AND t.tgname NOT LIKE 'RI_%'  -- Excluir triggers de foreign keys
ORDER BY t.tgname;

-- 2. Ver la definición completa de las funciones de triggers
SELECT 
    p.proname as funcion_nombre,
    pg_get_functiondef(p.oid) as definicion_completa
FROM pg_proc p
WHERE p.proname LIKE '%sync%' 
   OR p.proname LIKE '%visita%'
   OR p.proname LIKE '%entradasalida%'
ORDER BY p.proname;

-- 3. Verificar si hay triggers deshabilitados
SELECT 
    'TRIGGERS DESHABILITADOS' as tipo,
    t.tgname as trigger_name,
    p.proname as funcion
FROM pg_trigger t
JOIN pg_class c ON t.tgrelid = c.oid
JOIN pg_proc p ON t.tgfoid = p.oid
WHERE c.relname = 'entradasalida'
  AND t.tgenabled = 'D'
  AND t.tgname NOT LIKE 'RI_%';

-- 4. Habilitar todos los triggers si están deshabilitados
-- DESCOMENTAR PARA EJECUTAR:
-- ALTER TABLE entradasalida ENABLE TRIGGER ALL;

-- 5. Ver los últimos registros insertados en entradasalida
SELECT 
    id,
    rut,
    fecha,
    i_o,
    created_at,
    -- Verificar si hay visita correspondiente
    (SELECT COUNT(*) 
     FROM visitas v 
     WHERE v.documento_visitante = e.rut 
       AND v.observaciones LIKE '%ID: ' || e.id || '%') as tiene_visita
FROM entradasalida e
ORDER BY created_at DESC
LIMIT 10;

-- 6. Ver registros de entradasalida SIN visita correspondiente
SELECT 
    e.id,
    e.rut,
    e.fecha,
    e.i_o,
    e.created_at,
    'NO TIENE VISITA' as problema
FROM entradasalida e
WHERE NOT EXISTS (
    SELECT 1 
    FROM visitas v 
    WHERE v.documento_visitante = e.rut 
      AND (v.observaciones LIKE '%ID: ' || e.id || '%'
           OR (v.fecha_visita = e.fecha::DATE 
               AND v.hora_entrada = e.fecha::TIME))
)
AND e.created_at >= CURRENT_DATE - INTERVAL '1 day'
ORDER BY e.created_at DESC
LIMIT 10;

-- 7. Verificar si los RUTs son residentes
SELECT DISTINCT
    e.rut,
    CASE 
        WHEN r.id IS NOT NULL THEN 'ES RESIDENTE'
        ELSE 'NO ES RESIDENTE'
    END as tipo,
    r.nombre || ' ' || COALESCE(r.apellido_paterno, '') as nombre_residente,
    COUNT(*) as total_entradas
FROM entradasalida e
LEFT JOIN residentes r ON r.documento = e.rut
WHERE e.created_at >= CURRENT_DATE - INTERVAL '1 day'
GROUP BY e.rut, r.id, r.nombre, r.apellido_paterno
ORDER BY total_entradas DESC;

