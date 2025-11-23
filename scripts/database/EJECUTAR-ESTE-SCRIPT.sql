-- =====================================================
-- ⚠️ EJECUTAR ESTE SCRIPT EN SUPABASE SQL EDITOR
-- =====================================================
-- 
-- Este script elimina las 3 vistas que están causando confusión:
-- 1. vista_dashboard_visitas
-- 2. vista_origen_visitas  
-- 3. vista_visitas_sin_hora_entrada
--
-- IMPORTANTE: Copia TODO este script y pégalo en Supabase SQL Editor
--
-- =====================================================

-- ELIMINAR VISTAS
DROP VIEW IF EXISTS vista_dashboard_visitas CASCADE;
DROP VIEW IF EXISTS vista_origen_visitas CASCADE;
DROP VIEW IF EXISTS vista_visitas_sin_hora_entrada CASCADE;

-- VERIFICAR QUE SE ELIMINARON
SELECT 
    '✅ VERIFICACIÓN' as resultado,
    CASE 
        WHEN COUNT(*) = 0 THEN '✅ Todas las vistas fueron eliminadas correctamente'
        ELSE '⚠️ Aún existen ' || COUNT(*) || ' vista(s): ' || STRING_AGG(table_name, ', ')
    END as estado
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN (
    'vista_dashboard_visitas',
    'vista_origen_visitas',
    'vista_visitas_sin_hora_entrada'
  );

-- VERIFICAR QUE LA TABLA VISITAS SIGUE FUNCIONANDO
SELECT 
    '✅ TABLA VISITAS' as verificacion,
    COUNT(*) as total_registros,
    COUNT(*) FILTER (WHERE fecha_visita = CURRENT_DATE) as registros_hoy
FROM visitas;




