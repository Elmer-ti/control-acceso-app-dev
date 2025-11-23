-- =====================================================
-- SCRIPT: BYPASSEAR RLS COMPLETAMENTE PARA SERVICE_ROLE
-- Sistema de Control de Acceso V2
-- =====================================================
-- 
-- OBJETIVO:
-- Crear políticas que permitan TODAS las operaciones desde service_role
-- sin depender de las funciones helper que pueden fallar
--
-- IMPORTANTE: 
-- - Este script debe ejecutarse en Supabase SQL Editor
-- - Se requiere rol de superadmin
-- - Hacer backup antes de ejecutar
--
-- =====================================================

-- =====================================================
-- PARTE 1: ACTUALIZAR POLÍTICAS DE RESIDENTES
-- Simplificar para permitir service_role directamente
-- =====================================================

-- Policy: SELECT - Permitir authenticated Y service_role
DROP POLICY IF EXISTS "residentes_select_authenticated" ON residentes;
CREATE POLICY "residentes_select_authenticated" ON residentes
  FOR SELECT
  USING (
    auth.role() = 'authenticated' 
    OR auth.role() = 'service_role'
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
DROP POLICY IF EXISTS "residentes_delete_admin" ON residentes;
CREATE POLICY "residentes_delete_admin" ON residentes
  FOR DELETE
  USING (
    auth.role() = 'service_role'
    OR is_admin()
  );

-- =====================================================
-- PARTE 2: VERIFICAR QUE LAS FUNCIONES PERMITEN SERVICE_ROLE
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
-- PARTE 3: VERIFICACIÓN
-- =====================================================

-- Verificar políticas actuales
SELECT 
    '=== POLÍTICAS DE RESIDENTES ===' as seccion;

SELECT 
    policyname,
    cmd as operacion,
    CASE 
        WHEN qual LIKE '%service_role%' OR with_check LIKE '%service_role%' THEN '✅ Incluye service_role'
        ELSE '❌ NO incluye service_role'
    END as estado,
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

-- Verificar funciones
SELECT 
    '=== FUNCIONES ===' as seccion;

SELECT 
    proname as funcion,
    CASE 
        WHEN prosrc LIKE '%service_role%' THEN '✅ Incluye service_role'
        ELSE '❌ NO incluye service_role'
    END as estado
FROM pg_proc
WHERE proname IN ('is_admin', 'is_admin_or_supervisor', 'is_authenticated')
ORDER BY proname;

-- =====================================================
-- FIN DEL SCRIPT
-- =====================================================

/*
NOTAS:

1. Este script simplifica las políticas para que service_role
   tenga acceso directo sin depender de funciones helper

2. Las políticas ahora verifican auth.role() = 'service_role' PRIMERO
   antes de llamar a las funciones helper

3. Esto asegura que service_role siempre tenga acceso, incluso si
   las funciones helper fallan por alguna razón

4. Si aún no funciona, puede ser necesario verificar:
   - Que el service_role_key esté configurado correctamente
   - Que supabaseAdmin esté usando el service_role_key
   - Los logs del servidor para ver el error exacto
*/






