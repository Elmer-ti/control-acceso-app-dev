-- =====================================================
-- DIAGNÓSTICO COMPLETO: Dashboard Cards
-- Sistema de Control de Acceso V2
-- =====================================================
--
-- Este script verifica TODOS los aspectos que podrían causar
-- que las cards del dashboard no muestren los totales
--
-- =====================================================

-- =====================================================
-- PARTE 1: VERIFICACIÓN DE FUNCIONES SQL
-- =====================================================

SELECT 
    'Verificación de funciones SQL' as "Sección",
    proname as "Función",
    CASE 
        WHEN proname = 'get_total_visitas_hoy' THEN '✅ Existe'
        ELSE '❌ No existe'
    END as "Estado"
FROM pg_proc 
WHERE proname = 'get_total_visitas_hoy';

-- =====================================================
-- PARTE 2: VERIFICACIÓN DE DATOS - VISITAS
-- =====================================================

SELECT 
    'VISITAS - Resumen' as "Verificación",
    COUNT(*) as "Total visitas",
    COUNT(*) FILTER (WHERE fecha_visita = CURRENT_DATE) as "Visitas de hoy",
    COUNT(DISTINCT documento_visitante) FILTER (WHERE fecha_visita = CURRENT_DATE) as "Visitantes únicos hoy",
    COUNT(*) FILTER (WHERE estado = 'activa') as "Visitas activas total",
    COUNT(*) FILTER (WHERE estado = 'activa' AND fecha_visita = CURRENT_DATE) as "Visitas activas hoy"
FROM visitas;

-- Probar función SQL
SELECT 
    'VISITAS - Función SQL' as "Verificación",
    get_total_visitas_hoy() as "Total desde función",
    CASE 
        WHEN get_total_visitas_hoy() IS NULL THEN '❌ Retorna NULL'
        WHEN get_total_visitas_hoy() = 0 THEN '⚠️ Retorna 0'
        ELSE '✅ Retorna valor'
    END as "Estado";

-- Comparar métodos de conteo
SELECT 
    'VISITAS - Comparación' as "Verificación",
    get_total_visitas_hoy() as "Función SQL",
    (SELECT COUNT(*) FROM visitas WHERE fecha_visita = CURRENT_DATE) as "COUNT(*) simple",
    (SELECT COUNT(DISTINCT documento_visitante) FROM visitas WHERE fecha_visita = CURRENT_DATE) as "COUNT(DISTINCT)";

-- Ver visitas de hoy en detalle
SELECT 
    'VISITAS - Detalle de hoy' as "Verificación",
    id,
    documento_visitante as "RUT",
    fecha_visita as "Fecha",
    estado,
    created_at::DATE as "Fecha creación"
FROM visitas
WHERE fecha_visita = CURRENT_DATE
ORDER BY created_at DESC
LIMIT 10;

-- =====================================================
-- PARTE 3: VERIFICACIÓN DE DATOS - ENTREGAS Y SERVICIOS
-- =====================================================

SELECT 
    'ENTREGAS - Resumen' as "Verificación",
    COUNT(*) as "Total entregas",
    COUNT(*) FILTER (WHERE fecha_entrada = CURRENT_DATE) as "Entregas de hoy",
    COUNT(DISTINCT documento) FILTER (WHERE fecha_entrada = CURRENT_DATE) as "Documentos únicos hoy",
    COUNT(*) FILTER (WHERE estado = 'activa') as "Entregas activas total",
    COUNT(*) FILTER (WHERE estado = 'activa' AND fecha_entrada = CURRENT_DATE) as "Entregas activas hoy"
FROM entregas_servicios;

-- Ver entregas de hoy en detalle
SELECT 
    'ENTREGAS - Detalle de hoy' as "Verificación",
    id,
    nombre_completo as "Nombre",
    documento as "Documento",
    fecha_entrada as "Fecha",
    estado,
    created_at::DATE as "Fecha creación"
FROM entregas_servicios
WHERE fecha_entrada = CURRENT_DATE
ORDER BY created_at DESC
LIMIT 10;

-- =====================================================
-- PARTE 4: VERIFICACIÓN DE FECHAS
-- =====================================================

SELECT 
    'FECHAS - Servidor' as "Verificación",
    CURRENT_DATE as "Fecha actual del servidor",
    CURRENT_TIMESTAMP as "Timestamp actual",
    NOW() as "NOW()",
    CURRENT_TIME as "Hora actual";

-- Verificar si hay problemas de zona horaria
SELECT 
    'FECHAS - Visitas' as "Verificación",
    fecha_visita as "Fecha en BD",
    created_at::DATE as "Fecha creación",
    COUNT(*) as "Cantidad"
FROM visitas
WHERE created_at::DATE = CURRENT_DATE
  AND fecha_visita != CURRENT_DATE
GROUP BY fecha_visita, created_at::DATE
ORDER BY fecha_visita DESC;

SELECT 
    'FECHAS - Entregas' as "Verificación",
    fecha_entrada as "Fecha en BD",
    created_at::DATE as "Fecha creación",
    COUNT(*) as "Cantidad"
FROM entregas_servicios
WHERE created_at::DATE = CURRENT_DATE
  AND fecha_entrada != CURRENT_DATE
GROUP BY fecha_entrada, created_at::DATE
ORDER BY fecha_entrada DESC;

-- =====================================================
-- PARTE 5: VERIFICACIÓN DE USUARIOS Y RESIDENTES
-- =====================================================

SELECT 
    'USUARIOS - Resumen' as "Verificación",
    COUNT(*) as "Total usuarios",
    COUNT(*) FILTER (WHERE is_active = true) as "Usuarios activos"
FROM usuarios;

SELECT 
    'RESIDENTES - Resumen' as "Verificación",
    COUNT(*) as "Total residentes"
FROM residentes;

-- =====================================================
-- PARTE 6: RESUMEN FINAL
-- =====================================================

SELECT 
    'RESUMEN FINAL' as "Verificación",
    (SELECT get_total_visitas_hoy()) as "Visitas Hoy (función)",
    (SELECT COUNT(*) FROM visitas WHERE fecha_visita = CURRENT_DATE) as "Visitas Hoy (manual)",
    (SELECT COUNT(*) FROM entregas_servicios WHERE fecha_entrada = CURRENT_DATE) as "Entregas Hoy",
    (SELECT COUNT(*) FROM visitas WHERE estado = 'activa') as "Visitas Activas",
    (SELECT COUNT(*) FROM entregas_servicios WHERE estado = 'activa') as "Entregas Activas",
    (SELECT COUNT(*) FROM usuarios WHERE is_active = true) as "Usuarios Activos",
    (SELECT COUNT(*) FROM residentes) as "Total Residentes";






