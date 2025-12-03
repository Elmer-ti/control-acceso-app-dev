-- =====================================================
-- DIAGNÓSTICO COMPLETO: entradasalida
-- Verificar por qué no se pueden insertar datos externos
-- =====================================================

-- 1. Verificar si RLS está habilitado
SELECT 
    tablename,
    rowsecurity as rls_habilitado
FROM pg_tables
WHERE schemaname = 'public' 
  AND tablename = 'entradasalida';

-- 2. Ver la definición completa de la tabla
SELECT 
    column_name,
    data_type,
    character_maximum_length,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'entradasalida'
ORDER BY ordinal_position;

-- 3. Ver TODOS los constraints (CHECK, FOREIGN KEY, etc.)
SELECT
    con.conname AS constraint_name,
    con.contype AS constraint_type,
    CASE con.contype
        WHEN 'c' THEN 'CHECK'
        WHEN 'f' THEN 'FOREIGN KEY'
        WHEN 'p' THEN 'PRIMARY KEY'
        WHEN 'u' THEN 'UNIQUE'
        WHEN 't' THEN 'TRIGGER'
        WHEN 'x' THEN 'EXCLUSION'
    END AS constraint_type_desc,
    pg_get_constraintdef(con.oid) AS constraint_definition
FROM pg_constraint con
JOIN pg_class rel ON rel.oid = con.conrelid
JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
WHERE nsp.nspname = 'public'
  AND rel.relname = 'entradasalida';

-- 4. Ver permisos de la tabla para diferentes roles
SELECT 
    grantee,
    privilege_type
FROM information_schema.table_privileges
WHERE table_schema = 'public' 
  AND table_name = 'entradasalida'
ORDER BY grantee, privilege_type;

-- 5. Ver todos los triggers activos
SELECT 
    t.tgname as trigger_name,
    CASE 
        WHEN t.tgenabled = 'O' THEN 'HABILITADO'
        WHEN t.tgenabled = 'D' THEN 'DESHABILITADO'
        ELSE t.tgenabled::text
    END as estado,
    p.proname as funcion_ejecutada,
    CASE 
        WHEN t.tgtype::integer & 2 = 2 THEN 'BEFORE'
        WHEN t.tgtype::integer & 64 = 64 THEN 'INSTEAD OF'
        ELSE 'AFTER'
    END as momento,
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
  AND t.tgname NOT LIKE 'RI_%'
ORDER BY t.tgname;

-- 6. Ver la definición del trigger de sincronización
SELECT 
    p.proname as funcion_nombre,
    pg_get_functiondef(p.oid) as definicion_completa
FROM pg_proc p
WHERE p.proname = 'sync_entradasalida_to_visitas_simple';

-- 7. Probar INSERT directo (esto fallará si hay problemas)
-- DESCOMENTAR PARA PROBAR:
-- INSERT INTO entradasalida (rut, fecha, i_o) 
-- VALUES ('99999999-9', NOW(), 'ENTRADA');

-- 8. Ver valores únicos actuales en i_o
SELECT 
    i_o,
    COUNT(*) as total
FROM entradasalida
GROUP BY i_o
ORDER BY total DESC;
