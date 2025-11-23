-- =====================================================
-- COMPARAR VISTA_ORIGEN_VISITAS vs TABLA VISITAS
-- Sistema de Control de Acceso V2
-- =====================================================
-- 
-- PROBLEMA:
-- La vista vista_origen_visitas muestra los últimos accesos
-- pero la tabla visitas no los muestra
--
-- OBJETIVO:
-- Identificar por qué hay diferencia entre lo que muestra
-- la vista y lo que muestra la tabla
--
-- IMPORTANTE: 
-- - Este script debe ejecutarse en Supabase SQL Editor
-- - Compara directamente los datos de ambas
--
-- =====================================================

-- =====================================================
-- PARTE 1: VERIFICAR DEFINICIÓN DE LA VISTA
-- =====================================================

SELECT 
    '🔍 DEFINICIÓN DE VISTA_ORIGEN_VISITAS' as titulo,
    view_definition
FROM information_schema.views
WHERE table_schema = 'public'
  AND table_name = 'vista_origen_visitas';

-- =====================================================
-- PARTE 2: COMPARAR CANTIDAD DE REGISTROS
-- =====================================================

SELECT 
    '📊 COMPARACIÓN DE CANTIDAD DE REGISTROS' as titulo,
    (SELECT COUNT(*) FROM visitas) as total_tabla_visitas,
    (SELECT COUNT(*) FROM vista_origen_visitas) as total_vista_origen_visitas,
    (SELECT COUNT(*) FROM visitas WHERE fecha_visita = CURRENT_DATE) as visitas_hoy_tabla,
    (SELECT COUNT(*) FROM vista_origen_visitas WHERE fecha_visita = CURRENT_DATE) as visitas_hoy_vista,
    (SELECT COUNT(*) FROM visitas WHERE created_at >= NOW() - INTERVAL '24 hours') as visitas_24h_tabla,
    (SELECT COUNT(*) FROM vista_origen_visitas WHERE created_at >= NOW() - INTERVAL '24 hours') as visitas_24h_vista;

-- =====================================================
-- PARTE 3: ÚLTIMOS REGISTROS EN LA VISTA
-- =====================================================

SELECT 
    '📋 ÚLTIMOS 20 REGISTROS EN VISTA_ORIGEN_VISITAS' as titulo,
    id,
    documento_visitante,
    nombre_visitante,
    fecha_visita,
    hora_entrada,
    estado,
    origen,
    created_at,
    observaciones
FROM vista_origen_visitas
ORDER BY created_at DESC
LIMIT 20;

-- =====================================================
-- PARTE 4: ÚLTIMOS REGISTROS EN LA TABLA
-- =====================================================

SELECT 
    '📋 ÚLTIMOS 20 REGISTROS EN TABLA VISITAS' as titulo,
    id,
    documento_visitante,
    nombre_visitante,
    fecha_visita,
    hora_entrada,
    estado,
    created_at,
    observaciones
FROM visitas
ORDER BY created_at DESC
LIMIT 20;

-- =====================================================
-- PARTE 5: COMPARAR REGISTRO POR REGISTRO
-- =====================================================

-- IDs que están en la vista pero no en la tabla (no debería pasar)
SELECT 
    '🚨 IDs EN VISTA PERO NO EN TABLA (ERROR)' as titulo,
    v.id,
    v.documento_visitante,
    v.fecha_visita,
    v.created_at
FROM vista_origen_visitas v
WHERE NOT EXISTS (
    SELECT 1 FROM visitas t WHERE t.id = v.id
)
ORDER BY v.created_at DESC
LIMIT 20;

-- IDs que están en la tabla pero no en la vista (puede ser por filtros)
SELECT 
    '⚠️ IDs EN TABLA PERO NO EN VISTA' as titulo,
    t.id,
    t.documento_visitante,
    t.fecha_visita,
    t.created_at,
    t.observaciones
FROM visitas t
WHERE NOT EXISTS (
    SELECT 1 FROM vista_origen_visitas v WHERE v.id = t.id
)
ORDER BY t.created_at DESC
LIMIT 20;

-- =====================================================
-- PARTE 6: VERIFICAR FILTROS O CONDICIONES EN LA VISTA
-- =====================================================

-- Ver si la vista tiene algún WHERE que filtre registros
SELECT 
    '🔍 ANÁLISIS: ¿LA VISTA FILTRA REGISTROS?' as titulo,
    CASE 
        WHEN (SELECT COUNT(*) FROM visitas) = (SELECT COUNT(*) FROM vista_origen_visitas) 
        THEN '✅ La vista muestra TODOS los registros de la tabla'
        WHEN (SELECT COUNT(*) FROM visitas) > (SELECT COUNT(*) FROM vista_origen_visitas)
        THEN '⚠️ La vista muestra MENOS registros que la tabla (puede tener filtros)'
        ELSE '❌ ERROR: La vista muestra MÁS registros que la tabla (imposible)'
    END as analisis;

