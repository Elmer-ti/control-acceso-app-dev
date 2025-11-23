-- =====================================================
-- SCRIPT: CORREGIR RLS PARA PERMITIR SERVICE_ROLE
-- Sistema de Control de Acceso V2
-- =====================================================
-- 
-- OBJETIVO:
-- Corregir las funciones helper y políticas RLS para permitir
-- operaciones desde service_role (supabaseAdmin) en la tabla residentes
--
-- PROBLEMA:
-- Las funciones is_admin(), is_admin_or_supervisor() e is_authenticated()
-- dependen de auth.uid() y auth.role(), pero cuando se usa service_role,
-- auth.uid() es NULL y auth.role() es 'service_role', no 'authenticated'
--
-- SOLUCIÓN:
-- Modificar las funciones para que también permitan service_role
-- y actualizar las políticas para que explícitamente permitan service_role
--
-- IMPORTANTE: 
-- - Este script debe ejecutarse en Supabase SQL Editor
-- - Se requiere rol de superadmin
-- - Hacer backup antes de ejecutar
--
-- =====================================================

-- =====================================================
-- PARTE 1: ACTUALIZAR FUNCIONES HELPER
-- =====================================================

-- Función para verificar si el usuario actual es admin
-- Ahora también retorna true si el rol es service_role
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

-- Función para verificar si el usuario actual es admin o supervisor
-- Ahora también retorna true si el rol es service_role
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

-- Función para verificar si el usuario está autenticado
-- Ahora también retorna true si el rol es service_role
CREATE OR REPLACE FUNCTION is_authenticated()
RETURNS BOOLEAN AS $$
BEGIN
  -- Permitir service_role y authenticated
  RETURN auth.role() = 'authenticated' OR auth.role() = 'service_role';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- PARTE 2: ACTUALIZAR POLÍTICAS DE RESIDENTES
-- =====================================================

-- Policy: Usuarios autenticados Y service_role pueden ver residentes
DROP POLICY IF EXISTS "residentes_select_authenticated" ON residentes;
CREATE POLICY "residentes_select_authenticated" ON residentes
  FOR SELECT
  USING (
    is_authenticated() 
    OR auth.role() = 'service_role'
  );

-- Policy: Admins, supervisores Y service_role pueden crear residentes
DROP POLICY IF EXISTS "residentes_insert_admin_supervisor" ON residentes;
CREATE POLICY "residentes_insert_admin_supervisor" ON residentes
  FOR INSERT
  WITH CHECK (
    is_admin_or_supervisor() 
    OR auth.role() = 'service_role'
  );

-- Policy: Admins, supervisores Y service_role pueden actualizar residentes
DROP POLICY IF EXISTS "residentes_update_admin_supervisor" ON residentes;
CREATE POLICY "residentes_update_admin_supervisor" ON residentes
  FOR UPDATE
  USING (
    is_admin_or_supervisor() 
    OR auth.role() = 'service_role'
  )
  WITH CHECK (
    is_admin_or_supervisor() 
    OR auth.role() = 'service_role'
  );

-- Policy: Admins Y service_role pueden eliminar residentes
DROP POLICY IF EXISTS "residentes_delete_admin" ON residentes;
CREATE POLICY "residentes_delete_admin" ON residentes
  FOR DELETE
  USING (
    is_admin() 
    OR auth.role() = 'service_role'
  );

-- =====================================================
-- PARTE 3: VERIFICACIÓN
-- =====================================================

-- Verificar que las funciones están actualizadas
SELECT 
    proname as funcion,
    prosrc as codigo
FROM pg_proc
WHERE proname IN ('is_admin', 'is_admin_or_supervisor', 'is_authenticated')
ORDER BY proname;

-- Verificar políticas de residentes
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
NOTAS IMPORTANTES:

1. SERVICE_ROLE:
   - El service_role_key de Supabase DEBERÍA bypassear RLS automáticamente
   - Sin embargo, si las políticas usan funciones que dependen de auth.uid(),
   - estas funciones pueden fallar cuando auth.uid() es NULL
   - Por eso modificamos las funciones para que explícitamente permitan service_role

2. SEGURIDAD:
   - Aunque permitimos service_role en las políticas, esto es seguro porque:
   - El service_role_key NUNCA debe exponerse al cliente
   - Solo se usa en operaciones del servidor (API routes)
   - Las validaciones de permisos se hacen en el código de la aplicación

3. TESTING:
   - Después de ejecutar este script, probar:
   - Eliminar un residente desde la app
   - Actualizar un residente desde la app
   - Crear un residente desde la app
   - Verificar que los logs no muestren errores de RLS

4. OTRAS TABLAS:
   - Si otras tablas tienen el mismo problema, aplicar el mismo patrón:
   - Modificar las funciones helper para permitir service_role
   - Actualizar las políticas para incluir OR auth.role() = 'service_role'
*/






