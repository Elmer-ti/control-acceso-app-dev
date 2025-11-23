-- =====================================================
-- SCRIPT: CORREGIR RLS PARA OPERACIONES DE RESIDENTES
-- Sistema de Control de Acceso V2
-- =====================================================
-- 
-- OBJETIVO:
-- Asegurar que service_role puede hacer UPDATE y DELETE en residentes
-- sin restricciones de RLS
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

-- Verificar si RLS está habilitado
SELECT 
    tablename,
    rowsecurity as rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename = 'residentes';

-- Verificar políticas actuales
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
-- PARTE 2: ACTUALIZAR FUNCIONES HELPER
-- =====================================================

-- Asegurar que is_admin() permite service_role
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  -- Si es service_role, permitir (bypassea RLS)
  IF auth.role() = 'service_role' THEN
    RETURN true;
  END IF;
  
  -- Verificar si el usuario autenticado es admin
  RETURN EXISTS (
    SELECT 1 FROM usuarios 
    WHERE uuid::text = auth.uid()::text 
    AND rol_id = 1
    AND estado = 'activo'
    AND is_active = true
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Asegurar que is_admin_or_supervisor() permite service_role
CREATE OR REPLACE FUNCTION is_admin_or_supervisor()
RETURNS BOOLEAN AS $$
BEGIN
  -- Si es service_role, permitir (bypassea RLS)
  IF auth.role() = 'service_role' THEN
    RETURN true;
  END IF;
  
  -- Verificar si el usuario autenticado es admin o supervisor
  RETURN EXISTS (
    SELECT 1 FROM usuarios 
    WHERE uuid::text = auth.uid()::text 
    AND rol_id IN (1, 2)
    AND estado = 'activo'
    AND is_active = true
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Asegurar que is_authenticated() permite service_role
CREATE OR REPLACE FUNCTION is_authenticated()
RETURNS BOOLEAN AS $$
BEGIN
  -- Permitir service_role y authenticated
  RETURN auth.role() = 'authenticated' OR auth.role() = 'service_role';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- PARTE 3: ACTUALIZAR POLÍTICAS DE RESIDENTES
-- =====================================================

-- Policy: SELECT - Permitir authenticated Y service_role
DROP POLICY IF EXISTS "residentes_select_authenticated" ON residentes;
CREATE POLICY "residentes_select_authenticated" ON residentes
  FOR SELECT
  USING (
    auth.role() = 'authenticated' 
    OR auth.role() = 'service_role'
    OR is_authenticated()
  );

-- Policy: INSERT - Permitir admin/supervisor Y service_role
DROP POLICY IF EXISTS "residentes_insert_admin_supervisor" ON residentes;
CREATE POLICY "residentes_insert_admin_supervisor" ON residentes
  FOR INSERT
  WITH CHECK (
    auth.role() = 'service_role'
    OR is_admin_or_supervisor()
  );

-- Policy: UPDATE - Permitir admin/supervisor Y service_role
-- IMPORTANTE: Esta política debe permitir service_role explícitamente
DROP POLICY IF EXISTS "residentes_update_admin_supervisor" ON residentes;
CREATE POLICY "residentes_update_admin_supervisor" ON residentes
  FOR UPDATE
  USING (
    auth.role() = 'service_role'
    OR is_admin_or_supervisor()
  )
  WITH CHECK (
    auth.role() = 'service_role'
    OR is_admin_or_supervisor()
  );

-- Policy: DELETE - Permitir admin Y service_role
-- IMPORTANTE: Esta política debe permitir service_role explícitamente
DROP POLICY IF EXISTS "residentes_delete_admin" ON residentes;
CREATE POLICY "residentes_delete_admin" ON residentes
  FOR DELETE
  USING (
    auth.role() = 'service_role'
    OR is_admin()
  );

-- =====================================================
-- PARTE 4: VERIFICACIÓN FINAL
-- =====================================================

-- Verificar políticas actualizadas
SELECT 
    '=== POLÍTICAS ACTUALIZADAS ===' as seccion;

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
-- FIN DEL SCRIPT
-- =====================================================

/*
NOTAS:
1. Este script asegura que service_role puede hacer todas las operaciones
2. Las políticas UPDATE y DELETE ahora permiten explícitamente service_role
3. Si aún hay problemas, verificar que supabaseAdmin esté usando service_role key
4. Los logs del servidor mostrarán errores específicos si RLS sigue bloqueando
*/






