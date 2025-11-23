-- =====================================================
-- ELIMINAR VISTAS ENCONTRADAS POR EL SCRIPT DE INSPECCIÓN
-- Sistema de Control de Acceso V2
-- =====================================================
-- 
-- VISTAS ENCONTRADAS Y CONFIRMADAS:
-- 1. vista_dashboard_visitas - EXISTE (1 registro)
-- 2. vista_origen_visitas - EXISTE (140 registros)
-- 3. vista_visitas_sin_hora_entrada - EXISTE (5 registros)
--
-- IMPORTANTE: 
-- - Este script debe ejecutarse en Supabase SQL Editor
-- - Las vistas son SOLO para consulta, no afectan los datos
-- - Toda la información debe venir directamente de la tabla visitas
--
-- =====================================================

-- =====================================================
-- ELIMINAR VISTAS
-- =====================================================

-- Eliminar vista_dashboard_visitas
DROP VIEW IF EXISTS vista_dashboard_visitas CASCADE;

-- Eliminar vista_origen_visitas
DROP VIEW IF EXISTS vista_origen_visitas CASCADE;

-- Eliminar vista_visitas_sin_hora_entrada
DROP VIEW IF EXISTS vista_visitas_sin_hora_entrada CASCADE;

-- =====================================================
-- VERIFICAR QUE SE ELIMINARON
-- =====================================================

SELECT 
    '✅ VERIFICACIÓN: VISTAS ELIMINADAS' as titulo,
    CASE 
        WHEN COUNT(*) = 0 THEN '✅ Todas las vistas fueron eliminadas correctamente'
        ELSE '⚠️ Aún existen ' || COUNT(*) || ' vista(s)'
    END as estado,
    STRING_AGG(table_name, ', ') as vistas_restantes
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN (
    'vista_dashboard_visitas',
    'vista_origen_visitas',
    'vista_visitas_sin_hora_entrada'
  );

-- =====================================================
-- VERIFICAR TABLA VISITAS
-- =====================================================

SELECT 
    '✅ VERIFICACIÓN: TABLA VISITAS' as titulo,
    COUNT(*) as total_registros,
    COUNT(*) FILTER (WHERE fecha_visita = CURRENT_DATE) as registros_hoy,
    COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '24 hours') as registros_24h
FROM visitas;

-- =====================================================
-- FIN DEL SCRIPT
-- =====================================================