-- =====================================================
-- PARTE 7: VERIFICAR PERMISOS RLS (Row Level Security)
-- =====================================================

SELECT 
    '🔐 VERIFICAR PERMISOS RLS' as titulo,
    schemaname,
    tablename,
    CASE 
        WHEN rowsecurity THEN '✅ RLS ACTIVADO'
        ELSE '❌ RLS DESACTIVADO'
    END as rls_estado
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('visitas', 'vista_origen_visitas')
ORDER BY tablename;

-- Ver políticas RLS en visitas
SELECT 
    '🔐 POLÍTICAS RLS EN VISITAS' as titulo,
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'visitas'
ORDER BY policyname;

-- =====================================================
-- PARTE 8: PROBAR CONSULTA DIRECTA CON MISMOS FILTROS
-- =====================================================

-- Consulta equivalente a la vista pero directamente en la tabla
SELECT 
    '🔍 CONSULTA DIRECTA EN TABLA (EQUIVALENTE A VISTA)' as titulo,
    v.id,
    v.documento_visitante,
    v.nombre_visitante,
    v.fecha_visita,
    v.hora_entrada,
    v.hora_salida,
    v.estado,
    v.created_at,
    v.updated_at,
    v.observaciones,
    -- Clasificar el origen (igual que la vista)
    CASE 
        WHEN v.observaciones LIKE '%Ingreso sincronizado desde entradasalida%' 
             OR v.observaciones LIKE '%Entrada actualizada desde entradasalida%'
             OR v.observaciones LIKE '%Salida registrada%entradasalida%'
             OR (v.observaciones LIKE '%entradasalida%' AND v.observaciones LIKE '%ID:%') THEN 'TRIGGER_SQL'
        WHEN v.observaciones = 'Sincronizado desde entradasalida' 
             OR (v.observaciones LIKE '%Sincronizado desde entradasalida%' 
                 AND v.observaciones NOT LIKE '%ID:%'
                 AND v.observaciones NOT LIKE '%Ingreso sincronizado%'
                 AND v.observaciones NOT LIKE '%Entrada actualizada%') THEN 'SERVICIO_SYNC'
        WHEN v.observaciones IS NULL 
             OR (v.observaciones NOT LIKE '%entradasalida%' 
                 AND v.observaciones NOT LIKE '%Sincronizado%'
                 AND v.observaciones NOT LIKE '%sincronizado%'
                 AND v.observaciones NOT LIKE '%Sincronización%') THEN 'API_MANUAL'
        WHEN v.observaciones LIKE '%Residente - Sincronizado%' 
             OR v.observaciones LIKE '%Residente%Sincronizado%' THEN 'RESIDENTE_SYNC'
        ELSE 'ORIGEN_DESCONOCIDO'
    END as origen
FROM visitas v
ORDER BY v.created_at DESC
LIMIT 20;

-- =====================================================
-- PARTE 9: COMPARAR REGISTROS RECIENTES ESPECÍFICOS
-- =====================================================

-- Comparar los últimos 10 registros de ambas
WITH vista_recientes AS (
    SELECT 
        id,
        documento_visitante,
        fecha_visita,
        hora_entrada,
        estado,
        origen,
        created_at
    FROM vista_origen_visitas
    ORDER BY created_at DESC
    LIMIT 10
),
tabla_recientes AS (
    SELECT 
        id,
        documento_visitante,
        fecha_visita,
        hora_entrada,
        estado,
        created_at
    FROM visitas
    ORDER BY created_at DESC
    LIMIT 10
)
SELECT 
    '🔍 COMPARACIÓN: ÚLTIMOS 10 REGISTROS' as titulo,
    COALESCE(v.id, t.id) as id,
    COALESCE(v.documento_visitante, t.documento_visitante) as documento,
    COALESCE(v.fecha_visita, t.fecha_visita) as fecha,
    CASE 
        WHEN v.id IS NOT NULL AND t.id IS NOT NULL THEN '✅ EN AMBAS'
        WHEN v.id IS NOT NULL THEN '⚠️ SOLO EN VISTA'
        WHEN t.id IS NOT NULL THEN '⚠️ SOLO EN TABLA'
    END as ubicacion,
    v.origen as origen_vista,
    v.created_at as created_vista,
    t.created_at as created_tabla
