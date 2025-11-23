-- =====================================================
-- ELIMINAR VISTAS INNECESARIAS DE VISITAS
-- Sistema de Control de Acceso V2
-- =====================================================
-- 
-- OBJETIVO:
-- Eliminar las vistas que se crearon para monitoreo pero que no son necesarias
-- ya que toda la información debe venir directamente de la tabla visitas
--
-- VISTAS A ELIMINAR:
-- 1. vista_dashboard_visitas - Vista de monitoreo del dashboard
-- 2. vista_visitas_sin_hora_entrada - Vista para detectar visitas sin hora_entrada
--
-- IMPORTANTE: 
-- - Este script debe ejecutarse en Supabase SQL Editor
-- - Las vistas no se están usando en el código, solo para monitoreo
-- - Toda la información debe venir directamente de la tabla visitas
--
-- =====================================================

-- =====================================================
-- PARTE 1: VERIFICAR VISTAS EXISTENTES
-- =====================================================

SELECT 
    '🔍 VISTAS EXISTENTES ANTES DE ELIMINAR' as titulo,
    table_name,
    table_type
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN ('vista_dashboard_visitas', 'vista_visitas_sin_hora_entrada')
ORDER BY table_name;

-- =====================================================
-- PARTE 2: ELIMINAR VISTAS
-- =====================================================

-- Eliminar vista_dashboard_visitas
DROP VIEW IF EXISTS vista_dashboard_visitas CASCADE;

-- Eliminar vista_visitas_sin_hora_entrada
DROP VIEW IF EXISTS vista_visitas_sin_hora_entrada CASCADE;

-- =====================================================
-- PARTE 3: VERIFICAR QUE SE ELIMINARON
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
  AND table_name IN ('vista_dashboard_visitas', 'vista_visitas_sin_hora_entrada');

-- =====================================================
-- PARTE 4: CONSULTAS ALTERNATIVAS (SIN VISTAS)
-- =====================================================

-- En lugar de: SELECT * FROM vista_dashboard_visitas;
-- Usar directamente la función:
SELECT 
    '📊 DASHBOARD VISITAS (SIN VISTA)' as titulo,
    get_total_visitas_hoy() as total_visitas_hoy,
    (SELECT COUNT(*) 
     FROM visitas 
     WHERE fecha_visita = CURRENT_DATE) as visitas_tabla_visitas,
    (SELECT COUNT(*) 
     FROM entradasalida 
     WHERE DATE(fecha) = CURRENT_DATE 
       AND rut IS NOT NULL 
       AND rut != ''
       AND (i_o = 'I' OR i_o = 'ENTRADA')) as total_entradasalida_hoy;

-- En lugar de: SELECT * FROM vista_visitas_sin_hora_entrada;
-- Usar directamente la tabla:
SELECT 
    '🔍 VISITAS SIN HORA_ENTRADA (SIN VISTA)' as titulo,
    id,
    nombre_visitante,
    documento_visitante,
    fecha_visita,
    hora_entrada,
    hora_salida,
    estado,
    observaciones,
    created_at
FROM visitas
WHERE hora_entrada IS NULL
ORDER BY created_at DESC;

-- =====================================================
-- FIN DEL SCRIPT
-- =====================================================

-- NOTA: Las funciones get_total_visitas_hoy() y get_visitas_hoy_sin_duplicados()
-- siguen funcionando correctamente y deben usarse directamente desde el código.




