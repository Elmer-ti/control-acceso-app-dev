-- =====================================================
-- SCRIPT: DESHABILITAR RLS EN TODAS LAS TABLAS
-- Sistema de Control de Acceso V2
-- =====================================================
-- 
-- OBJETIVO:
-- Deshabilitar completamente RLS en TODAS las tablas del sistema
-- y eliminar todas las políticas de seguridad
--
-- ⚠️  ADVERTENCIA: 
-- - Esto elimina TODA la seguridad a nivel de base de datos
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
-- PARTE 1: ELIMINAR TODAS LAS POLÍTICAS AUTOMÁTICAMENTE
-- =====================================================

-- Eliminar TODAS las políticas de todas las tablas en el schema public
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN 
        SELECT schemaname, tablename, policyname
        FROM pg_policies
        WHERE schemaname = 'public'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', 
            r.policyname, r.schemaname, r.tablename);
        RAISE NOTICE 'Política eliminada: %.%.%', r.schemaname, r.tablename, r.policyname;
    END LOOP;
END $$;

-- =====================================================
-- PARTE 2: DESHABILITAR RLS EN TODAS LAS TABLAS
-- =====================================================

-- Deshabilitar RLS en todas las tablas del schema public
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN 
        SELECT tablename
        FROM pg_tables
        WHERE schemaname = 'public'
        AND rowsecurity = true  -- Solo las que tienen RLS habilitado
    LOOP
        EXECUTE format('ALTER TABLE %I DISABLE ROW LEVEL SECURITY', r.tablename);
        RAISE NOTICE 'RLS deshabilitado en: %', r.tablename;
    END LOOP;
END $$;

-- =====================================================
-- PARTE 3: DESHABILITAR RLS EN TABLAS ESPECÍFICAS (POR SI ACASO)
-- =====================================================

-- Deshabilitar RLS en tablas principales (por si la parte 2 no las cubrió todas)
ALTER TABLE IF EXISTS usuarios DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS roles DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS perfiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS residentes DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS visitas DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS entregas_servicios DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS areas DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS dispositivos DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS permisos_acceso DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS logs_acceso DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS sesiones DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS auditoria DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS configuracion_sistema DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS entradasalida DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS visitas_externas DISABLE ROW LEVEL SECURITY;

-- =====================================================
-- PARTE 4: VERIFICACIÓN
-- =====================================================

-- Verificar que RLS está deshabilitado en todas las tablas
SELECT 
    '=== ESTADO DE RLS ===' as seccion;

SELECT 
    tablename,
    CASE 
        WHEN rowsecurity THEN '❌ AÚN HABILITADO'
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
        'configuracion_sistema',
        'entradasalida',
        'visitas_externas'
    )
ORDER BY tablename;

-- Verificar que no hay políticas activas
SELECT 
    '=== POLÍTICAS RESTANTES ===' as seccion;

SELECT 
    COUNT(*) as politicas_restantes,
    CASE 
        WHEN COUNT(*) = 0 THEN '✅ TODAS LAS POLÍTICAS ELIMINADAS'
        ELSE '⚠️  AÚN HAY ' || COUNT(*) || ' POLÍTICAS'
    END as estado
FROM pg_policies
WHERE schemaname = 'public';

-- Si hay políticas restantes, mostrarlas
SELECT 
    '=== LISTA DE POLÍTICAS RESTANTES ===' as seccion;

SELECT 
    tablename,
    policyname,
    cmd as operacion
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

-- =====================================================
-- PARTE 5: RESUMEN
-- =====================================================

SELECT 
    '=== RESUMEN ===' as seccion;

SELECT 
    (SELECT COUNT(*) FROM pg_tables WHERE schemaname = 'public' AND rowsecurity = false) as tablas_sin_rls,
    (SELECT COUNT(*) FROM pg_tables WHERE schemaname = 'public' AND rowsecurity = true) as tablas_con_rls,
    (SELECT COUNT(*) FROM pg_policies WHERE schemaname = 'public') as politicas_restantes,
    CASE 
        WHEN (SELECT COUNT(*) FROM pg_tables WHERE schemaname = 'public' AND rowsecurity = true) = 0 
         AND (SELECT COUNT(*) FROM pg_policies WHERE schemaname = 'public') = 0
        THEN '✅ RLS COMPLETAMENTE DESHABILITADO'
        ELSE '⚠️  REVISAR ESTADO'
    END as resultado_final;

-- =====================================================
-- FIN DEL SCRIPT
-- =====================================================

/*
NOTAS IMPORTANTES:

1. SEGURIDAD:
   - Sin RLS, TODOS los datos están accesibles desde cualquier conexión
   - Asegúrate de tener validaciones de seguridad en el código de la aplicación
   - Limita el acceso a la base de datos usando firewalls y autenticación

2. PRÓXIMOS PASOS:
   - Probar que las operaciones funcionan correctamente
   - Verificar que no hay errores en los logs
   - Considerar implementar validaciones de seguridad en el código

3. REACTIVAR RLS (cuando sea necesario):
   - Ejecutar: scripts/database/01-habilitar-rls-completo.sql
   - O crear políticas personalizadas según tus necesidades

4. MONITOREO:
   - Monitorear logs de la aplicación
   - Verificar que no haya accesos no autorizados
   - Planear reimplementación de RLS cuando sea posible
*/






