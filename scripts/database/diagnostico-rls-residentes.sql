-- =====================================================
-- SCRIPT: DIAGNÓSTICO DE RLS PARA RESIDENTES
-- Sistema de Control de Acceso V2
-- =====================================================
-- 
-- OBJETIVO:
-- Diagnosticar el estado actual de las políticas RLS y funciones
-- para identificar por qué las operaciones no funcionan
--
-- =====================================================

-- =====================================================
-- PARTE 1: VERIFICAR FUNCIONES HELPER
-- =====================================================

SELECT 
    '=== FUNCIONES HELPER ===' as seccion;

SELECT 
    proname as funcion,
    CASE 
        WHEN prosrc LIKE '%service_role%' THEN '✅ Incluye service_role'
        ELSE '❌ NO incluye service_role'
    END as estado_service_role,
    CASE 
        WHEN prosrc LIKE '%auth.role()%' THEN '✅ Usa auth.role()'
        ELSE '❌ NO usa auth.role()'
    END as usa_auth_role,
    LEFT(prosrc, 200) as codigo_preview
FROM pg_proc
WHERE proname IN ('is_admin', 'is_admin_or_supervisor', 'is_authenticated')
ORDER BY proname;

-- Probar las funciones con diferentes roles
SELECT 
    '=== PRUEBA DE FUNCIONES ===' as seccion;

-- Nota: Estas pruebas se ejecutarán con el rol actual
-- Para probar con service_role, necesitas ejecutar desde el contexto correcto
SELECT 
    'is_admin()' as funcion,
    is_admin() as resultado,
    current_user as usuario_actual,
    session_user as sesion_usuario;

SELECT 
    'is_authenticated()' as funcion,
    is_authenticated() as resultado,
    current_user as usuario_actual;

SELECT 
    'is_admin_or_supervisor()' as funcion,
    is_admin_or_supervisor() as resultado,
    current_user as usuario_actual;

-- =====================================================
-- PARTE 2: VERIFICAR POLÍTICAS DE RESIDENTES
-- =====================================================

SELECT 
    '=== POLÍTICAS DE RESIDENTES ===' as seccion;

SELECT 
    policyname,
    cmd as operacion,
    CASE 
        WHEN qual LIKE '%service_role%' OR with_check LIKE '%service_role%' THEN '✅ Incluye service_role'
        WHEN qual LIKE '%is_admin%' OR qual LIKE '%is_authenticated%' THEN '⚠️ Usa funciones helper'
        ELSE '❌ No incluye service_role'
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

-- =====================================================
-- PARTE 3: VERIFICAR ESTADO DE RLS
-- =====================================================

SELECT 
    '=== ESTADO DE RLS EN RESIDENTES ===' as seccion;

SELECT 
    tablename,
    rowsecurity as rls_habilitado,
    CASE 
        WHEN rowsecurity THEN '✅ RLS habilitado'
        ELSE '❌ RLS deshabilitado'
    END as estado
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename = 'residentes';

-- =====================================================
-- PARTE 4: VERIFICAR PERMISOS DE ROLES
-- =====================================================

SELECT 
    '=== ROLES Y PERMISOS ===' as seccion;

SELECT 
    rolname,
    rolsuper as es_superusuario,
    rolcreaterole as puede_crear_roles,
    rolcreatedb as puede_crear_db
FROM pg_roles
WHERE rolname IN ('anon', 'authenticated', 'service_role', 'postgres')
ORDER BY rolname;

-- =====================================================
-- PARTE 5: PRUEBA DE OPERACIONES
-- =====================================================

SELECT 
    '=== PRUEBA DE OPERACIONES ===' as seccion;

-- Contar residentes (SELECT)
SELECT 
    'SELECT' as operacion,
    COUNT(*) as total_residentes,
    COUNT(*) FILTER (WHERE estado = 'activo') as activos,
    COUNT(*) FILTER (WHERE estado = 'inactivo') as inactivos
FROM residentes;

-- Verificar si podemos actualizar (esto fallará si RLS bloquea)
-- Solo mostramos el intento, no ejecutamos
SELECT 
    'UPDATE' as operacion,
    'Ejecutar manualmente: UPDATE residentes SET estado = estado WHERE id = 1' as prueba,
    'Si falla, RLS está bloqueando' as nota;

-- =====================================================
-- PARTE 6: VERIFICAR ERRORES RECIENTES
-- =====================================================

SELECT 
    '=== VERIFICAR LOGS DE ERRORES ===' as seccion;

-- Nota: Los logs de PostgreSQL no son accesibles directamente desde SQL
-- Pero podemos verificar si hay triggers o funciones que puedan estar causando problemas

SELECT 
    'Triggers en residentes' as tipo,
    COUNT(*) as cantidad
FROM pg_trigger t
JOIN pg_class c ON t.tgrelid = c.oid
WHERE c.relname = 'residentes'
  AND NOT t.tgisinternal;

-- =====================================================
-- PARTE 7: VERIFICAR CONFIGURACIÓN DE SUPABASE
-- =====================================================

SELECT 
    '=== CONFIGURACIÓN ===' as seccion;

-- Verificar versión de PostgreSQL
SELECT 
    version() as version_postgresql;

-- Verificar si estamos en Supabase
SELECT 
    CASE 
        WHEN current_database() LIKE '%supabase%' THEN '✅ Supabase'
        ELSE '⚠️ No parece ser Supabase'
    END as entorno;

-- =====================================================
-- RESUMEN Y RECOMENDACIONES
-- =====================================================

SELECT 
    '=== RESUMEN ===' as seccion;

SELECT 
    'Si las funciones NO incluyen service_role:' as problema,
    'Ejecutar: fix-rls-service-role-completo.sql' as solucion
UNION ALL
SELECT 
    'Si las políticas NO incluyen service_role:' as problema,
    'Ejecutar: fix-rls-service-role-completo.sql' as solucion
UNION ALL
SELECT 
    'Si RLS está deshabilitado:' as problema,
    'Habilitar RLS: ALTER TABLE residentes ENABLE ROW LEVEL SECURITY;' as solucion
UNION ALL
SELECT 
    'Si las operaciones fallan desde la app:' as problema,
    'Verificar que supabaseAdmin use service_role_key correctamente' as solucion;






