-- =====================================================
-- SCRIPT DE VERIFICACIÓN DE ROW LEVEL SECURITY (RLS)
-- Sistema de Control de Acceso V2
-- =====================================================
-- 
-- PROPÓSITO:
-- Verificar que todas las políticas RLS estén correctamente 
-- implementadas y funcionando según lo esperado
--
-- USO:
-- Ejecutar en Supabase SQL Editor después de implementar RLS
-- 
-- =====================================================

-- =====================================================
-- VERIFICACIÓN 1: RLS HABILITADO EN TODAS LAS TABLAS
-- =====================================================

SELECT 
    '✅ VERIFICACIÓN 1: RLS Habilitado' as verificacion;

SELECT 
    schemaname,
    tablename,
    CASE 
        WHEN rowsecurity THEN '✅ HABILITADO'
        ELSE '❌ DESHABILITADO'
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

-- =====================================================
-- VERIFICACIÓN 2: CONTEO DE POLÍTICAS POR TABLA
-- =====================================================

SELECT 
    '✅ VERIFICACIÓN 2: Políticas por Tabla' as verificacion;

SELECT 
    tablename,
    COUNT(*) as num_politicas,
    CASE 
        WHEN COUNT(*) >= 3 THEN '✅ COMPLETO'
        WHEN COUNT(*) > 0 THEN '⚠️  INCOMPLETO'
        ELSE '❌ SIN POLÍTICAS'
    END as estado
FROM pg_policies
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
GROUP BY tablename
ORDER BY tablename;

-- =====================================================
-- VERIFICACIÓN 3: DETALLE DE TODAS LAS POLÍTICAS
-- =====================================================

SELECT 
    '✅ VERIFICACIÓN 3: Detalle de Políticas' as verificacion;

SELECT 
    tablename,
    policyname,
    cmd as operacion,
    permissive as tipo,
    roles,
    CASE 
        WHEN qual IS NOT NULL THEN '✅ Con restricciones'
        ELSE '⚠️  Sin restricciones'
    END as tiene_restricciones
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, cmd;

-- =====================================================
-- VERIFICACIÓN 4: FUNCIONES HELPER
-- =====================================================

SELECT 
    '✅ VERIFICACIÓN 4: Funciones Helper' as verificacion;

SELECT 
    routine_name as funcion,
    CASE 
        WHEN routine_name IN ('is_admin', 'is_admin_or_supervisor', 'is_authenticated') 
        THEN '✅ EXISTE'
        ELSE '⚠️  NO ESPERADA'
    END as estado
FROM information_schema.routines
WHERE routine_schema = 'public'
    AND routine_name IN ('is_admin', 'is_admin_or_supervisor', 'is_authenticated')
ORDER BY routine_name;

-- =====================================================
-- VERIFICACIÓN 5: POLÍTICAS POR OPERACIÓN
-- =====================================================

SELECT 
    '✅ VERIFICACIÓN 5: Políticas por Operación' as verificacion;

SELECT 
    cmd as operacion,
    COUNT(*) as num_politicas,
    array_agg(DISTINCT tablename ORDER BY tablename) as tablas
FROM pg_policies
WHERE schemaname = 'public'
GROUP BY cmd
ORDER BY cmd;

-- =====================================================
-- VERIFICACIÓN 6: TABLAS SIN PROTECCIÓN
-- =====================================================

SELECT 
    '⚠️  VERIFICACIÓN 6: Tablas sin Protección RLS' as verificacion;

SELECT 
    tablename as tabla_sin_rls,
    '❌ NO PROTEGIDA' as estado
FROM pg_tables
WHERE schemaname = 'public'
    AND rowsecurity = false
    AND tablename NOT LIKE 'pg_%'
    AND tablename NOT LIKE 'sql_%'
ORDER BY tablename;

-- =====================================================
-- VERIFICACIÓN 7: POLÍTICAS PERMISIVAS vs RESTRICTIVAS
-- =====================================================

SELECT 
    '✅ VERIFICACIÓN 7: Tipo de Políticas' as verificacion;

SELECT 
    CASE 
        WHEN permissive = 'PERMISSIVE' THEN 'Permisiva'
        ELSE 'Restrictiva'
    END as tipo_politica,
    COUNT(*) as cantidad
FROM pg_policies
WHERE schemaname = 'public'
GROUP BY permissive;

-- =====================================================
-- VERIFICACIÓN 8: USUARIOS CON ROL ADMIN
-- =====================================================

SELECT 
    '✅ VERIFICACIÓN 8: Usuarios Admin (para testing)' as verificacion;

SELECT 
    id,
    username,
    email,
    rol_id,
    estado,
    is_active
FROM usuarios
WHERE rol_id = 1
    AND estado = 'activo'
    AND is_active = true;

-- =====================================================
-- VERIFICACIÓN 9: ÍNDICES EN COLUMNAS DE SEGURIDAD
-- =====================================================

SELECT 
    '✅ VERIFICACIÓN 9: Índices en Columnas de Seguridad' as verificacion;

