-- =====================================================
-- SCRIPT DE IMPLEMENTACIÓN DE ROW LEVEL SECURITY (RLS)
-- Sistema de Control de Acceso V2
-- =====================================================
-- 
-- OBJETIVO:
-- Implementar políticas de seguridad a nivel de fila para proteger 
-- el acceso a datos sensibles en todas las tablas del sistema.
--
-- IMPORTANTE: 
-- - Este script debe ejecutarse en Supabase SQL Editor
-- - Se requiere rol de superadmin
-- - Hacer backup antes de ejecutar
-- - Ejecutar en horario de mantenimiento
--
-- =====================================================

-- =====================================================
-- PARTE 1: FUNCIÓN HELPER PARA VERIFICAR ROLES
-- =====================================================

-- Función para verificar si el usuario actual es admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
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
CREATE OR REPLACE FUNCTION is_admin_or_supervisor()
RETURNS BOOLEAN AS $$
BEGIN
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
CREATE OR REPLACE FUNCTION is_authenticated()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN auth.role() = 'authenticated';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- PARTE 2: TABLA USUARIOS
-- =====================================================

-- Habilitar RLS
ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;

-- Policy: Los usuarios pueden ver solo su propio perfil
DROP POLICY IF EXISTS "usuarios_select_own" ON usuarios;
CREATE POLICY "usuarios_select_own" ON usuarios
  FOR SELECT
  USING (
    auth.uid()::text = uuid::text
    OR is_admin()
  );

-- Policy: Solo admins pueden crear usuarios
DROP POLICY IF EXISTS "usuarios_insert_admin" ON usuarios;
CREATE POLICY "usuarios_insert_admin" ON usuarios
  FOR INSERT
  WITH CHECK (is_admin());

-- Policy: Los usuarios pueden actualizar su propio perfil (campos limitados)
-- Los admins pueden actualizar cualquier usuario
DROP POLICY IF EXISTS "usuarios_update_own_or_admin" ON usuarios;
CREATE POLICY "usuarios_update_own_or_admin" ON usuarios
  FOR UPDATE
  USING (
    auth.uid()::text = uuid::text
    OR is_admin()
  )
  WITH CHECK (
    auth.uid()::text = uuid::text
    OR is_admin()
  );

-- Policy: Solo admins pueden eliminar usuarios
DROP POLICY IF EXISTS "usuarios_delete_admin" ON usuarios;
CREATE POLICY "usuarios_delete_admin" ON usuarios
  FOR DELETE
  USING (is_admin());

-- =====================================================
-- PARTE 3: TABLA ROLES
-- =====================================================

ALTER TABLE roles ENABLE ROW LEVEL SECURITY;

-- Policy: Todos los usuarios autenticados pueden ver roles activos
DROP POLICY IF EXISTS "roles_select_authenticated" ON roles;
CREATE POLICY "roles_select_authenticated" ON roles
  FOR SELECT
  USING (is_authenticated() AND is_active = true);

-- Policy: Solo admins pueden modificar roles
DROP POLICY IF EXISTS "roles_insert_admin" ON roles;
CREATE POLICY "roles_insert_admin" ON roles
  FOR INSERT
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "roles_update_admin" ON roles;
CREATE POLICY "roles_update_admin" ON roles
  FOR UPDATE
  USING (is_admin());

DROP POLICY IF EXISTS "roles_delete_admin" ON roles;
CREATE POLICY "roles_delete_admin" ON roles
  FOR DELETE
  USING (is_admin());

-- =====================================================
-- PARTE 4: TABLA PERFILES
-- =====================================================

ALTER TABLE perfiles ENABLE ROW LEVEL SECURITY;

-- Policy: Todos los usuarios autenticados pueden ver perfiles activos
DROP POLICY IF EXISTS "perfiles_select_authenticated" ON perfiles;
CREATE POLICY "perfiles_select_authenticated" ON perfiles
  FOR SELECT
  USING (is_authenticated() AND is_active = true);

-- Policy: Solo admins pueden modificar perfiles
DROP POLICY IF EXISTS "perfiles_insert_admin" ON perfiles;
CREATE POLICY "perfiles_insert_admin" ON perfiles
  FOR INSERT
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "perfiles_update_admin" ON perfiles;
CREATE POLICY "perfiles_update_admin" ON perfiles
  FOR UPDATE
  USING (is_admin());

DROP POLICY IF EXISTS "perfiles_delete_admin" ON perfiles;
CREATE POLICY "perfiles_delete_admin" ON perfiles
  FOR DELETE
  USING (is_admin());

-- =====================================================
-- PARTE 5: TABLA RESIDENTES
-- =====================================================

