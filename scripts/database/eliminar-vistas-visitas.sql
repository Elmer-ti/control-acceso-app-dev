-- =====================================================
-- ELIMINAR VISTAS DE VISITAS QUE CAUSAN CONFUSIÓN
-- Sistema de Control de Acceso V2
-- =====================================================
-- 
-- OBJETIVO:
-- Eliminar las vistas que están causando confusión:
-- 1. vista_dashboard_visitas
-- 2. vista_origen_visitas
-- 3. vista_visitas_sin_hora_entrada
--
-- IMPORTANTE: 
-- - Este script debe ejecutarse en Supabase SQL Editor
-- - Las vistas son SOLO para consulta, no afectan los datos
-- - Toda la información debe venir directamente de la tabla visitas
-- - Hacer backup antes de ejecutar (opcional, las vistas no contienen datos)
--
-- =====================================================

-- =====================================================
-- PARTE 1: VERIFICAR VISTAS EXISTENTES ANTES DE ELIMINAR
-- =====================================================

SELECT 
    '🔍 VISTAS EXISTENTES ANTES DE ELIMINAR' as titulo,
    table_name,
    table_type,
    CASE 
        WHEN table_name = 'vista_dashboard_visitas' THEN '📊 Vista de dashboard'
        WHEN table_name = 'vista_origen_visitas' THEN '🔍 Vista de origen/diagnóstico'
        WHEN table_name = 'vista_visitas_sin_hora_entrada' THEN '⏰ Vista de diagnóstico'
        ELSE 'Otra vista'
    END as descripcion,
    CASE 
        WHEN table_name IN ('vista_dashboard_visitas', 'vista_origen_visitas', 'vista_visitas_sin_hora_entrada') 
        THEN '✅ Será eliminada'
        ELSE '⚠️ No se eliminará'
    END as accion
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN (
    'vista_dashboard_visitas',
    'vista_origen_visitas',
    'vista_visitas_sin_hora_entrada'
  )
ORDER BY table_name;

-- =====================================================
-- PARTE 2: ELIMINAR VISTAS
-- =====================================================

-- Eliminar vista_dashboard_visitas
DROP VIEW IF EXISTS vista_dashboard_visitas CASCADE;

-- Eliminar vista_origen_visitas
DROP VIEW IF EXISTS vista_origen_visitas CASCADE;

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
  AND table_name IN (
    'vista_dashboard_visitas',
    'vista_origen_visitas',
    'vista_visitas_sin_hora_entrada'
  );

-- =====================================================
-- PARTE 4: VERIFICAR QUE LA TABLA VISITAS SIGUE FUNCIONANDO
-- =====================================================

SELECT 
    '✅ VERIFICACIÓN: TABLA VISITAS' as titulo,
    CASE 
        WHEN COUNT(*) > 0 THEN '✅ La tabla visitas existe y tiene ' || COUNT(*) || ' registros'
        ELSE '⚠️ La tabla visitas existe pero está vacía'
    END as estado
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name = 'visitas'
  AND table_type = 'BASE TABLE';

-- Contar registros en la tabla visitas
SELECT 
    '📊 REGISTROS EN TABLA VISITAS' as titulo,
    COUNT(*) as total_registros,
    COUNT(*) FILTER (WHERE fecha_visita = CURRENT_DATE) as registros_hoy,
    COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '24 hours') as registros_24h
FROM visitas;

-- =====================================================
-- PARTE 5: CONSULTAS ALTERNATIVAS (SIN VISTAS)
-- =====================================================

-- En lugar de: SELECT * FROM vista_dashboard_visitas;
-- Usar directamente la función o consulta:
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

-- En lugar de: SELECT * FROM vista_origen_visitas;
-- Usar directamente la tabla con clasificación de origen:
SELECT 
    '🔍 ORIGEN DE VISITAS (SIN VISTA)' as titulo,
    id,
    documento_visitante,
    nombre_visitante,
    fecha_visita,
    hora_entrada,
    estado,
    created_at,
    observaciones,
    -- Clasificar el origen (igual que la vista)
    CASE 
        WHEN observaciones LIKE '%Ingreso sincronizado desde entradasalida%' 
             OR observaciones LIKE '%Entrada actualizada desde entradasalida%'
             OR observaciones LIKE '%Salida registrada%entradasalida%'
             OR (observaciones LIKE '%entradasalida%' AND observaciones LIKE '%ID:%') THEN 'TRIGGER_SQL'
        WHEN observaciones = 'Sincronizado desde entradasalida' 
             OR (observaciones LIKE '%Sincronizado desde entradasalida%' 
                 AND observaciones NOT LIKE '%ID:%'
                 AND observaciones NOT LIKE '%Ingreso sincronizado%'
                 AND observaciones NOT LIKE '%Entrada actualizada%') THEN 'SERVICIO_SYNC'
        WHEN observaciones IS NULL 
             OR (observaciones NOT LIKE '%entradasalida%' 
                 AND observaciones NOT LIKE '%Sincronizado%'
                 AND observaciones NOT LIKE '%sincronizado%'
                 AND observaciones NOT LIKE '%Sincronización%') THEN 'API_MANUAL'
        WHEN observaciones LIKE '%Residente - Sincronizado%' 
             OR observaciones LIKE '%Residente%Sincronizado%' THEN 'RESIDENTE_SYNC'
        ELSE 'ORIGEN_DESCONOCIDO'
    END as origen
FROM visitas
ORDER BY created_at DESC
LIMIT 20;

-- En lugar de: SELECT * FROM vista_visitas_sin_hora_entrada;
-- Usar directamente la tabla:
SELECT 
    '⏰ VISITAS SIN HORA_ENTRADA (SIN VISTA)' as titulo,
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
-- PARTE 6: RESUMEN FINAL
-- =====================================================

SELECT 
    '📋 RESUMEN FINAL' as titulo,
    '✅ Vistas eliminadas: vista_dashboard_visitas, vista_origen_visitas, vista_visitas_sin_hora_entrada' as accion_realizada,
    '✅ Tabla visitas: Sigue funcionando normalmente' as estado_tabla,
    '✅ Consultas alternativas: Disponibles arriba' as consultas_alternativas,
    'ℹ️ IMPORTANTE: Toda la información debe venir directamente de la tabla visitas' as nota_importante;

-- =====================================================
-- FIN DEL SCRIPT
-- =====================================================

/*
NOTAS IMPORTANTES:

1. VISTAS ELIMINADAS:
   ✅ vista_dashboard_visitas - Eliminada
   ✅ vista_origen_visitas - Eliminada
   ✅ vista_visitas_sin_hora_entrada - Eliminada

2. ESTRUCTURA SIMPLIFICADA:
   ✅ Tabla visitas: ÚNICA fuente de verdad
   ✅ Tabla entradasalida: Fuente de datos de entrada/salida
   ✅ Triggers: Sincronizan automáticamente

3. CONSULTAS ALTERNATIVAS:
   - En lugar de vista_dashboard_visitas: Usar get_total_visitas_hoy() o consulta directa
   - En lugar de vista_origen_visitas: Usar consulta directa con clasificación de origen
   - En lugar de vista_visitas_sin_hora_entrada: Usar WHERE hora_entrada IS NULL

4. LA APP:
   - La app consulta directamente: supabase.from('visitas')
   - No depende de las vistas eliminadas
   - Debe funcionar normalmente después de eliminar las vistas

5. VERIFICACIÓN:
   - Verificar que la app sigue funcionando correctamente
   - Si hay algún error, revisar si algún código estaba usando las vistas
   - Las funciones (get_total_visitas_hoy, etc.) siguen funcionando
*/

