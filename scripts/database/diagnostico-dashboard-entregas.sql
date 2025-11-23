-- =====================================================
-- DIAGNÓSTICO: Dashboard Entregas y Servicios
-- Sistema de Control de Acceso V2
-- =====================================================
--
-- Este script verifica por qué la card de Entregas y Servicios
-- no muestra el total de hoy
--
-- =====================================================

-- VERIFICACIÓN 1: ¿Existe la tabla entregas_servicios?
SELECT 
    CASE 
        WHEN COUNT(*) > 0 THEN '✅ Tabla existe'
        ELSE '❌ Tabla NO existe'
    END as "Estado de la tabla",
    COUNT(*) as "Cantidad"
FROM information_schema.tables 
WHERE table_name = 'entregas_servicios';

-- VERIFICACIÓN 2: Contar entregas y servicios de hoy
SELECT 
    'Conteo manual' as "Método",
    COUNT(*) as "Total entregas hoy",
    COUNT(DISTINCT documento) as "Documentos únicos"
FROM entregas_servicios
WHERE fecha_entrada = CURRENT_DATE;

-- VERIFICACIÓN 3: Ver entregas y servicios de hoy en detalle
SELECT 
    id,
    nombre_completo as "Nombre",
    documento as "Documento",
    fecha_entrada as "Fecha Entrada",
    hora_entrada as "Hora Entrada",
    fecha_salida as "Fecha Salida",
    hora_salida as "Hora Salida",
    estado,
    created_at as "Creado"
FROM entregas_servicios
WHERE fecha_entrada = CURRENT_DATE
ORDER BY created_at DESC;

-- VERIFICACIÓN 4: Verificar fecha actual del servidor
SELECT 
    'Fecha del servidor' as "Info",
    CURRENT_DATE as "Fecha actual",
    CURRENT_TIMESTAMP as "Timestamp actual";

-- VERIFICACIÓN 5: Comparar con created_at (por si hay problema de fecha)
SELECT 
    'Comparación de fechas' as "Verificación",
    COUNT(*) FILTER (WHERE fecha_entrada = CURRENT_DATE) as "Con fecha_entrada = hoy",
    COUNT(*) FILTER (WHERE created_at::DATE = CURRENT_DATE) as "Con created_at = hoy",
    COUNT(*) FILTER (WHERE fecha_entrada IS NULL) as "Sin fecha_entrada",
    COUNT(*) as "Total registros"
FROM entregas_servicios;

-- VERIFICACIÓN 6: Ver entregas recientes (últimos 3 días)
SELECT 
    'Entregas recientes' as "Info",
    fecha_entrada as "Fecha",
    COUNT(*) as "Total",
    COUNT(DISTINCT documento) as "Documentos únicos",
    SUM(CASE WHEN estado = 'activa' THEN 1 ELSE 0 END) as "Activas",
    SUM(CASE WHEN estado = 'completada' THEN 1 ELSE 0 END) as "Completadas"
FROM entregas_servicios
WHERE fecha_entrada >= CURRENT_DATE - INTERVAL '3 days'
GROUP BY fecha_entrada
ORDER BY fecha_entrada DESC;

-- VERIFICACIÓN 7: Verificar estados
SELECT 
    estado as "Estado",
    COUNT(*) as "Cantidad",
    COUNT(*) FILTER (WHERE fecha_entrada = CURRENT_DATE) as "De hoy"
FROM entregas_servicios
GROUP BY estado
ORDER BY COUNT(*) DESC;

-- VERIFICACIÓN 8: Verificar si hay registros pero con fecha diferente
SELECT 
    'Resumen general' as "Info",
    COUNT(*) as "Total entregas",
    COUNT(*) FILTER (WHERE fecha_entrada = CURRENT_DATE) as "De hoy",
    COUNT(*) FILTER (WHERE estado = 'activa') as "Activas total",
    COUNT(*) FILTER (WHERE estado = 'activa' AND fecha_entrada = CURRENT_DATE) as "Activas de hoy"
FROM entregas_servicios;






