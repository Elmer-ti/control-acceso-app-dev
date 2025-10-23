-- =====================================================
-- Script para desvincular entradasalida de residentes
-- Sistema de Control de Acceso V2
-- =====================================================

-- Este script elimina todas las conexiones entre entradasalida y residentes
-- Incluye triggers, funciones, vistas y datos sincronizados

-- PASO 1: Verificar conexiones existentes
SELECT 
    'Verificación inicial' as paso,
    'Triggers en entradasalida' as tipo,
    trigger_name,
    event_manipulation,
    action_timing
FROM information_schema.triggers 
WHERE event_object_table = 'entradasalida'
AND trigger_schema = 'public';

-- PASO 2: Verificar funciones relacionadas
SELECT 
    'Verificación inicial' as paso,
    'Funciones relacionadas' as tipo,
    routine_name,
    routine_type
FROM information_schema.routines 
WHERE routine_schema = 'public'
AND (routine_name ILIKE '%residente%' OR routine_name ILIKE '%sincronizar%');

-- PASO 3: Verificar vistas relacionadas
SELECT 
    'Verificación inicial' as paso,
    'Vistas relacionadas' as tipo,
    table_name,
    view_definition
FROM information_schema.views 
WHERE table_schema = 'public'
AND table_name ILIKE '%residente%';

-- PASO 4: Eliminar triggers de sincronización
DROP TRIGGER IF EXISTS tr_sincronizar_residente ON entradasalida;

-- PASO 5: Eliminar funciones de sincronización
DROP FUNCTION IF EXISTS trigger_sincronizar_residente();
DROP FUNCTION IF EXISTS sincronizar_residentes_entradasalida();

-- PASO 6: Eliminar vistas relacionadas
DROP VIEW IF EXISTS residentes_pendientes_edicion;

-- PASO 7: Identificar residentes sincronizados desde entradasalida
SELECT 
    'Residentes sincronizados' as tipo,
    COUNT(*) as cantidad,
    'Residentes creados automáticamente desde entradasalida' as descripcion
FROM residentes 
WHERE nombre = 'Residente' 
AND apellido_paterno = 'Sin' 
AND apellido_materno = 'Apellido';

-- PASO 8: Eliminar residentes sincronizados (OPCIONAL - DESCOMENTAR SI ES NECESARIO)
-- ⚠️  ADVERTENCIA: Esto eliminará todos los residentes creados automáticamente
-- ⚠️  Solo descomentar si estás seguro de que quieres eliminar estos datos
/*
DELETE FROM residentes 
WHERE nombre = 'Residente' 
AND apellido_paterno = 'Sin' 
AND apellido_materno = 'Apellido';
*/

-- PASO 9: Verificar foreign keys que podrían estar relacionadas
SELECT 
    'Foreign Keys relacionadas' as tipo,
    tc.constraint_name,
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc 
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
AND (tc.table_name = 'residentes' OR ccu.table_name = 'residentes');

-- PASO 10: Eliminar API routes de sincronización (INFORMATIVO)
-- Los siguientes archivos deben ser eliminados manualmente:
-- - app/api/residentes/sync/route.ts
-- - Cualquier referencia a sincronización de residentes en el código

-- PASO 11: Verificar que no hay dependencias en visitas
SELECT 
    'Dependencias en visitas' as tipo,
    COUNT(*) as visitas_con_residente_id,
    'Visitas que tienen residente_id asignado' as descripcion
FROM visitas 
WHERE residente_id IS NOT NULL;

-- PASO 12: Mostrar estadísticas finales
SELECT 
    'Estadísticas finales' as tipo,
    (SELECT COUNT(*) FROM entradasalida WHERE rut IS NOT NULL AND rut != '') as ruts_entradasalida,
    (SELECT COUNT(*) FROM residentes) as total_residentes,
    (SELECT COUNT(*) FROM residentes WHERE nombre = 'Residente' AND apellido_paterno = 'Sin') as residentes_sincronizados,
    (SELECT COUNT(*) FROM visitas WHERE residente_id IS NOT NULL) as visitas_con_residente;

-- PASO 13: Crear función para limpiar datos sincronizados (OPCIONAL)
CREATE OR REPLACE FUNCTION limpiar_residentes_sincronizados()
RETURNS INTEGER AS $$
DECLARE
    residentes_eliminados INTEGER := 0;
BEGIN
    -- Eliminar residentes creados automáticamente
    DELETE FROM residentes 
    WHERE nombre = 'Residente' 
    AND apellido_paterno = 'Sin' 
    AND apellido_materno = 'Apellido';
    
    GET DIAGNOSTICS residentes_eliminados = ROW_COUNT;
    
    RETURN residentes_eliminados;
END;
$$ LANGUAGE plpgsql;

-- PASO 14: Crear función para verificar desvinculación
CREATE OR REPLACE FUNCTION verificar_desvinculacion()
RETURNS TABLE (
    triggers_eliminados INTEGER,
    funciones_eliminadas INTEGER,
    vistas_eliminadas INTEGER,
    residentes_sincronizados INTEGER,
    visitas_con_residente INTEGER
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        (SELECT COUNT(*) FROM information_schema.triggers 
         WHERE event_object_table = 'entradasalida' 
         AND trigger_name ILIKE '%residente%') as triggers_eliminados,
        (SELECT COUNT(*) FROM information_schema.routines 
         WHERE routine_schema = 'public' 
         AND routine_name ILIKE '%residente%') as funciones_eliminadas,
        (SELECT COUNT(*) FROM information_schema.views 
         WHERE table_schema = 'public' 
         AND table_name ILIKE '%residente%') as vistas_eliminadas,
        (SELECT COUNT(*) FROM residentes 
         WHERE nombre = 'Residente' 
         AND apellido_paterno = 'Sin') as residentes_sincronizados,
        (SELECT COUNT(*) FROM visitas 
         WHERE residente_id IS NOT NULL) as visitas_con_residente;
END;
$$ LANGUAGE plpgsql;

-- PASO 15: Ejecutar verificación de desvinculación
SELECT * FROM verificar_desvinculacion();

-- Comentarios finales
COMMENT ON FUNCTION limpiar_residentes_sincronizados() IS 'Función para eliminar residentes creados automáticamente desde entradasalida';
COMMENT ON FUNCTION verificar_desvinculacion() IS 'Función para verificar el estado de desvinculación entre entradasalida y residentes';

-- PASO 16: Instrucciones finales
SELECT 
    'INSTRUCCIONES FINALES' as titulo,
    '1. Revisar que no hay dependencias críticas' as paso_1,
    '2. Eliminar archivos de API de sincronización' as paso_2,
    '3. Actualizar código que use residentes sincronizados' as paso_3,
    '4. Ejecutar limpiar_residentes_sincronizados() si es necesario' as paso_4;
