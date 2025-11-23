-- =====================================================
-- SCRIPT: CORREGIR RLS PARA PERMITIR SERVICE_ROLE (TODAS LAS TABLAS)
-- Sistema de Control de Acceso V2
-- =====================================================
-- 
-- OBJETIVO:
-- Corregir las funciones helper y políticas RLS para permitir
-- operaciones desde service_role (supabaseAdmin) en TODAS las tablas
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
-- PARTE 3: ACTUALIZAR POLÍTICAS DE VISITAS
-- =====================================================

-- Policy: Usuarios autenticados Y service_role pueden ver visitas
DROP POLICY IF EXISTS "visitas_select_authenticated" ON visitas;
CREATE POLICY "visitas_select_authenticated" ON visitas
  FOR SELECT
  USING (
    is_authenticated() 
    OR auth.role() = 'service_role'
  );

-- Policy: Usuarios autenticados Y service_role pueden crear visitas
DROP POLICY IF EXISTS "visitas_insert_authenticated" ON visitas;
CREATE POLICY "visitas_insert_authenticated" ON visitas
  FOR INSERT
  WITH CHECK (
    is_authenticated() 
    OR auth.role() = 'service_role'
  );

-- Policy: Usuarios autenticados Y service_role pueden actualizar visitas
DROP POLICY IF EXISTS "visitas_update_authenticated" ON visitas;
CREATE POLICY "visitas_update_authenticated" ON visitas
  FOR UPDATE
  USING (
    is_authenticated() 
    OR auth.role() = 'service_role'
  )
  WITH CHECK (
    is_authenticated() 
    OR auth.role() = 'service_role'
  );

-- Policy: Admins Y service_role pueden eliminar visitas
DROP POLICY IF EXISTS "visitas_delete_admin" ON visitas;
CREATE POLICY "visitas_delete_admin" ON visitas
  FOR DELETE
  USING (
    is_admin() 
    OR auth.role() = 'service_role'
  );

-- =====================================================
-- PARTE 4: ACTUALIZAR POLÍTICAS DE ENTREGAS_SERVICIOS
-- =====================================================

-- Policy: Usuarios autenticados Y service_role pueden ver entregas/servicios
DROP POLICY IF EXISTS "entregas_select_authenticated" ON entregas_servicios;
CREATE POLICY "entregas_select_authenticated" ON entregas_servicios
  FOR SELECT
  USING (
    is_authenticated() 
    OR auth.role() = 'service_role'
  );

-- Policy: Usuarios autenticados Y service_role pueden crear entregas/servicios
DROP POLICY IF EXISTS "entregas_insert_authenticated" ON entregas_servicios;
CREATE POLICY "entregas_insert_authenticated" ON entregas_servicios
  FOR INSERT
  WITH CHECK (
    is_authenticated() 
    OR auth.role() = 'service_role'
  );

-- Policy: Usuarios autenticados Y service_role pueden actualizar entregas/servicios
DROP POLICY IF EXISTS "entregas_update_authenticated" ON entregas_servicios;
CREATE POLICY "entregas_update_authenticated" ON entregas_servicios
  FOR UPDATE
  USING (
    is_authenticated() 
    OR auth.role() = 'service_role'
  )
  WITH CHECK (
    is_authenticated() 
    OR auth.role() = 'service_role'
  );

-- Policy: Admins Y service_role pueden eliminar entregas/servicios
DROP POLICY IF EXISTS "entregas_delete_admin" ON entregas_servicios;
CREATE POLICY "entregas_delete_admin" ON entregas_servicios
  FOR DELETE
  USING (
    is_admin() 
    OR auth.role() = 'service_role'
  );

-- =====================================================
-- PARTE 5: ACTUALIZAR POLÍTICAS DE USUARIOS
-- =====================================================

-- Policy: Usuarios pueden ver su propio perfil O si son admin O service_role
DROP POLICY IF EXISTS "usuarios_select_own" ON usuarios;
CREATE POLICY "usuarios_select_own" ON usuarios
  FOR SELECT
  USING (
    auth.uid()::text = uuid::text 
    OR is_admin() 
    OR auth.role() = 'service_role'
  );

-- Policy: Solo admins O service_role pueden crear usuarios
DROP POLICY IF EXISTS "usuarios_insert_admin" ON usuarios;
CREATE POLICY "usuarios_insert_admin" ON usuarios
  FOR INSERT
  WITH CHECK (
    is_admin() 
    OR auth.role() = 'service_role'
  );

-- Policy: Usuarios pueden actualizar su propio perfil O si son admin O service_role
DROP POLICY IF EXISTS "usuarios_update_own_or_admin" ON usuarios;
CREATE POLICY "usuarios_update_own_or_admin" ON usuarios
  FOR UPDATE
  USING (
    auth.uid()::text = uuid::text 
    OR is_admin() 
    OR auth.role() = 'service_role'
  )
  WITH CHECK (
    auth.uid()::text = uuid::text 
    OR is_admin() 
    OR auth.role() = 'service_role'
  );

-- Policy: Solo admins O service_role pueden eliminar usuarios
DROP POLICY IF EXISTS "usuarios_delete_admin" ON usuarios;
CREATE POLICY "usuarios_delete_admin" ON usuarios
  FOR DELETE
  USING (
    is_admin() 
    OR auth.role() = 'service_role'
  );

-- =====================================================
-- PARTE 6: VERIFICACIÓN
-- =====================================================

-- Verificar que las funciones están actualizadas
SELECT 
    proname as funcion,
    CASE 
        WHEN prosrc LIKE '%service_role%' THEN '✅ Actualizada'
        ELSE '❌ Necesita actualización'
    END as estado
FROM pg_proc
WHERE proname IN ('is_admin', 'is_admin_or_supervisor', 'is_authenticated')
ORDER BY proname;

-- Verificar políticas de todas las tablas principales
SELECT 
    tablename,
    policyname,
    cmd as operacion,
    CASE 
        WHEN qual LIKE '%service_role%' OR with_check LIKE '%service_role%' THEN '✅ Incluye service_role'
        ELSE '⚠️ No incluye service_role explícitamente'
    END as estado
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('residentes', 'visitas', 'entregas_servicios', 'usuarios')
ORDER BY tablename, 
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
   - Si hay otras tablas con problemas similares, aplicar el mismo patrón:
   - Modificar las funciones helper para permitir service_role
   - Actualizar las políticas para incluir OR auth.role() = 'service_role'
*/






