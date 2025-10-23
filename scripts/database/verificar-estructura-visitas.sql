-- Script para verificar la estructura de la tabla visitas
-- Ejecutar en Supabase SQL Editor

-- 1. Verificar que la tabla existe
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name = 'visitas';

-- 2. Verificar la estructura de la tabla
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'visitas'
ORDER BY ordinal_position;

-- 3. Verificar si hay datos en la tabla
SELECT COUNT(*) as total_visitas FROM visitas;

-- 4. Verificar los primeros registros
SELECT * FROM visitas LIMIT 5;

-- 5. Verificar las restricciones de la tabla
SELECT 
    tc.constraint_name,
    tc.constraint_type,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints tc
LEFT JOIN information_schema.key_column_usage kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
LEFT JOIN information_schema.constraint_column_usage ccu
    ON tc.constraint_name = ccu.constraint_name
    AND tc.table_schema = ccu.table_schema
WHERE tc.table_schema = 'public'
AND tc.table_name = 'visitas';


