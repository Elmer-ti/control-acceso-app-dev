-- =====================================================
-- Script para actualizar referencias de visitas_externas a entregas_servicios
-- Sistema de Control de Acceso V2
-- =====================================================

-- Este script actualiza las referencias en el código para usar la nueva tabla
-- Nota: Los cambios en el código ya se realizaron, este archivo es solo para referencia

-- CAMBIOS REALIZADOS EN EL CÓDIGO:

-- 1. Servicios actualizados:
--    - app/services/visitas-externas.service.ts -> app/services/entregas-servicios.service.ts
--    - visitasExternasService -> entregasServiciosService
--    - VisitaExterna -> EntregaServicio

-- 2. Rutas API actualizadas:
--    - app/api/visitas-externas/ -> app/api/entregas-servicios/
--    - /api/visitas-externas -> /api/entregas-servicios

-- 3. Componentes actualizados:
--    - app/components/visitas-externas/ -> app/components/entregas-servicios/
--    - VisitaExternaForm -> EntregaServicioForm
--    - VisitasExternasTable -> EntregasServiciosTable

-- 4. Páginas actualizadas:
--    - app/(auth)/visitas-externas/ -> app/(auth)/entregas-servicios/
--    - VisitasExternasPage -> EntregasServiciosPage

-- 5. Sidebar actualizado:
--    - "Visitas Externas" -> "Entregas y Servicios"
--    - href="/visitas-externas" -> href="/entregas-servicios"

-- 6. Dashboard actualizado:
--    - Cards con nombres actualizados
--    - Comentarios en dashboard.service.ts actualizados

-- VERIFICACIÓN DE CAMBIOS EN LA BASE DE DATOS:

-- Verificar que la tabla entregas_servicios existe
SELECT 
    table_name,
    table_type
FROM information_schema.tables 
WHERE table_name IN ('entregas_servicios', 'visitas_externas')
ORDER BY table_name;

-- Verificar estructura de la tabla entregas_servicios
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'entregas_servicios'
ORDER BY ordinal_position;

-- Verificar datos migrados
SELECT 
    estado,
    COUNT(*) as cantidad
FROM entregas_servicios
GROUP BY estado
ORDER BY estado;

-- Verificar índices creados
SELECT 
    indexname,
    indexdef
FROM pg_indexes 
WHERE tablename = 'entregas_servicios'
ORDER BY indexname;

-- Verificar triggers
SELECT 
    trigger_name,
    event_manipulation,
    action_timing
FROM information_schema.triggers 
WHERE event_object_table = 'entregas_servicios';

-- ESTADÍSTICAS DE MIGRACIÓN:
SELECT 
    'Total registros en entregas_servicios' as descripcion,
    COUNT(*) as cantidad
FROM entregas_servicios

UNION ALL

SELECT 
    'Registros activos' as descripcion,
    COUNT(*) as cantidad
FROM entregas_servicios
WHERE estado = 'activa'

UNION ALL

SELECT 
    'Registros completados' as descripcion,
    COUNT(*) as cantidad
FROM entregas_servicios
WHERE estado = 'completada'

UNION ALL

SELECT 
    'Registros cancelados' as descripcion,
    COUNT(*) as cantidad
FROM entregas_servicios
WHERE estado = 'cancelada';


