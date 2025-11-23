-- =====================================================
-- SCRIPT: DESACTIVAR RLS EN TABLA VISITAS
-- Sistema de Control de Acceso V2
-- =====================================================
-- 
-- OBJETIVO:
-- Desactivar completamente Row Level Security (RLS) en la tabla visitas
-- y eliminar todas las políticas de seguridad asociadas
--
-- ⚠️  ADVERTENCIA: 
-- - Esto elimina TODA la seguridad a nivel de fila para visitas
-- - Solo usar si RLS está causando problemas críticos
-- - Asegúrate de tener validaciones de seguridad en el código de la aplicación
--
-- IMPORTANTE: 
-- - Este script debe ejecutarse en Supabase SQL Editor
-- - Se requiere rol de superadmin
-- - Hacer backup antes de ejecutar
--
-- =====================================================

-- =====================================================
-- PARTE 1: VERIFICAR ESTADO ACTUAL
-- =====================================================

SELECT 
    '=== ESTADO ACTUAL DE RLS EN VISITAS ===' as seccion;

-- Verificar si RLS está habilitado
SELECT 
    tablename,
    rowsecurity as rls_habilitado,
    CASE 
        WHEN rowsecurity THEN '✅ RLS HABILITADO'
        ELSE '❌ RLS DESHABILITADO'
    END as estado
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename = 'visitas';

-- Verificar políticas existentes
SELECT 
    '=== POLÍTICAS ACTUALES ===' as seccion;

SELECT 
    policyname,
    cmd as operacion,
    qual as condicion_using,
    with_check as condicion_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'visitas'
ORDER BY 
    CASE cmd
        WHEN 'SELECT' THEN 1
        WHEN 'INSERT' THEN 2
        WHEN 'UPDATE' THEN 3
        WHEN 'DELETE' THEN 4
    END;

-- =====================================================
-- PARTE 2: ELIMINAR TODAS LAS POLÍTICAS
-- =====================================================

SELECT 
    '=== ELIMINANDO POLÍTICAS ===' as seccion;

-- Eliminar todas las políticas de visitas automáticamente
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN 
        SELECT policyname
        FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename = 'visitas'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON visitas', r.policyname);
        RAISE NOTICE 'Política eliminada: %', r.policyname;
    END LOOP;
    
    IF NOT FOUND THEN
        RAISE NOTICE 'No se encontraron políticas para eliminar';
    END IF;
END $$;

-- Eliminar políticas comunes manualmente (por si acaso)
DROP POLICY IF EXISTS "visitas_select_authenticated" ON visitas;
DROP POLICY IF EXISTS "visitas_select_all" ON visitas;
DROP POLICY IF EXISTS "visitas_insert_authenticated" ON visitas;
DROP POLICY IF EXISTS "visitas_insert_admin" ON visitas;
DROP POLICY IF EXISTS "visitas_update_authenticated" ON visitas;
DROP POLICY IF EXISTS "visitas_update_admin" ON visitas;
DROP POLICY IF EXISTS "visitas_delete_admin" ON visitas;
DROP POLICY IF EXISTS "visitas_delete_authenticated" ON visitas;

-- =====================================================
-- PARTE 3: DESHABILITAR RLS
-- =====================================================

SELECT 
    '=== DESHABILITANDO RLS ===' as seccion;

-- Deshabilitar RLS en la tabla visitas
ALTER TABLE visitas DISABLE ROW LEVEL SECURITY;

-- =====================================================
-- PARTE 4: VERIFICACIÓN FINAL
-- =====================================================

SELECT 
    '=== VERIFICACIÓN FINAL ===' as seccion;

-- Verificar que RLS está deshabilitado
SELECT 
    tablename,
    rowsecurity as rls_habilitado,
    CASE 
        WHEN rowsecurity THEN '❌ AÚN HABILITADO - VERIFICAR'
        ELSE '✅ DESHABILITADO CORRECTAMENTE'
    END as estado
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename = 'visitas';

-- Verificar que no quedan políticas
SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '✅ NO HAY POLÍTICAS (CORRECTO)'
        ELSE '⚠️ AÚN HAY ' || COUNT(*) || ' POLÍTICAS'
    END as estado_politicas,
    COUNT(*) as total_politicas
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'visitas';

-- Mostrar resumen
SELECT 
    '=== RESUMEN ===' as seccion;

SELECT 
    'RLS desactivado en tabla visitas' as accion,
    'Todas las políticas han sido eliminadas' as resultado,
    'La tabla ahora es accesible sin restricciones RLS' as nota;

-- =====================================================
-- PARTE 5: PRUEBA DE ACCESO (OPCIONAL)
-- =====================================================

-- Descomentar estas líneas si quieres probar que el acceso funciona
/*
SELECT 
    '=== PRUEBA DE ACCESO ===' as seccion;

-- Contar visitas (debe funcionar sin restricciones)
SELECT 
    'SELECT' as operacion,
    COUNT(*) as total_visitas,
    '✅ Funciona correctamente' as resultado
FROM visitas;

-- Verificar permisos
SELECT 
    'Permisos de tabla' as tipo,
    grantee as rol,
    privilege_type as permiso
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND table_name = 'visitas'
ORDER BY grantee, privilege_type;
*/

-- =====================================================
-- FIN DEL SCRIPT
-- =====================================================

/*
NOTAS IMPORTANTES:

1. ✅ RLS ha sido desactivado en la tabla visitas
2. ✅ Todas las políticas han sido eliminadas
3. ⚠️  La tabla ahora es accesible sin restricciones de seguridad a nivel de fila
4. ⚠️  Asegúrate de tener validaciones de seguridad en el código de la aplicación
5. ⚠️  Si necesitas reactivar RLS, ejecuta el script correspondiente

PARA REACTIVAR RLS:
- Ejecutar: scripts/database/fix-rls-service-role-completo.sql
- O ejecutar: scripts/database/01-habilitar-rls-completo.sql
- O ejecutar: scripts/database/actualizar-permisos-visitas-trigger-externo.sql
*/




