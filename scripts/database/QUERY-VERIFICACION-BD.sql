-- ============================================
-- VERIFICACIÓN DE USUARIO ELIMINADO
-- ============================================

-- 1. Ver el usuario "test" que acabamos de eliminar
SELECT 
    id,
    username,
    email,
    is_active,
    estado,
    updated_by,
    updated_at,
    created_at
FROM usuarios
WHERE username = 'test'
ORDER BY updated_at DESC;

-- Si aparece is_active = false y estado = 'inactivo', 
-- entonces SÍ se eliminó correctamente.

-- ============================================
-- VERIFICACIÓN DE TODOS LOS USUARIOS RECIENTES
-- ============================================

-- 2. Ver los últimos 10 usuarios ordenados por actualización
SELECT 
    id,
    username,
    email,
    is_active,
    estado,
    updated_by,
    updated_at
FROM usuarios
ORDER BY updated_at DESC
LIMIT 10;

-- ============================================
-- VERIFICACIÓN DE POLÍTICAS RLS
-- ============================================

-- 3. Ver si hay políticas RLS activas en la tabla usuarios
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies
WHERE tablename = 'usuarios';

-- ============================================
-- VERIFICACIÓN DE TRIGGERS
-- ============================================

-- 4. Ver si hay triggers que puedan estar interfiriendo
SELECT 
    trigger_name,
    event_manipulation,
    event_object_table,
    action_statement,
    action_timing
FROM information_schema.triggers
WHERE event_object_table = 'usuarios';

-- ============================================
-- INSTRUCCIONES
-- ============================================

/*
POR FAVOR:

1. Ve a Supabase Dashboard
2. Abre el SQL Editor
3. Copia y pega estas queries una por una
4. Ejecuta cada query
5. Toma captura de pantalla de TODOS los resultados
6. Compárteme las capturas

ESPECIALMENTE necesito ver:
- La Query 1: El usuario "test" específicamente
- La Query 3: Las políticas RLS
- La Query 4: Los triggers

Esto me dirá EXACTAMENTE qué está pasando.
*/

