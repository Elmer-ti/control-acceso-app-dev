-- =====================================================
-- VERIFICAR TRIGGER ACTIVO
-- Sistema de Control de Acceso V2
-- =====================================================
--
-- Este script verifica qué triggers están activos
-- y si están funcionando correctamente
--
-- =====================================================

-- PASO 1: Ver todos los triggers en entradasalida
SELECT 
    tgname as "Nombre del Trigger",
    CASE 
        WHEN tgenabled = 'O' THEN '✅ Habilitado'
        WHEN tgenabled = 'D' THEN '❌ Deshabilitado'
        WHEN tgenabled = 'R' THEN '⚠️ Replica'
        WHEN tgenabled = 'A' THEN '⚠️ Always'
        ELSE '❓ Desconocido'
    END as "Estado",
    CASE tgtype::integer & 66
        WHEN 2 THEN 'BEFORE'
        WHEN 64 THEN 'INSTEAD OF'
        ELSE 'AFTER'
    END as "Momento",
    CASE tgtype::integer & 28
        WHEN 4 THEN 'INSERT'
        WHEN 8 THEN 'DELETE'
        WHEN 16 THEN 'UPDATE'
        WHEN 20 THEN 'INSERT, UPDATE'
        WHEN 24 THEN 'UPDATE, DELETE'
        WHEN 28 THEN 'INSERT, UPDATE, DELETE'
        ELSE 'Otro'
    END as "Eventos",
    pg_get_triggerdef(oid) as "Definición"
FROM pg_trigger 
WHERE tgrelid = 'entradasalida'::regclass
ORDER BY tgname;

-- PASO 2: Verificar funciones de sincronización
SELECT 
    proname as "Nombre de Función",
    pg_get_functiondef(oid) as "Definición"
FROM pg_proc
WHERE proname LIKE '%sync%entradasalida%'
   OR proname LIKE '%sincronizar%visita%'
ORDER BY proname;

-- PASO 3: Verificar si hay múltiples triggers creando visitas
SELECT 
    '⚠️ ADVERTENCIA: Múltiples triggers detectados' as mensaje,
    COUNT(*) as total_triggers
FROM pg_trigger 
WHERE tgrelid = 'entradasalida'::regclass
  AND tgname LIKE '%sync%'
HAVING COUNT(*) > 2;

-- PASO 4: Mostrar recomendación
SELECT 
    CASE 
        WHEN COUNT(*) = 0 THEN '❌ No hay triggers de sincronización activos'
        WHEN COUNT(*) = 2 THEN '✅ Hay exactamente 2 triggers (INSERT y UPDATE) - Correcto'
        ELSE '⚠️ Hay ' || COUNT(*) || ' triggers - Puede haber duplicados'
    END as estado,
    'Debe haber exactamente 2 triggers: tr_sync_entradasalida_insert y tr_sync_entradasalida_update' as recomendacion
FROM pg_trigger 
WHERE tgrelid = 'entradasalida'::regclass
  AND tgname LIKE '%sync%';




