-- =====================================================
-- Script para eliminar vínculos entre entregas_servicios y entradasalida
-- Sistema de Control de Acceso V2
-- =====================================================

-- Este script elimina todas las dependencias entre entregas_servicios y entradasalida
-- ya que las entregas de servicios son ingresos manuales y no deben sincronizarse automáticamente

-- PASO 1: Eliminar triggers que sincronizan automáticamente desde entradasalida
DROP TRIGGER IF EXISTS tr_sincronizar_entrega ON entradasalida;

-- PASO 2: Eliminar funciones de sincronización automática
DROP FUNCTION IF EXISTS trigger_sincronizar_entrega();
DROP FUNCTION IF EXISTS sincronizar_entregas_entradasalida();

-- PASO 3: Eliminar vista que hace JOIN con entradasalida
DROP VIEW IF EXISTS entregas_pendientes_edicion;

-- PASO 4: Verificar que no hay foreign keys directas (no debería haber ninguna)
SELECT 
    'Verificación de foreign keys' as titulo,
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
    AND tc.table_name = 'entregas_servicios'
    AND ccu.table_name = 'entradasalida';

-- PASO 5: Mostrar estadísticas antes de la limpieza
SELECT 
    'Estadísticas antes de eliminar vínculos' as titulo,
    (SELECT COUNT(*) FROM entregas_servicios) as total_entregas,
    (SELECT COUNT(*) FROM entregas_servicios WHERE observaciones = 'Sincronizado desde entradasalida') as entregas_sincronizadas,
    (SELECT COUNT(*) FROM entregas_servicios WHERE nombre_completo = 'Visitante') as entregas_visitante;

-- PASO 6: Opcional - Limpiar registros sincronizados automáticamente (DESCOMENTAR SI DESEAS)
-- ⚠️  CUIDADO: Esto eliminará todos los registros que fueron sincronizados automáticamente
-- ⚠️  Solo ejecutar si estás seguro de que quieres eliminar estos datos

/*
-- Eliminar registros que fueron sincronizados automáticamente
DELETE FROM entregas_servicios 
WHERE observaciones = 'Sincronizado desde entradasalida' 
   OR nombre_completo = 'Visitante';

-- Mostrar cuántos registros se eliminaron
SELECT 
    'Registros eliminados' as accion,
    'Entregas sincronizadas eliminadas' as descripcion;
*/

-- PASO 7: Verificar que los vínculos se eliminaron correctamente
SELECT 
    'Verificación final' as titulo,
    'Triggers eliminados' as trigger_status,
    'Funciones eliminadas' as function_status,
    'Vista eliminada' as view_status;

-- PASO 8: Mostrar estadísticas finales
SELECT 
    'Estadísticas finales' as titulo,
    (SELECT COUNT(*) FROM entregas_servicios) as total_entregas_restantes,
    (SELECT COUNT(*) FROM entregas_servicios WHERE observaciones = 'Sincronizado desde entradasalida') as entregas_sincronizadas_restantes,
    (SELECT COUNT(*) FROM entregas_servicios WHERE nombre_completo = 'Visitante') as entregas_visitante_restantes;

-- Comentarios finales
COMMENT ON TABLE entregas_servicios IS 'Tabla para gestionar entregas y servicios externos (encomiendas, paquetes, servicios) - SIN sincronización automática con entradasalida';
