-- =====================================================
-- DIAGNÓSTICO COMPLETO: Dashboard Visitas Hoy
-- Sistema de Control de Acceso V2
-- =====================================================
--
-- Este script verifica paso a paso por qué la card del dashboard
-- no muestra el total de visitas de hoy
--
-- =====================================================

-- VERIFICACIÓN 1: ¿Existe la función get_total_visitas_hoy?
SELECT 
    CASE 
        WHEN COUNT(*) > 0 THEN '✅ Función existe'
        ELSE '❌ Función NO existe'
    END as "Estado de la función",
    COUNT(*) as "Cantidad"
FROM pg_proc 
WHERE proname = 'get_total_visitas_hoy';

-- VERIFICACIÓN 2: Probar la función directamente
SELECT 
    'Resultado de get_total_visitas_hoy()' as "Prueba",
    get_total_visitas_hoy() as "Total retornado",
    CASE 
        WHEN get_total_visitas_hoy() IS NULL THEN '❌ Retorna NULL'
        WHEN get_total_visitas_hoy() = 0 THEN '⚠️ Retorna 0'
        ELSE '✅ Retorna valor'
    END as "Estado";

-- VERIFICACIÓN 3: Contar visitas de hoy manualmente (método simple)
SELECT 
    'Conteo manual simple' as "Método",
    COUNT(*) as "Total visitas hoy",
    COUNT(DISTINCT documento_visitante) as "Visitantes únicos"
FROM visitas
WHERE fecha_visita = CURRENT_DATE;

-- VERIFICACIÓN 4: Ver las visitas de hoy en detalle
SELECT 
    id,
    documento_visitante as "RUT",
    fecha_visita as "Fecha",
    hora_entrada as "Entrada",
    hora_salida as "Salida",
    estado,
    created_at as "Creado",
    observaciones
FROM visitas
WHERE fecha_visita = CURRENT_DATE
ORDER BY created_at DESC;

-- VERIFICACIÓN 5: Comparar con entradasalida de hoy
SELECT 
    'Entradasalida de hoy' as "Fuente",
    COUNT(*) as "Total registros",
    COUNT(DISTINCT rut) as "RUTs únicos",
    SUM(CASE WHEN i_o IN ('I', 'ENTRADA') THEN 1 ELSE 0 END) as "Entradas",
    SUM(CASE WHEN i_o IN ('O', 'SALIDA') THEN 1 ELSE 0 END) as "Salidas"
FROM entradasalida
WHERE fecha::DATE = CURRENT_DATE
  AND rut IS NOT NULL
  AND rut != '';

-- VERIFICACIÓN 6: Verificar sincronización (visitas vs entradasalida)
SELECT 
    'Sincronización' as "Verificación",
    (SELECT COUNT(DISTINCT documento_visitante) 
     FROM visitas 
     WHERE fecha_visita = CURRENT_DATE) as "Visitas en tabla visitas",
    (SELECT COUNT(DISTINCT rut) 
     FROM entradasalida 
     WHERE fecha::DATE = CURRENT_DATE
       AND rut IS NOT NULL
       AND rut != ''
       AND (i_o = 'I' OR i_o = 'ENTRADA')) as "Entradas en entradasalida",
    (SELECT COUNT(DISTINCT documento_visitante) 
     FROM visitas v
     INNER JOIN entradasalida es ON v.documento_visitante = es.rut
     WHERE v.fecha_visita = CURRENT_DATE
       AND es.fecha::DATE = CURRENT_DATE) as "Visitas sincronizadas";

-- VERIFICACIÓN 7: Probar el fallback (lo que hace el código TypeScript)
-- Simular lo que hace el código: contar visitantes únicos
SELECT 
    'Fallback (simulado)' as "Método",
    COUNT(DISTINCT documento_visitante) as "Total visitantes únicos"
FROM visitas
WHERE fecha_visita = CURRENT_DATE;

-- VERIFICACIÓN 8: Verificar fecha actual del servidor
SELECT 
    'Fecha del servidor' as "Info",
    CURRENT_DATE as "Fecha actual",
    CURRENT_TIMESTAMP as "Timestamp actual",
    NOW() as "NOW()";

-- VERIFICACIÓN 9: Comparar todos los métodos
SELECT 
    'get_total_visitas_hoy()' as "Método",
    get_total_visitas_hoy()::TEXT as "Resultado"
UNION ALL
SELECT 
    'COUNT(*) visitas',
    COUNT(*)::TEXT
FROM visitas
WHERE fecha_visita = CURRENT_DATE
UNION ALL
SELECT 
    'COUNT(DISTINCT documento_visitante)',
    COUNT(DISTINCT documento_visitante)::TEXT
FROM visitas
WHERE fecha_visita = CURRENT_DATE
UNION ALL
SELECT 
    'COUNT(DISTINCT rut) entradasalida',
    COUNT(DISTINCT rut)::TEXT
FROM entradasalida
WHERE fecha::DATE = CURRENT_DATE
  AND rut IS NOT NULL
  AND rut != ''
  AND (i_o = 'I' OR i_o = 'ENTRADA');

-- VERIFICACIÓN 10: Verificar si hay visitas pero con fecha diferente
SELECT 
    'Visitas recientes (últimos 3 días)' as "Info",
    fecha_visita as "Fecha",
    COUNT(*) as "Total",
    COUNT(DISTINCT documento_visitante) as "Visitantes únicos"
FROM visitas
WHERE fecha_visita >= CURRENT_DATE - INTERVAL '3 days'
GROUP BY fecha_visita
ORDER BY fecha_visita DESC;
