-- =====================================================
-- VERIFICAR CONSTRAINT Y TRIGGERS EN entradasalida
-- Ejecutar en Supabase SQL Editor
-- =====================================================

-- 1. Ver el constraint de i_o
SELECT 
    con.conname AS constraint_name,
    pg_get_constraintdef(con.oid) AS constraint_definition
FROM pg_constraint con
JOIN pg_class rel ON rel.oid = con.conrelid
JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
WHERE nsp.nspname = 'public'
  AND rel.relname = 'entradasalida'
  AND con.conname LIKE '%i_o%';

-- 2. Ver TODOS los triggers en entradasalida
SELECT 
    t.tgname as trigger_name,
    CASE 
        WHEN t.tgenabled = 'O' THEN '✅ HABILITADO'
        WHEN t.tgenabled = 'D' THEN '❌ DESHABILITADO'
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
        WHEN t.tgtype::integer & 20 = 20 THEN 'INSERT, UPDATE'
        ELSE 'OTRO'
    END as evento,
    pg_get_triggerdef(t.oid) as definicion_completa
FROM pg_trigger t
JOIN pg_class c ON t.tgrelid = c.oid
JOIN pg_proc p ON t.tgfoid = p.oid
WHERE c.relname = 'entradasalida'
  AND t.tgname NOT LIKE 'RI_%'  -- Excluir triggers de foreign keys
ORDER BY t.tgname;

-- 3. Verificar funciones y SECURITY DEFINER
SELECT 
    p.proname as funcion_nombre,
    CASE 
        WHEN p.prosecdef THEN '✅ SÍ - CORRECTO'
        ELSE '❌ NO - PROBLEMA: Debe tener SECURITY DEFINER'
    END as tiene_security_definer,
    p.prosecdef as valor_booleano
FROM pg_proc p
WHERE p.proname LIKE '%sync%entradasalida%'
   OR p.proname LIKE '%sincronizar%visita%'
   OR p.proname LIKE '%entradasalida%visita%'
ORDER BY p.proname;

-- 4. Ver registros recientes sin visitas (últimos 10)
SELECT 
    e.id,
    e.rut,
    e.fecha,
    e.i_o,
    e.created_at,
    '⚠️ NO TIENE VISITA' as problema
FROM entradasalida e
WHERE NOT EXISTS (
    SELECT 1 
    FROM visitas v 
    WHERE v.documento_visitante = e.rut 
      AND v.observaciones LIKE '%ID: ' || e.id || '%'
)
AND e.created_at >= CURRENT_DATE - INTERVAL '7 days'
ORDER BY e.created_at DESC
LIMIT 10;

-- 5. Contar registros por tipo i_o
SELECT 
    i_o,
    COUNT(*) as cantidad,
    MIN(created_at) as primer_registro,
    MAX(created_at) as ultimo_registro
FROM entradasalida
GROUP BY i_o
ORDER BY cantidad DESC;


