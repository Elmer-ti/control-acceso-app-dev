-- =====================================================
-- SCRIPT DE ROLLBACK - DESHABILITAR ROW LEVEL SECURITY
-- Sistema de Control de Acceso V2
-- =====================================================
-- 
-- ⚠️  ADVERTENCIA: USO DE EMERGENCIA ÚNICAMENTE
-- 
-- Este script deshabilita completamente RLS y elimina todas
-- las políticas. Úsalo SOLO si:
-- 
-- 1. RLS está causando problemas críticos en producción
-- 2. Necesitas rollback inmediato para restaurar servicio
-- 3. Estás en ambiente de desarrollo/testing
-- 
-- NO USAR en producción sin un plan de mitigación
-- 
-- =====================================================

-- =====================================================
-- BACKUP: GUARDAR POLÍTICAS ACTUALES (OPCIONAL)
-- =====================================================

-- Descomenta estas líneas si quieres guardar las políticas antes de eliminarlas
/*
CREATE TABLE IF NOT EXISTS rls_policies_backup AS
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check,
    NOW() as backup_timestamp
FROM pg_policies
WHERE schemaname = 'public';

SELECT 'Backup de políticas creado en tabla: rls_policies_backup' as mensaje;
*/

-- =====================================================
-- PARTE 1: ELIMINAR TODAS LAS POLÍTICAS
-- =====================================================

-- TABLA: usuarios
DROP POLICY IF EXISTS "usuarios_select_own" ON usuarios;
DROP POLICY IF EXISTS "usuarios_insert_admin" ON usuarios;
DROP POLICY IF EXISTS "usuarios_update_own_or_admin" ON usuarios;
DROP POLICY IF EXISTS "usuarios_delete_admin" ON usuarios;

-- TABLA: roles
DROP POLICY IF EXISTS "roles_select_authenticated" ON roles;
DROP POLICY IF EXISTS "roles_insert_admin" ON roles;
DROP POLICY IF EXISTS "roles_update_admin" ON roles;
DROP POLICY IF EXISTS "roles_delete_admin" ON roles;

-- TABLA: perfiles
DROP POLICY IF EXISTS "perfiles_select_authenticated" ON perfiles;
DROP POLICY IF EXISTS "perfiles_insert_admin" ON perfiles;
DROP POLICY IF EXISTS "perfiles_update_admin" ON perfiles;
DROP POLICY IF EXISTS "perfiles_delete_admin" ON perfiles;

-- TABLA: residentes
DROP POLICY IF EXISTS "residentes_select_authenticated" ON residentes;
DROP POLICY IF EXISTS "residentes_insert_admin_supervisor" ON residentes;
DROP POLICY IF EXISTS "residentes_update_admin_supervisor" ON residentes;
DROP POLICY IF EXISTS "residentes_delete_admin" ON residentes;

-- TABLA: visitas
DROP POLICY IF EXISTS "visitas_select_authenticated" ON visitas;
DROP POLICY IF EXISTS "visitas_insert_authenticated" ON visitas;
DROP POLICY IF EXISTS "visitas_update_authenticated" ON visitas;
DROP POLICY IF EXISTS "visitas_delete_admin" ON visitas;

-- TABLA: entregas_servicios
DROP POLICY IF EXISTS "entregas_select_authenticated" ON entregas_servicios;
DROP POLICY IF EXISTS "entregas_insert_authenticated" ON entregas_servicios;
DROP POLICY IF EXISTS "entregas_update_authenticated" ON entregas_servicios;
DROP POLICY IF EXISTS "entregas_delete_admin" ON entregas_servicios;

-- TABLA: areas
DROP POLICY IF EXISTS "areas_select_authenticated" ON areas;
DROP POLICY IF EXISTS "areas_insert_admin" ON areas;
DROP POLICY IF EXISTS "areas_update_admin" ON areas;
DROP POLICY IF EXISTS "areas_delete_admin" ON areas;

-- TABLA: dispositivos
DROP POLICY IF EXISTS "dispositivos_select_authenticated" ON dispositivos;
DROP POLICY IF EXISTS "dispositivos_insert_admin" ON dispositivos;
DROP POLICY IF EXISTS "dispositivos_update_admin" ON dispositivos;
DROP POLICY IF EXISTS "dispositivos_delete_admin" ON dispositivos;

-- TABLA: permisos_acceso
DROP POLICY IF EXISTS "permisos_select_own_or_admin" ON permisos_acceso;
DROP POLICY IF EXISTS "permisos_insert_admin" ON permisos_acceso;
DROP POLICY IF EXISTS "permisos_update_admin" ON permisos_acceso;
DROP POLICY IF EXISTS "permisos_delete_admin" ON permisos_acceso;

-- TABLA: logs_acceso
DROP POLICY IF EXISTS "logs_select_own_or_admin" ON logs_acceso;
DROP POLICY IF EXISTS "logs_insert_authenticated" ON logs_acceso;
DROP POLICY IF EXISTS "logs_update_admin" ON logs_acceso;
DROP POLICY IF EXISTS "logs_delete_admin" ON logs_acceso;

-- TABLA: sesiones
DROP POLICY IF EXISTS "sesiones_select_own_or_admin" ON sesiones;
DROP POLICY IF EXISTS "sesiones_insert_authenticated" ON sesiones;
DROP POLICY IF EXISTS "sesiones_update_own_or_admin" ON sesiones;
DROP POLICY IF EXISTS "sesiones_delete_own_or_admin" ON sesiones;

