-- =====================================================
-- SCRIPT: ACTUALIZAR PERMISOS TABLA VISITAS PARA TRIGGER EXTERNO
-- Sistema de Control de Acceso V2
-- =====================================================
-- 
-- OBJETIVO:
-- Permitir INSERT en la tabla visitas desde triggers que se ejecutan
-- cuando se insertan registros en la tabla externa entradasalida
-- Mantener DELETE restringido solo a admins
--
-- IMPORTANTE: 
-- - Este script debe ejecutarse en Supabase SQL Editor
-- - Se requiere rol de superadmin
-- - Hacer backup antes de ejecutar
-- - Este script resuelve el error de RLS cuando el trigger se ejecuta externamente
--
-- =====================================================

-- =====================================================
-- PARTE 1: ACTUALIZAR POLÍTICA SELECT
-- =====================================================
-- Permitir SELECT tanto para usuarios autenticados como para consultas externas (anon)

-- Eliminar política existente si existe
DROP POLICY IF EXISTS "visitas_select_authenticated" ON visitas;

-- Crear nueva política que permite SELECT a usuarios autenticados Y anónimos
CREATE POLICY "visitas_select_authenticated" ON visitas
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
-- Permitir INSERT tanto para usuarios autenticados como para triggers externos

-- Eliminar política existente si existe
DROP POLICY IF EXISTS "visitas_insert_authenticated" ON visitas;

-- Crear nueva política que permite INSERT a usuarios autenticados Y triggers externos
CREATE POLICY "visitas_insert_authenticated" ON visitas
  FOR INSERT
  WITH CHECK (
    -- Permite a usuarios autenticados
    auth.role() = 'authenticated'
    -- O permite acceso anónimo (triggers desde tabla externa entradasalida)
    OR auth.role() = 'anon'
    -- O permite service_role (operaciones del servidor y triggers)
    OR auth.role() = 'service_role'
  );

-- =====================================================
-- PARTE 3: ACTUALIZAR POLÍTICA UPDATE
-- =====================================================
-- Permitir UPDATE para usuarios autenticados y triggers externos

-- Eliminar política existente si existe
DROP POLICY IF EXISTS "visitas_update_authenticated" ON visitas;

-- Crear nueva política que permite UPDATE a usuarios autenticados Y triggers externos
CREATE POLICY "visitas_update_authenticated" ON visitas
  FOR UPDATE
  USING (
    -- Permite a usuarios autenticados
    auth.role() = 'authenticated'
    -- O permite acceso anónimo (triggers desde tabla externa entradasalida)
    OR auth.role() = 'anon'
    -- O permite service_role (operaciones del servidor y triggers)
    OR auth.role() = 'service_role'
  );

-- =====================================================
-- PARTE 4: MANTENER POLÍTICA DELETE (sin cambios)
-- =====================================================
-- La política de DELETE se mantiene igual (solo admins)
-- Esto asegura que NO se pueda eliminar desde consultas externas

-- Verificar que la política DELETE existe y está correcta
DROP POLICY IF EXISTS "visitas_delete_admin" ON visitas;
CREATE POLICY "visitas_delete_admin" ON visitas
  FOR DELETE
  USING (is_admin());

-- =====================================================
-- PARTE 5: ACTUALIZAR FUNCIONES DEL TRIGGER CON SECURITY DEFINER
-- =====================================================
-- Asegurar que las funciones del trigger tengan permisos elevados
-- para poder insertar en visitas sin problemas de RLS

-- Actualizar función sync_entradasalida_to_visitas_simple (si existe)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_proc 
        WHERE proname = 'sync_entradasalida_to_visitas_simple'
        AND pronamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
    ) THEN
        ALTER FUNCTION sync_entradasalida_to_visitas_simple() SECURITY DEFINER;
        RAISE NOTICE '✅ Función sync_entradasalida_to_visitas_simple actualizada con SECURITY DEFINER';
    END IF;
END $$;

-- Actualizar función sync_entradasalida_to_visitas_insert (si existe)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_proc 
        WHERE proname = 'sync_entradasalida_to_visitas_insert'
        AND pronamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
    ) THEN
        ALTER FUNCTION sync_entradasalida_to_visitas_insert() SECURITY DEFINER;
        RAISE NOTICE '✅ Función sync_entradasalida_to_visitas_insert actualizada con SECURITY DEFINER';
    END IF;
END $$;

