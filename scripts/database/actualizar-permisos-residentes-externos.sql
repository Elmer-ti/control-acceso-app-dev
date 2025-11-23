-- =====================================================
-- SCRIPT: ACTUALIZAR PERMISOS TABLA RESIDENTES
-- Sistema de Control de Acceso V2
-- =====================================================
-- 
-- OBJETIVO:
-- Permitir INSERT y SELECT en la tabla residentes desde consultas externas
-- Mantener DELETE restringido solo a admins
--
-- IMPORTANTE: 
-- - Este script debe ejecutarse en Supabase SQL Editor
-- - Se requiere rol de superadmin
-- - Hacer backup antes de ejecutar
--
-- =====================================================

-- =====================================================
-- PARTE 1: ACTUALIZAR POLÍTICA SELECT
-- =====================================================
-- Permitir SELECT tanto para usuarios autenticados como para consultas externas (anon)

-- Eliminar política existente si existe
DROP POLICY IF EXISTS "residentes_select_authenticated" ON residentes;

-- Crear nueva política que permite SELECT a usuarios autenticados Y anónimos
CREATE POLICY "residentes_select_authenticated" ON residentes
  FOR SELECT
  USING (
    -- Permite a usuarios autenticados
    auth.role() = 'authenticated'
    -- O permite acceso anónimo (consultas externas)
    OR auth.role() = 'anon'
    -- O permite service_role (operaciones del servidor)
    OR auth.role() = 'service_role'
  );

-- =====================================================
-- PARTE 2: ACTUALIZAR POLÍTICA INSERT
-- =====================================================
-- Permitir INSERT tanto para admins/supervisores como para consultas externas

-- Eliminar política existente si existe
DROP POLICY IF EXISTS "residentes_insert_admin_supervisor" ON residentes;

-- Crear nueva política que permite INSERT a admins/supervisores Y consultas externas
CREATE POLICY "residentes_insert_admin_supervisor" ON residentes
  FOR INSERT
  WITH CHECK (
    -- Permite a admins y supervisores autenticados
    is_admin_or_supervisor()
    -- O permite acceso anónimo (consultas externas)
    OR auth.role() = 'anon'
    -- O permite service_role (operaciones del servidor)
    OR auth.role() = 'service_role'
  );

-- =====================================================
-- PARTE 3: MANTENER POLÍTICA UPDATE (sin cambios)
-- =====================================================
-- La política de UPDATE se mantiene igual (solo admins/supervisores)
-- No se modifica para mantener seguridad

-- =====================================================
-- PARTE 4: MANTENER POLÍTICA DELETE (sin cambios)
-- =====================================================
-- La política de DELETE se mantiene igual (solo admins)
-- Esto asegura que NO se pueda eliminar desde consultas externas

-- Verificar que la política DELETE existe y está correcta
DROP POLICY IF EXISTS "residentes_delete_admin" ON residentes;
CREATE POLICY "residentes_delete_admin" ON residentes
  FOR DELETE
  USING (is_admin());

-- =====================================================
-- PARTE 5: VERIFICACIÓN
-- =====================================================

-- Verificar políticas actuales en la tabla residentes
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

-- Verificar que RLS está habilitado
SELECT 
    tablename,
    rowsecurity as rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename = 'residentes';

-- =====================================================
-- FIN DEL SCRIPT
-- =====================================================

/*
NOTAS IMPORTANTES:

1. CONSULTAS EXTERNAS:
   - Las políticas ahora permiten acceso con rol 'anon' (anónimo)
   - Esto permite consultas desde aplicaciones externas sin autenticación
   - El service_role también tiene acceso (para operaciones del servidor)

2. SEGURIDAD:
   - DELETE sigue restringido solo a admins
   - UPDATE sigue restringido a admins/supervisores
   - SELECT e INSERT ahora son más permisivos para consultas externas

3. ALTERNATIVA MÁS RESTRICTIVA:
   Si necesitas más control sobre las consultas externas, puedes:
   - Usar service_role_key en tu aplicación externa (bypasea RLS)
   - Crear un rol específico para consultas externas
   - Implementar autenticación API con tokens

4. TESTING:
   - Probar SELECT desde cliente anónimo
   - Probar INSERT desde cliente anónimo
   - Verificar que DELETE sigue bloqueado para no-admins
   - Verificar que UPDATE sigue bloqueado para no-admins/supervisores

5. ROLLBACK:
   Si necesitas revertir estos cambios, ejecuta:
   - scripts/database/01-habilitar-rls-completo.sql (sección PARTE 5)
   - O restaura las políticas originales manualmente
*/