SELECT 
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE schemaname = 'public'
    AND (
        indexdef LIKE '%uuid%'
        OR indexdef LIKE '%rol_id%'
        OR indexdef LIKE '%estado%'
        OR indexdef LIKE '%is_active%'
    )
ORDER BY tablename, indexname;

-- =====================================================
-- VERIFICACIÓN 10: RESUMEN GENERAL
-- =====================================================

SELECT 
    '📊 RESUMEN GENERAL' as verificacion;

WITH tablas_rls AS (
    SELECT COUNT(*) as total_tablas_rls
    FROM pg_tables
    WHERE schemaname = 'public' 
        AND rowsecurity = true
),
total_politicas AS (
    SELECT COUNT(*) as total_politicas
    FROM pg_policies
    WHERE schemaname = 'public'
),
funciones_helper AS (
    SELECT COUNT(*) as total_funciones
    FROM information_schema.routines
    WHERE routine_schema = 'public'
        AND routine_name IN ('is_admin', 'is_admin_or_supervisor', 'is_authenticated')
)
SELECT 
    tablas_rls.total_tablas_rls as "Tablas con RLS",
    total_politicas.total_politicas as "Total de Políticas",
    funciones_helper.total_funciones as "Funciones Helper",
    CASE 
        WHEN tablas_rls.total_tablas_rls >= 13 
            AND total_politicas.total_politicas >= 40 
            AND funciones_helper.total_funciones = 3 
        THEN '✅ IMPLEMENTACIÓN COMPLETA'
        WHEN tablas_rls.total_tablas_rls > 0 
            AND total_politicas.total_politicas > 0 
        THEN '⚠️  IMPLEMENTACIÓN PARCIAL'
        ELSE '❌ NO IMPLEMENTADO'
    END as "Estado General"
FROM tablas_rls, total_politicas, funciones_helper;

-- =====================================================
-- CHECKLIST DE VALIDACIÓN MANUAL
-- =====================================================

SELECT 
    '📋 CHECKLIST DE VALIDACIÓN MANUAL' as checklist;

/*
Por favor verificar manualmente:

✅ FUNCIONALIDAD BÁSICA
[ ] Login funciona correctamente
[ ] Dashboard carga sin errores
[ ] Los usuarios normales NO ven datos de otros usuarios
[ ] Los admins SÍ ven todos los datos

✅ OPERACIONES CRUD
[ ] Crear usuario como admin: FUNCIONA
[ ] Crear usuario como usuario normal: FALLA (esperado)
[ ] Actualizar propio perfil: FUNCIONA
[ ] Actualizar perfil de otro usuario como normal: FALLA (esperado)
[ ] Actualizar perfil de otro usuario como admin: FUNCIONA

✅ VISITAS Y ENTREGAS
[ ] Ver visitas como usuario autenticado: FUNCIONA
[ ] Crear visita como usuario autenticado: FUNCIONA
[ ] Eliminar visita como usuario normal: FALLA (esperado)
[ ] Eliminar visita como admin: FUNCIONA

✅ AUDITORÍA
[ ] Ver auditoría como usuario normal: FALLA (esperado)
[ ] Ver auditoría como admin: FUNCIONA
[ ] Los registros de auditoría se crean automáticamente: FUNCIONA

✅ RESIDENTES
[ ] Ver residentes como usuario autenticado: FUNCIONA
[ ] Crear residente como admin/supervisor: FUNCIONA
[ ] Crear residente como guardia: FALLA (esperado)
[ ] Eliminar residente como supervisor: FALLA (esperado)
[ ] Eliminar residente como admin: FUNCIONA

✅ PERFORMANCE
[ ] Las queries no son significativamente más lentas
[ ] No hay errores en la consola del navegador
[ ] Los logs del servidor no muestran errores de RLS

✅ SERVICE ROLE
[ ] Las operaciones del servidor (API routes) funcionan correctamente
[ ] Se usa supabaseAdmin() en las rutas de API (NO supabase)

IMPORTANTE:
Si ALGUNA de estas verificaciones falla, revisar:
1. Los logs de Supabase
2. La política específica que está causando el problema
3. Que se esté usando el cliente correcto (anon vs service_role)
*/

-- =====================================================
-- COMANDOS ÚTILES PARA DEBUGGING
-- =====================================================

/*
-- Ver la política específica de una tabla
SELECT policyname, cmd, qual, with_check
FROM pg_policies
WHERE tablename = 'usuarios';

-- Ver los roles disponibles en Supabase
SELECT rolname 
FROM pg_roles 
WHERE rolname IN ('anon', 'authenticated', 'service_role');

-- Verificar si una función helper está funcionando
-- (Esto solo funcionará si tienes una sesión autenticada)
SELECT is_admin();
SELECT is_authenticated();

-- Ver triggers activos (para auditoría)
SELECT 
    trigger_name,
    event_manipulation,
    event_object_table,
    action_statement
FROM information_schema.triggers
WHERE event_object_schema = 'public'
ORDER BY event_object_table, trigger_name;
*/

-- =====================================================
-- FIN DE VERIFICACIÓN
-- =====================================================

SELECT 
    '✅ VERIFICACIÓN COMPLETADA' as resultado,
    NOW() as timestamp_verificacion;