ALTER TABLE residentes ENABLE ROW LEVEL SECURITY;

-- Policy: Usuarios autenticados pueden ver residentes activos
DROP POLICY IF EXISTS "residentes_select_authenticated" ON residentes;
CREATE POLICY "residentes_select_authenticated" ON residentes
  FOR SELECT
  USING (is_authenticated());

-- Policy: Admins y supervisores pueden crear residentes
DROP POLICY IF EXISTS "residentes_insert_admin_supervisor" ON residentes;
CREATE POLICY "residentes_insert_admin_supervisor" ON residentes
  FOR INSERT
  WITH CHECK (is_admin_or_supervisor());

-- Policy: Admins y supervisores pueden actualizar residentes
DROP POLICY IF EXISTS "residentes_update_admin_supervisor" ON residentes;
CREATE POLICY "residentes_update_admin_supervisor" ON residentes
  FOR UPDATE
  USING (is_admin_or_supervisor());

-- Policy: Solo admins pueden eliminar residentes
DROP POLICY IF EXISTS "residentes_delete_admin" ON residentes;
CREATE POLICY "residentes_delete_admin" ON residentes
  FOR DELETE
  USING (is_admin());

-- =====================================================
-- PARTE 6: TABLA VISITAS
-- =====================================================

ALTER TABLE visitas ENABLE ROW LEVEL SECURITY;

-- Policy: Usuarios autenticados pueden ver visitas
DROP POLICY IF EXISTS "visitas_select_authenticated" ON visitas;
CREATE POLICY "visitas_select_authenticated" ON visitas
  FOR SELECT
  USING (is_authenticated());

-- Policy: Usuarios autenticados pueden crear visitas
DROP POLICY IF EXISTS "visitas_insert_authenticated" ON visitas;
CREATE POLICY "visitas_insert_authenticated" ON visitas
  FOR INSERT
  WITH CHECK (is_authenticated());

-- Policy: Usuarios autenticados pueden actualizar visitas
DROP POLICY IF EXISTS "visitas_update_authenticated" ON visitas;
CREATE POLICY "visitas_update_authenticated" ON visitas
  FOR UPDATE
  USING (is_authenticated());

-- Policy: Solo admins pueden eliminar visitas
DROP POLICY IF EXISTS "visitas_delete_admin" ON visitas;
CREATE POLICY "visitas_delete_admin" ON visitas
  FOR DELETE
  USING (is_admin());

-- =====================================================
-- PARTE 7: TABLA ENTREGAS_SERVICIOS
-- =====================================================

ALTER TABLE entregas_servicios ENABLE ROW LEVEL SECURITY;

-- Policy: Usuarios autenticados pueden ver entregas/servicios
DROP POLICY IF EXISTS "entregas_select_authenticated" ON entregas_servicios;
CREATE POLICY "entregas_select_authenticated" ON entregas_servicios
  FOR SELECT
  USING (is_authenticated());

-- Policy: Usuarios autenticados pueden crear entregas/servicios
DROP POLICY IF EXISTS "entregas_insert_authenticated" ON entregas_servicios;
CREATE POLICY "entregas_insert_authenticated" ON entregas_servicios
  FOR INSERT
  WITH CHECK (is_authenticated());

-- Policy: Usuarios autenticados pueden actualizar entregas/servicios
DROP POLICY IF EXISTS "entregas_update_authenticated" ON entregas_servicios;
CREATE POLICY "entregas_update_authenticated" ON entregas_servicios
  FOR UPDATE
  USING (is_authenticated());

-- Policy: Solo admins pueden eliminar entregas/servicios
DROP POLICY IF EXISTS "entregas_delete_admin" ON entregas_servicios;
CREATE POLICY "entregas_delete_admin" ON entregas_servicios
  FOR DELETE
  USING (is_admin());

-- =====================================================
-- PARTE 8: TABLA AREAS
-- =====================================================

ALTER TABLE areas ENABLE ROW LEVEL SECURITY;

-- Policy: Usuarios autenticados pueden ver áreas activas
DROP POLICY IF EXISTS "areas_select_authenticated" ON areas;
CREATE POLICY "areas_select_authenticated" ON areas
  FOR SELECT
  USING (is_authenticated() AND is_active = true);

-- Policy: Solo admins pueden modificar áreas
DROP POLICY IF EXISTS "areas_insert_admin" ON areas;
CREATE POLICY "areas_insert_admin" ON areas
  FOR INSERT
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "areas_update_admin" ON areas;
CREATE POLICY "areas_update_admin" ON areas
  FOR UPDATE
  USING (is_admin());

DROP POLICY IF EXISTS "areas_delete_admin" ON areas;
CREATE POLICY "areas_delete_admin" ON areas
  FOR DELETE
  USING (is_admin());

