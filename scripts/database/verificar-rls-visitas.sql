-- =====================================================
-- VERIFICACIÓN ESPECÍFICA DE RLS EN VISITAS
-- Este es probablemente el problema principal
-- =====================================================

-- 1. Verificar si RLS está habilitado
SELECT 
    'RLS HABILITADO?' as pregunta,
    CASE 
        WHEN rowsecurity THEN 'SÍ - Esto puede estar bloqueando registros'
        ELSE 'NO - RLS no es el problema'
    END as respuesta,
    rowsecurity
FROM pg_tables 
WHERE schemaname = 'public' AND tablename = 'visitas';

-- 2. Ver TODAS las políticas RLS
SELECT 
    'POLÍTICAS RLS ACTIVAS' as info,
    policyname as nombre_politica,
    permissive as permisiva,
    roles as roles_aplicados,
    cmd as comando,
    qual as condicion_select,
    with_check as condicion_insert_update
FROM pg_policies 
WHERE schemaname = 'public' AND tablename = 'visitas';

-- 3. Ver qué registros puede ver el rol actual
-- (Esto simula lo que ve el Table Editor)
SELECT 
    'REGISTROS VISIBLES PARA ROL ACTUAL' as info,
    COUNT(*) as total_visible,
    MIN(id) as id_minimo_visible,
    MAX(id) as id_maximo_visible
FROM visitas;

-- 4. Comparar con el total real (como postgres)
-- Ejecutar como postgres o service_role
SELECT 
    'TOTAL REAL (como postgres)' as info,
    COUNT(*) as total_real,
    MIN(id) as id_minimo_real,
    MAX(id) as id_maximo_real
FROM visitas;

-- 5. SOLUCIÓN RÁPIDA: Crear política permisiva
-- Esto permite ver TODOS los registros
DROP POLICY IF EXISTS "ver_todas_las_visitas" ON visitas;

CREATE POLICY "ver_todas_las_visitas" 
ON visitas
FOR SELECT
TO authenticated, anon, service_role, postgres
USING (true);

-- 6. O deshabilitar RLS completamente (NO RECOMENDADO para producción)
-- ALTER TABLE visitas DISABLE ROW LEVEL SECURITY;

-- 7. Verificar después de aplicar la solución
SELECT 
    'VERIFICACIÓN POST-SOLUCIÓN' as info,
    COUNT(*) as total_visible_ahora
FROM visitas;