FROM vista_recientes v
FULL OUTER JOIN tabla_recientes t ON v.id = t.id
ORDER BY COALESCE(v.created_at, t.created_at) DESC;

-- =====================================================
-- PARTE 10: DIAGNÓSTICO FINAL
-- =====================================================

WITH estadisticas AS (
    SELECT 
        (SELECT COUNT(*) FROM visitas) as total_tabla,
        (SELECT COUNT(*) FROM vista_origen_visitas) as total_vista,
        (SELECT COUNT(*) FROM visitas WHERE created_at >= NOW() - INTERVAL '24 hours') as tabla_24h,
        (SELECT COUNT(*) FROM vista_origen_visitas WHERE created_at >= NOW() - INTERVAL '24 hours') as vista_24h,
        (SELECT COUNT(*) FROM visitas WHERE fecha_visita = CURRENT_DATE) as tabla_hoy,
        (SELECT COUNT(*) FROM vista_origen_visitas WHERE fecha_visita = CURRENT_DATE) as vista_hoy
)
SELECT 
    '💡 DIAGNÓSTICO FINAL' as titulo,
    estadisticas.total_tabla,
    estadisticas.total_vista,
    estadisticas.tabla_24h,
    estadisticas.vista_24h,
    estadisticas.tabla_hoy,
    estadisticas.vista_hoy,
    CASE 
        WHEN estadisticas.total_tabla = estadisticas.total_vista THEN 
            '✅ La vista muestra todos los registros. Si no ves datos en la app, puede ser un problema de RLS o de cómo se consulta la tabla.'
        WHEN estadisticas.total_tabla > estadisticas.total_vista THEN 
            '⚠️ La vista muestra MENOS registros. Revisar si la vista tiene filtros WHERE.'
        ELSE 
            '❌ ERROR: La vista muestra MÁS registros que la tabla (imposible). Revisar definición de la vista.'
    END as diagnostico,
    CASE 
        WHEN estadisticas.tabla_24h = 0 AND estadisticas.vista_24h > 0 THEN 
            '🚨 CRÍTICO: Hay datos en la vista pero NO en la tabla. Esto es imposible. Revisar inmediatamente.'
        WHEN estadisticas.tabla_24h > estadisticas.vista_24h THEN 
            '⚠️ Hay más datos recientes en la tabla que en la vista. La vista puede tener filtros.'
        WHEN estadisticas.tabla_24h < estadisticas.vista_24h THEN 
            '❌ ERROR: Hay más datos en la vista que en la tabla. Revisar definición de la vista.'
        ELSE 
            '✅ Los conteos coinciden. Si no ves datos, verificar permisos RLS o cómo se consulta desde la app.'
    END as analisis_recientes
FROM estadisticas;

-- =====================================================
-- PARTE 11: VERIFICAR CÓMO LA APP CONSULTA LA TABLA
-- =====================================================

-- Simular la consulta que hace la app (según app/api/visitas/route.ts línea 39)
SELECT 
    '🔍 SIMULACIÓN: CONSULTA QUE HACE LA APP' as titulo,
    id,
    documento_visitante,
    nombre_visitante,
    fecha_visita,
    hora_entrada,
    hora_salida,
    estado,
    observaciones,
    created_at,
    updated_at
FROM visitas
ORDER BY created_at DESC, id DESC
LIMIT 20;

-- =====================================================
-- FIN DEL SCRIPT
-- =====================================================

/*
NOTAS IMPORTANTES:

1. La vista vista_origen_visitas es SOLO una consulta sobre la tabla visitas
2. NO puede tener datos que la tabla no tenga
3. Si la vista muestra datos que la tabla no muestra, puede ser:
   - Problema de permisos RLS (Row Level Security)
   - La app está consultando con filtros diferentes
   - Problema de caché en la app
   - La vista está consultando otra tabla (revisar definición)

4. La app consulta: supabase.from('visitas') - línea 39 de app/api/visitas/route.ts
5. Si la vista muestra datos pero la tabla no, verificar:
   - Permisos RLS en la tabla visitas
   - Si hay filtros en la consulta de la app
   - Si hay problemas de sincronización

CONSULTAS ÚTILES:

-- Ver todos los registros sin filtros
SELECT * FROM visitas ORDER BY created_at DESC LIMIT 50;

-- Ver todos los registros de la vista
SELECT * FROM vista_origen_visitas ORDER BY created_at DESC LIMIT 50;

-- Comparar directamente
SELECT 
    'TABLA' as fuente,
    COUNT(*) as total
FROM visitas
UNION ALL
SELECT 
    'VISTA' as fuente,
    COUNT(*) as total
FROM vista_origen_visitas;
*/