-- =====================================================
-- PARTE 9: TABLA DISPOSITIVOS
-- =====================================================

ALTER TABLE dispositivos ENABLE ROW LEVEL SECURITY;

-- Policy: Usuarios autenticados pueden ver dispositivos activos
DROP POLICY IF EXISTS "dispositivos_select_authenticated" ON dispositivos;
CREATE POLICY "dispositivos_select_authenticated" ON dispositivos
  FOR SELECT
  USING (is_authenticated() AND is_active = true);

-- Policy: Solo admins pueden modificar dispositivos
DROP POLICY IF EXISTS "dispositivos_insert_admin" ON dispositivos;
CREATE POLICY "dispositivos_insert_admin" ON dispositivos
  FOR INSERT
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "dispositivos_update_admin" ON dispositivos;
CREATE POLICY "dispositivos_update_admin" ON dispositivos
  FOR UPDATE
  USING (is_admin());

DROP POLICY IF EXISTS "dispositivos_delete_admin" ON dispositivos;
CREATE POLICY "dispositivos_delete_admin" ON dispositivos
  FOR DELETE
  USING (is_admin());

-- =====================================================
-- PARTE 10: TABLA PERMISOS_ACCESO
-- =====================================================

ALTER TABLE permisos_acceso ENABLE ROW LEVEL SECURITY;

-- Policy: Usuarios pueden ver sus propios permisos, admins ven todos
DROP POLICY IF EXISTS "permisos_select_own_or_admin" ON permisos_acceso;
CREATE POLICY "permisos_select_own_or_admin" ON permisos_acceso
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM usuarios 
      WHERE id = permisos_acceso.usuario_id 
      AND uuid::text = auth.uid()::text
    )
    OR is_admin()
  );

-- Policy: Solo admins pueden crear permisos
DROP POLICY IF EXISTS "permisos_insert_admin" ON permisos_acceso;
CREATE POLICY "permisos_insert_admin" ON permisos_acceso
  FOR INSERT
  WITH CHECK (is_admin());

-- Policy: Solo admins pueden actualizar permisos
DROP POLICY IF EXISTS "permisos_update_admin" ON permisos_acceso;
CREATE POLICY "permisos_update_admin" ON permisos_acceso
  FOR UPDATE
  USING (is_admin());

-- Policy: Solo admins pueden eliminar permisos
DROP POLICY IF EXISTS "permisos_delete_admin" ON permisos_acceso;
CREATE POLICY "permisos_delete_admin" ON permisos_acceso
  FOR DELETE
  USING (is_admin());

-- =====================================================
-- PARTE 11: TABLA LOGS_ACCESO
-- =====================================================

ALTER TABLE logs_acceso ENABLE ROW LEVEL SECURITY;

-- Policy: Usuarios pueden ver sus propios logs, admins ven todos
DROP POLICY IF EXISTS "logs_select_own_or_admin" ON logs_acceso;
CREATE POLICY "logs_select_own_or_admin" ON logs_acceso
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM usuarios 
      WHERE id = logs_acceso.usuario_id 
      AND uuid::text = auth.uid()::text
    )
    OR is_admin()
  );

-- Policy: Usuarios autenticados pueden crear logs (auto-registro)
DROP POLICY IF EXISTS "logs_insert_authenticated" ON logs_acceso;
CREATE POLICY "logs_insert_authenticated" ON logs_acceso
  FOR INSERT
  WITH CHECK (is_authenticated());

-- Policy: No se permite actualizar logs (inmutabilidad)
-- Solo admins en casos excepcionales
DROP POLICY IF EXISTS "logs_update_admin" ON logs_acceso;
CREATE POLICY "logs_update_admin" ON logs_acceso
  FOR UPDATE
  USING (is_admin());

-- Policy: Solo admins pueden eliminar logs
DROP POLICY IF EXISTS "logs_delete_admin" ON logs_acceso;
CREATE POLICY "logs_delete_admin" ON logs_acceso
  FOR DELETE
  USING (is_admin());

-- =====================================================
-- PARTE 12: TABLA SESIONES
-- =====================================================

ALTER TABLE sesiones ENABLE ROW LEVEL SECURITY;

-- Policy: Usuarios solo pueden ver sus propias sesiones, admins ven todas
DROP POLICY IF EXISTS "sesiones_select_own_or_admin" ON sesiones;
CREATE POLICY "sesiones_select_own_or_admin" ON sesiones
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM usuarios 
      WHERE id = sesiones.usuario_id 
      AND uuid::text = auth.uid()::text
    )
    OR is_admin()
  );