-- TABLA: auditoria
DROP POLICY IF EXISTS "auditoria_select_admin" ON auditoria;
DROP POLICY IF EXISTS "auditoria_insert_system" ON auditoria;

-- TABLA: configuracion_sistema
DROP POLICY IF EXISTS "config_select_authenticated" ON configuracion_sistema;
DROP POLICY IF EXISTS "config_insert_admin" ON configuracion_sistema;
DROP POLICY IF EXISTS "config_update_admin" ON configuracion_sistema;
DROP POLICY IF EXISTS "config_delete_admin" ON configuracion_sistema;

-- =====================================================
-- PARTE 2: DESHABILITAR RLS EN TODAS LAS TABLAS
-- =====================================================

ALTER TABLE usuarios DISABLE ROW LEVEL SECURITY;
ALTER TABLE roles DISABLE ROW LEVEL SECURITY;
ALTER TABLE perfiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE residentes DISABLE ROW LEVEL SECURITY;
ALTER TABLE visitas DISABLE ROW LEVEL SECURITY;
ALTER TABLE entregas_servicios DISABLE ROW LEVEL SECURITY;
ALTER TABLE areas DISABLE ROW LEVEL SECURITY;
ALTER TABLE dispositivos DISABLE ROW LEVEL SECURITY;
ALTER TABLE permisos_acceso DISABLE ROW LEVEL SECURITY;
ALTER TABLE logs_acceso DISABLE ROW LEVEL SECURITY;
ALTER TABLE sesiones DISABLE ROW LEVEL SECURITY;
ALTER TABLE auditoria DISABLE ROW LEVEL SECURITY;
ALTER TABLE configuracion_sistema DISABLE ROW LEVEL SECURITY;

-- =====================================================
-- PARTE 3: ELIMINAR FUNCIONES HELPER (OPCIONAL)
-- =====================================================

-- Descomenta si quieres eliminar completamente las funciones helper
/*
DROP FUNCTION IF EXISTS is_admin();
DROP FUNCTION IF EXISTS is_admin_or_supervisor();
DROP FUNCTION IF EXISTS is_authenticated();
*/

-- =====================================================
-- VERIFICACIÓN DE ROLLBACK
-- =====================================================

-- Verificar que RLS está deshabilitado
SELECT 
    tablename,
    CASE 
        WHEN rowsecurity THEN '⚠️  AÚN HABILITADO'
        ELSE '✅ DESHABILITADO'
    END as estado_rls
FROM pg_tables
WHERE schemaname = 'public'
    AND tablename IN (
        'usuarios',
        'roles', 
        'perfiles',
        'residentes',
        'visitas',
        'entregas_servicios',
        'areas',
        'dispositivos',
        'permisos_acceso',
        'logs_acceso',
        'sesiones',
        'auditoria',
        'configuracion_sistema'
    )
ORDER BY tablename;

-- Verificar que no hay políticas activas
SELECT 
    COUNT(*) as politicas_restantes,
    CASE 
        WHEN COUNT(*) = 0 THEN '✅ TODAS LAS POLÍTICAS ELIMINADAS'
        ELSE '⚠️  AÚN HAY ' || COUNT(*) || ' POLÍTICAS'
    END as estado
FROM pg_policies
WHERE schemaname = 'public';

-- =====================================================
-- RESUMEN DEL ROLLBACK
-- =====================================================

SELECT 
    '🔄 ROLLBACK COMPLETADO' as resultado,
    NOW() as timestamp_rollback;

-- =====================================================
-- PRÓXIMOS PASOS DESPUÉS DEL ROLLBACK
-- =====================================================

/*
⚠️  ACCIONES REQUERIDAS POST-ROLLBACK:

1. SEGURIDAD COMPROMETIDA:
   - Sin RLS, TODOS los datos están accesibles
   - Implementar validaciones de seguridad en el código de la aplicación
   - Limitar el acceso a la base de datos

2. INVESTIGAR EL PROBLEMA:
   - Revisar logs para identificar qué causó el problema
   - Verificar qué política específica falló
   - Corregir el problema antes de reactivar RLS

3. PLAN DE REACTIVACIÓN:
   - Probar las políticas en ambiente de desarrollo
   - Implementar políticas gradualmente (tabla por tabla)
   - Ejecutar nuevamente el script 01-habilitar-rls-completo.sql

4. MONITOREO:
   - Monitorear logs de la aplicación
   - Verificar que no haya accesos no autorizados
   - Planear reimplementación de RLS lo antes posible

5. AUDITORÍA:
   - Documentar el incidente
   - Registrar cuánto tiempo estuvo sin RLS
   - Notificar al equipo de seguridad

COMANDOS ÚTILES:

-- Ver logs de errores recientes
SELECT * FROM pg_stat_activity 
WHERE state = 'active' AND query NOT LIKE '%pg_stat_activity%';

-- Ver usuarios conectados
SELECT usename, application_name, client_addr, state 
FROM pg_stat_activity 
WHERE datname = current_database();

-- Verificar permisos de tablas
SELECT grantee, table_name, privilege_type
FROM information_schema.table_privileges
WHERE table_schema = 'public';
*/

-- =====================================================
-- FIN DEL ROLLBACK
-- =====================================================

