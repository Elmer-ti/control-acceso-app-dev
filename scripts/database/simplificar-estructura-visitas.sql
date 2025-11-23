-- =====================================================
-- SIMPLIFICAR ESTRUCTURA DE VISITAS
-- Sistema de Control de Acceso V2
-- =====================================================
-- 
-- OBJETIVO:
-- Simplificar la estructura eliminando vistas innecesarias
-- y asegurando que TODAS las inserciones vayan a la tabla visitas
--
-- PRINCIPIO:
-- - Tabla visitas: ÚNICA fuente de verdad
-- - Vistas: Solo para consulta/lectura, NUNCA para inserción
-- - Triggers: Sincronizan entradasalida → visitas automáticamente
--
-- IMPORTANTE: 
-- - Este script debe ejecutarse en Supabase SQL Editor
-- - Hacer backup antes de ejecutar
-- - Revisar qué vistas se están usando antes de eliminar
--
-- =====================================================

-- =====================================================
-- PARTE 1: VERIFICAR ESTRUCTURA ACTUAL
-- =====================================================

SELECT 
    '🔍 ESTRUCTURA ACTUAL: TABLAS Y VISTAS' as titulo,
    table_name,
    table_type,
    CASE 
        WHEN table_type = 'BASE TABLE' THEN '✅ TABLA (se puede insertar)'
        WHEN table_type = 'VIEW' THEN '👁️  VISTA (SOLO LECTURA)'
        ELSE table_type
    END as descripcion
FROM information_schema.tables
WHERE table_schema = 'public'
  AND (
    table_name LIKE '%visita%' 
    OR table_name LIKE '%entradasalida%'
    OR table_name LIKE '%origen%'
    OR table_name LIKE '%dashboard%'
    OR table_name LIKE '%sincronizacion%'
  )
ORDER BY 
    CASE table_type 
        WHEN 'BASE TABLE' THEN 1 
        WHEN 'VIEW' THEN 2 
        ELSE 3 
    END,
    table_name;

-- =====================================================
-- PARTE 2: ELIMINAR VISTAS INNECESARIAS
-- =====================================================
-- NOTA: Solo eliminar vistas que NO se usan en el código
-- Las vistas de diagnóstico pueden mantenerse si son útiles

-- Eliminar vista_dashboard_visitas (ya eliminada en script anterior)
DROP VIEW IF EXISTS vista_dashboard_visitas CASCADE;

-- Eliminar vista_visitas_sin_hora_entrada (ya eliminada en script anterior)
DROP VIEW IF EXISTS vista_visitas_sin_hora_entrada CASCADE;

-- Mantener vista_origen_visitas SOLO si se usa para diagnóstico
-- Si no se usa, descomentar la siguiente línea:
-- DROP VIEW IF EXISTS vista_origen_visitas CASCADE;

-- Eliminar otras vistas de sincronización si no se usan
DROP VIEW IF EXISTS vista_sincronizacion_visitas CASCADE;
DROP VIEW IF EXISTS vista_sincronizacion_visitas_corregida CASCADE;
DROP VIEW IF EXISTS visitas_pendientes_edicion CASCADE;

-- =====================================================
-- PARTE 3: VERIFICAR QUE SOLO EXISTE LA TABLA VISITAS
-- =====================================================

SELECT 
    '✅ ESTRUCTURA SIMPLIFICADA' as titulo,
    table_name,
    table_type,
    CASE 
        WHEN table_name = 'visitas' THEN '✅ TABLA PRINCIPAL - ÚNICA FUENTE DE VERDAD'
        WHEN table_name = 'entradasalida' THEN '✅ TABLA DE ENTRADA - Sincronizada por triggers'
        WHEN table_type = 'VIEW' THEN '👁️  VISTA DE CONSULTA (solo lectura)'
        ELSE '⚠️  Revisar si es necesaria'
    END as estado
FROM information_schema.tables
WHERE table_schema = 'public'
  AND (
    table_name LIKE '%visita%' 
    OR table_name LIKE '%entradasalida%'
  )
ORDER BY 
    CASE 
        WHEN table_name = 'visitas' THEN 1
        WHEN table_name = 'entradasalida' THEN 2
        ELSE 3
    END,
    table_name;

-- =====================================================
-- PARTE 4: VERIFICAR TRIGGERS DE SINCRONIZACIÓN
-- =====================================================

SELECT 
    '⚙️  TRIGGERS DE SINCRONIZACIÓN' as titulo,
    t.tgname as trigger_name,
    c.relname as tabla_origen,
    CASE 
        WHEN t.tgenabled = 'O' THEN '✅ HABILITADO'
        WHEN t.tgenabled = 'D' THEN '❌ DESHABILITADO - ¡ACTIVAR!'
        ELSE '⚠️  ' || t.tgenabled
    END as estado,
    p.proname as funcion_ejecutada