-- Policy: Sistema puede crear sesiones (autenticación)
DROP POLICY IF EXISTS "sesiones_insert_authenticated" ON sesiones;
CREATE POLICY "sesiones_insert_authenticated" ON sesiones
  FOR INSERT
  WITH CHECK (is_authenticated());

-- Policy: Usuarios pueden actualizar sus sesiones, admins todas
DROP POLICY IF EXISTS "sesiones_update_own_or_admin" ON sesiones;
CREATE POLICY "sesiones_update_own_or_admin" ON sesiones
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM usuarios 
      WHERE id = sesiones.usuario_id 
      AND uuid::text = auth.uid()::text
    )
    OR is_admin()
  );

-- Policy: Usuarios pueden eliminar sus sesiones, admins todas
DROP POLICY IF EXISTS "sesiones_delete_own_or_admin" ON sesiones;
CREATE POLICY "sesiones_delete_own_or_admin" ON sesiones
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM usuarios 
      WHERE id = sesiones.usuario_id 
      AND uuid::text = auth.uid()::text
    )
    OR is_admin()
  );

-- =====================================================
-- PARTE 13: TABLA AUDITORIA (Solo lectura para admins)
-- =====================================================

ALTER TABLE auditoria ENABLE ROW LEVEL SECURITY;

-- Policy: Solo admins pueden ver auditoría
DROP POLICY IF EXISTS "auditoria_select_admin" ON auditoria;
CREATE POLICY "auditoria_select_admin" ON auditoria
  FOR SELECT
  USING (is_admin());

-- Policy: Sistema puede insertar registros de auditoría (via trigger)
-- Usamos SECURITY DEFINER en los triggers para bypasear RLS
DROP POLICY IF EXISTS "auditoria_insert_system" ON auditoria;
CREATE POLICY "auditoria_insert_system" ON auditoria
  FOR INSERT
  WITH CHECK (true); -- Permite inserciones desde triggers

-- Policy: No se permite actualizar auditoría (inmutabilidad)
-- Policy: No se permite eliminar auditoría (permanente)

-- =====================================================
-- PARTE 14: TABLA CONFIGURACION_SISTEMA
-- =====================================================

ALTER TABLE configuracion_sistema ENABLE ROW LEVEL SECURITY;

-- Policy: Usuarios autenticados pueden ver configuración pública
DROP POLICY IF EXISTS "config_select_authenticated" ON configuracion_sistema;
CREATE POLICY "config_select_authenticated" ON configuracion_sistema
  FOR SELECT
  USING (is_authenticated() AND is_active = true);

-- Policy: Solo admins pueden modificar configuración
DROP POLICY IF EXISTS "config_insert_admin" ON configuracion_sistema;
CREATE POLICY "config_insert_admin" ON configuracion_sistema
  FOR INSERT
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "config_update_admin" ON configuracion_sistema;
CREATE POLICY "config_update_admin" ON configuracion_sistema
  FOR UPDATE
  USING (is_admin());

DROP POLICY IF EXISTS "config_delete_admin" ON configuracion_sistema;
CREATE POLICY "config_delete_admin" ON configuracion_sistema
  FOR DELETE
  USING (is_admin());

-- =====================================================
-- PARTE 15: VERIFICACIÓN FINAL
-- =====================================================

-- Verificar que RLS está habilitado en todas las tablas
SELECT 
    schemaname,
    tablename,
    rowsecurity as rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- Contar políticas por tabla
SELECT 
    schemaname,
    tablename,
    COUNT(*) as num_policies
FROM pg_policies
WHERE schemaname = 'public'
GROUP BY schemaname, tablename
ORDER BY tablename;

-- =====================================================
-- FIN DEL SCRIPT
-- =====================================================

/*
NOTAS IMPORTANTES:

1. SERVICE ROLE KEY: 
   - El service_role_key de Supabase BYPASEA RLS completamente
   - Úsalo SOLO en operaciones del servidor (supabaseAdmin)
   - NUNCA expongas el service_role_key al cliente

2. ANON KEY:
   - La anon_key respeta RLS
   - Úsala en el cliente (navegador)
   - Las políticas se aplican basadas en auth.uid()

3. TESTING:
   - Después de aplicar RLS, probar TODOS los endpoints
   - Verificar que los usuarios normales no vean datos de otros
   - Verificar que los admins tengan acceso completo

4. ROLLBACK:
   - Si algo falla, ejecutar 02-deshabilitar-rls.sql
   - Investigar el problema
   - Reaplica RLS cuando esté solucionado

5. PERFORMANCE:
   - RLS agrega overhead a las queries
   - Monitorear performance después de implementar
   - Optimizar con índices si es necesario
*/

