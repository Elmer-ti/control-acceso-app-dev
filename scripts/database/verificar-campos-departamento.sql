-- =====================================================
-- VERIFICAR CAMPOS "departamento" Y SUS RESTRICCIONES
-- Ejecutar en Supabase SQL Editor
-- =====================================================

-- 1. Verificar si existe campo "departamento" en tabla "residentes"
SELECT 
    column_name,
    data_type,
    character_maximum_length,
    is_nullable,
    column_default,
    CASE 
        WHEN is_nullable = 'NO' THEN '⚠️ OBLIGATORIO (NOT NULL)'
        ELSE '✅ OPCIONAL (NULL permitido)'
    END as restriccion_null
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'residentes'
  AND column_name LIKE '%departamento%'
ORDER BY ordinal_position;

-- 2. Verificar si existe campo "departamento_visita" en tabla "visitas"
SELECT 
    column_name,
    data_type,
    character_maximum_length,
    is_nullable,
    column_default,
    CASE 
        WHEN is_nullable = 'NO' THEN '⚠️ OBLIGATORIO (NOT NULL)'
        ELSE '✅ OPCIONAL (NULL permitido)'
    END as restriccion_null
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'visitas'
  AND column_name LIKE '%departamento%'
ORDER BY ordinal_position;

-- 3. Verificar constraints CHECK en campos departamento
SELECT 
    con.conname AS constraint_name,
    con.contype AS constraint_type,
    CASE con.contype
        WHEN 'c' THEN 'CHECK'
        WHEN 'f' THEN 'FOREIGN KEY'
        WHEN 'p' THEN 'PRIMARY KEY'
        WHEN 'u' THEN 'UNIQUE'
        ELSE 'OTRO'
    END AS tipo_constraint,
    pg_get_constraintdef(con.oid) AS definicion_constraint,
    rel.relname AS tabla
FROM pg_constraint con
JOIN pg_class rel ON rel.oid = con.conrelid
JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
WHERE nsp.nspname = 'public'
  AND (rel.relname = 'residentes' OR rel.relname = 'visitas')
  AND pg_get_constraintdef(con.oid) ILIKE '%departamento%';

-- 4. Verificar si hay índices en campos departamento
SELECT 
    i.relname AS nombre_indice,
    t.relname AS tabla,
    a.attname AS columna,
    CASE 
        WHEN i.relname IS NOT NULL THEN '✅ TIENE ÍNDICE'
        ELSE '❌ NO TIENE ÍNDICE'
    END as tiene_indice
FROM pg_class t
JOIN pg_namespace n ON n.oid = t.relnamespace
LEFT JOIN pg_index ix ON ix.indrelid = t.oid
LEFT JOIN pg_class i ON i.oid = ix.indexrelid
LEFT JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = ANY(ix.indkey)
WHERE n.nspname = 'public'
  AND t.relname IN ('residentes', 'visitas')
  AND a.attname LIKE '%departamento%'
  AND a.attnum > 0
ORDER BY t.relname, a.attname;

-- 5. Verificar valores únicos/distintos en campos departamento (si existen)
-- Para residentes
SELECT 
    'residentes' as tabla,
    'departamento' as campo,
    COUNT(DISTINCT departamento) as valores_distintos,
    COUNT(*) as total_registros,
    COUNT(departamento) as registros_con_valor,
    COUNT(*) - COUNT(departamento) as registros_null
FROM residentes
WHERE EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'residentes' 
    AND column_name = 'departamento'
);

-- Para visitas
SELECT 
    'visitas' as tabla,
    'departamento_visita' as campo,
    COUNT(DISTINCT departamento_visita) as valores_distintos,
    COUNT(*) as total_registros,
    COUNT(departamento_visita) as registros_con_valor,
    COUNT(*) - COUNT(departamento_visita) as registros_null
FROM visitas;

-- 6. Verificar si hay triggers que usen campos departamento
SELECT 
    t.tgname AS trigger_name,
    c.relname AS tabla,
    p.proname AS funcion,
    pg_get_triggerdef(t.oid) AS definicion_trigger
FROM pg_trigger t
JOIN pg_class c ON t.tgrelid = c.oid
JOIN pg_proc p ON t.tgfoid = p.oid
WHERE c.relname IN ('residentes', 'visitas')
  AND (pg_get_triggerdef(t.oid) ILIKE '%departamento%'
       OR pg_get_functiondef(p.oid) ILIKE '%departamento%');

-- 7. RESUMEN: Listar TODOS los campos relacionados con "departamento" en todas las tablas
SELECT 
    table_name AS tabla,
    column_name AS campo,
    data_type AS tipo_dato,
    character_maximum_length AS longitud_maxima,
    is_nullable AS permite_null,
    column_default AS valor_por_defecto,
    CASE 
        WHEN is_nullable = 'NO' THEN '⚠️ OBLIGATORIO'
        ELSE '✅ OPCIONAL'
    END as estado
FROM information_schema.columns
WHERE table_schema = 'public'
  AND column_name LIKE '%departamento%'
ORDER BY table_name, ordinal_position;