FROM pg_trigger t
JOIN pg_class c ON t.tgrelid = c.oid
JOIN pg_proc p ON t.tgfoid = p.oid
WHERE c.relname = 'entradasalida'
  AND t.tgname NOT LIKE 'RI_%'
  AND (t.tgname LIKE '%sync%' OR t.tgname LIKE '%visita%')
ORDER BY t.tgname;

-- =====================================================
-- PARTE 5: REGLAS DE INSERCIÓN
-- =====================================================

SELECT 
    '📋 REGLAS DE INSERCIÓN' as titulo,
    '✅ CORRECTO: INSERT INTO visitas (...)' as regla_1,
    '❌ INCORRECTO: INSERT INTO vista_origen_visitas (...)' as regla_2,
    '❌ INCORRECTO: INSERT INTO vista_dashboard_visitas (...)' as regla_3,
    '✅ CORRECTO: Los triggers insertan automáticamente en visitas' as regla_4,
    '✅ CORRECTO: El código TypeScript inserta en visitas' as regla_5;

-- =====================================================
-- PARTE 6: VERIFICAR FUNCIONES DE SINCRONIZACIÓN
-- =====================================================

SELECT 
    '🔧 FUNCIONES DE SINCRONIZACIÓN' as titulo,
    routine_name,
    routine_type,
    CASE 
        WHEN routine_name LIKE '%sync%entradasalida%' THEN '✅ Sincroniza entradasalida → visitas'
        WHEN routine_name LIKE '%get_total_visitas%' THEN '✅ Función de conteo'
        ELSE '⚠️  Revisar uso'
    END as proposito
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND (
    routine_name LIKE '%visita%'
    OR routine_name LIKE '%sync%'
    OR routine_name LIKE '%sincronizar%'
    OR routine_name LIKE '%entradasalida%'
  )
ORDER BY routine_name;

-- =====================================================
-- PARTE 7: RESUMEN FINAL
-- =====================================================

SELECT 
    '📊 RESUMEN FINAL' as titulo,
    (SELECT COUNT(*) FROM information_schema.tables 
     WHERE table_schema = 'public' 
       AND table_name = 'visitas' 
       AND table_type = 'BASE TABLE') as tabla_visitas_existe,
    (SELECT COUNT(*) FROM information_schema.tables 
     WHERE table_schema = 'public' 
       AND table_name = 'entradasalida' 
       AND table_type = 'BASE TABLE') as tabla_entradasalida_existe,
    (SELECT COUNT(*) FROM information_schema.views 
     WHERE table_schema = 'public' 
       AND table_name LIKE '%visita%') as vistas_visitas_restantes,
    (SELECT COUNT(*) FROM pg_trigger t
     JOIN pg_class c ON t.tgrelid = c.oid
     WHERE c.relname = 'entradasalida'
       AND t.tgname NOT LIKE 'RI_%'
       AND t.tgenabled = 'O') as triggers_habilitados,
    CASE 
        WHEN (SELECT COUNT(*) FROM information_schema.tables 
              WHERE table_schema = 'public' 
                AND table_name = 'visitas' 
                AND table_type = 'BASE TABLE') = 1 
        THEN '✅ Estructura correcta: Tabla visitas existe'
        ELSE '❌ ERROR: Tabla visitas no existe'
    END as estado_final;

-- =====================================================
-- FIN DEL SCRIPT
-- =====================================================

/*
NOTAS IMPORTANTES:

1. ESTRUCTURA SIMPLIFICADA:
   ✅ Tabla visitas: ÚNICA fuente de verdad
   ✅ Tabla entradasalida: Fuente de datos de entrada/salida
   ✅ Triggers: Sincronizan automáticamente
   👁️  Vistas: Solo para consulta, NUNCA para inserción

2. REGLAS DE INSERCIÓN:
   - TODO el código debe insertar SOLO en la tabla visitas
   - Las vistas son SOLO para lectura/consulta
   - Los triggers insertan automáticamente cuando hay cambios en entradasalida

3. VERIFICACIÓN:
   - Ejecutar este script periódicamente para mantener la estructura limpia
   - Revisar logs para asegurar que no hay intentos de inserción en vistas
   - Monitorear que los triggers estén habilitados

4. MANTENIMIENTO:
   - Eliminar vistas que no se usan
   - Mantener solo las vistas de diagnóstico si son útiles
   - Documentar cualquier vista que se mantenga
*/