-- Actualizar función sync_entradasalida_to_visitas_update (si existe)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_proc 
        WHERE proname = 'sync_entradasalida_to_visitas_update'
        AND pronamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
    ) THEN
        ALTER FUNCTION sync_entradasalida_to_visitas_update() SECURITY DEFINER;
        RAISE NOTICE '✅ Función sync_entradasalida_to_visitas_update actualizada con SECURITY DEFINER';
    END IF;
END $$;

-- Actualizar función trigger_sincronizar_visita (si existe)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_proc 
        WHERE proname = 'trigger_sincronizar_visita'
        AND pronamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
    ) THEN
        ALTER FUNCTION trigger_sincronizar_visita() SECURITY DEFINER;
        RAISE NOTICE '✅ Función trigger_sincronizar_visita actualizada con SECURITY DEFINER';
    END IF;
END $$;

-- Actualizar función trigger_sincronizar_visita_insert_corregido (si existe)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_proc 
        WHERE proname = 'trigger_sincronizar_visita_insert_corregido'
        AND pronamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
    ) THEN
        ALTER FUNCTION trigger_sincronizar_visita_insert_corregido() SECURITY DEFINER;
        RAISE NOTICE '✅ Función trigger_sincronizar_visita_insert_corregido actualizada con SECURITY DEFINER';
    END IF;
END $$;

-- Actualizar función trigger_sincronizar_visita_update_corregido (si existe)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_proc 
        WHERE proname = 'trigger_sincronizar_visita_update_corregido'
        AND pronamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
    ) THEN
        ALTER FUNCTION trigger_sincronizar_visita_update_corregido() SECURITY DEFINER;
        RAISE NOTICE '✅ Función trigger_sincronizar_visita_update_corregido actualizada con SECURITY DEFINER';
    END IF;
END $$;

-- =====================================================
-- PARTE 6: VERIFICACIÓN
-- =====================================================

-- Verificar políticas actuales en la tabla visitas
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

-- Verificar que RLS está habilitado
SELECT 
    tablename,
    rowsecurity as rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename = 'visitas';

-- Verificar funciones del trigger y sus permisos
SELECT 
    p.proname as nombre_funcion,
    CASE 
        WHEN p.prosecdef THEN 'SECURITY DEFINER'
        ELSE 'SECURITY INVOKER'
    END as tipo_seguridad,
    pg_get_functiondef(p.oid) LIKE '%SECURITY DEFINER%' as tiene_security_definer
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public'
  AND p.proname LIKE '%sync_entradasalida%'
     OR p.proname LIKE '%trigger_sincronizar_visita%'
ORDER BY p.proname;

-- Verificar triggers activos en entradasalida
SELECT 
    trigger_name,
    event_manipulation,
    action_timing,
    action_statement
FROM information_schema.triggers
WHERE event_object_table = 'entradasalida'
  AND event_object_schema = 'public'
ORDER BY trigger_name;

-- =====================================================
-- FIN DEL SCRIPT
-- =====================================================

/*
NOTAS IMPORTANTES:

1. TRIGGERS EXTERNOS:
   - Las políticas ahora permiten acceso con rol 'anon' (anónimo)
   - Esto permite que los triggers desde la tabla externa entradasalida
     puedan insertar en visitas sin problemas de RLS
   - El service_role también tiene acceso (para operaciones del servidor)

2. SECURITY DEFINER:
   - Las funciones del trigger ahora tienen SECURITY DEFINER
   - Esto permite que se ejecuten con permisos del propietario de la función
   - Bypasea RLS cuando se ejecuta desde triggers externos

3. SEGURIDAD:
   - DELETE sigue restringido solo a admins
   - SELECT, INSERT y UPDATE ahora son más permisivos para triggers externos
   - Las funciones del trigger solo pueden insertar/actualizar visitas,
     no pueden hacer otras operaciones peligrosas

4. TESTING:
   - Probar inserción desde tabla externa entradasalida
   - Verificar que el trigger se ejecuta correctamente
   - Verificar que se crean registros en visitas
   - Verificar que DELETE sigue bloqueado para no-admins

5. ROLLBACK:
   Si necesitas revertir estos cambios, ejecuta:
   - scripts/database/01-habilitar-rls-completo.sql (sección PARTE 6)
   - O restaura las políticas originales manualmente
   - Remover SECURITY DEFINER de las funciones del trigger
*/








