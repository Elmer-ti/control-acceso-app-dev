-- =====================================================
-- SCRIPT: DESACTIVAR RLS EN TABLA RESIDENTES
-- Sistema de Control de Acceso V2
-- =====================================================
-- 
-- OBJETIVO:
-- Desactivar completamente Row Level Security (RLS) en la tabla residentes
-- y eliminar todas las políticas de seguridad asociadas
--
-- ⚠️  ADVERTENCIA: 
-- - Esto elimina TODA la seguridad a nivel de fila para residentes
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
    '=== ESTADO ACTUAL DE RLS EN RESIDENTES ===' as seccion;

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
  AND tablename = 'residentes';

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
  AND tablename = 'residentes'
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

-- Eliminar todas las políticas de residentes automáticamente
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN 
        SELECT policyname
        FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename = 'residentes'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON residentes', r.policyname);
        RAISE NOTICE 'Política eliminada: %', r.policyname;
    END LOOP;
    
    IF NOT FOUND THEN
        RAISE NOTICE 'No se encontraron políticas para eliminar';
    END IF;
END $$;

-- Eliminar políticas comunes manualmente (por si acaso)
DROP POLICY IF EXISTS "residentes_select_authenticated" ON residentes;
DROP POLICY IF EXISTS "residentes_select_all" ON residentes;
DROP POLICY IF EXISTS "residentes_insert_admin_supervisor" ON residentes;
DROP POLICY IF EXISTS "residentes_insert_authenticated" ON residentes;
DROP POLICY IF EXISTS "residentes_update_admin_supervisor" ON residentes;
DROP POLICY IF EXISTS "residentes_update_authenticated" ON residentes;
DROP POLICY IF EXISTS "residentes_delete_admin" ON residentes;
DROP POLICY IF EXISTS "residentes_delete_authenticated" ON residentes;

-- =====================================================
-- PARTE 3: DESHABILITAR RLS
-- =====================================================

SELECT 
    '=== DESHABILITANDO RLS ===' as seccion;

-- Deshabilitar RLS en la tabla residentes
ALTER TABLE residentes DISABLE ROW LEVEL SECURITY;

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
  AND tablename = 'residentes';

-- Verificar que no quedan políticas
SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '✅ NO HAY POLÍTICAS (CORRECTO)'
        ELSE '⚠️ AÚN HAY ' || COUNT(*) || ' POLÍTICAS'
    END as estado_politicas,
    COUNT(*) as total_politicas
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'residentes';

-- Mostrar resumen
SELECT 
    '=== RESUMEN ===' as seccion;

SELECT 
    'RLS desactivado en tabla residentes' as accion,
    'Todas las políticas han sido eliminadas' as resultado,
    'La tabla ahora es accesible sin restricciones RLS' as nota;

-- =====================================================
-- PARTE 5: PRUEBA DE ACCESO (OPCIONAL)
-- =====================================================

-- Descomentar estas líneas si quieres probar que el acceso funciona
/*
SELECT 
    '=== PRUEBA DE ACCESO ===' as seccion;

-- Contar residentes (debe funcionar sin restricciones)
SELECT 
    'SELECT' as operacion,
    COUNT(*) as total_residentes,
    '✅ Funciona correctamente' as resultado
FROM residentes;

-- Verificar permisos
SELECT 
    'Permisos de tabla' as tipo,
    grantee as rol,
    privilege_type as permiso
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND table_name = 'residentes'
ORDER BY grantee, privilege_type;
*/

-- =====================================================
-- FIN DEL SCRIPT
-- =====================================================

/*
NOTAS IMPORTANTES:

1. ✅ RLS ha sido desactivado en la tabla residentes
2. ✅ Todas las políticas han sido eliminadas
3. ⚠️  La tabla ahora es accesible sin restricciones de seguridad a nivel de fila
4. ⚠️  Asegúrate de tener validaciones de seguridad en el código de la aplicación
5. ⚠️  Si necesitas reactivar RLS, ejecuta el script correspondiente

PARA REACTIVAR RLS:
- Ejecutar: scripts/database/fix-rls-residentes-operaciones.sql
- O ejecutar: scripts/database/01-habilitar-rls-completo.sql
*/




