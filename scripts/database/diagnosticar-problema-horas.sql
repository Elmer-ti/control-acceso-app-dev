-- =====================================================
-- DIAGNÓSTICO: Problema de Horas Intercambiadas
-- Sistema de Control de Acceso V2
-- =====================================================
--
-- Este script identifica visitas con horas incorrectas
-- (hora_entrada > hora_salida o viceversa)
--
-- =====================================================

-- PROBLEMA 1: Visitas donde hora_salida es anterior a hora_entrada
SELECT 
    id,
    documento_visitante as "RUT",
    fecha_visita as "Fecha",
    hora_entrada as "Hora Entrada",
    hora_salida as "Hora Salida",
    estado,
    CASE 
        WHEN hora_entrada IS NOT NULL AND hora_salida IS NOT NULL 
             AND hora_salida < hora_entrada 
        THEN '❌ Salida antes que entrada'
        WHEN hora_entrada IS NULL AND hora_salida IS NOT NULL 
        THEN '❌ Solo salida sin entrada'
        WHEN hora_entrada IS NOT NULL AND hora_salida IS NULL AND estado = 'completada'
        THEN '⚠️ Completada sin salida'
        ELSE '✅ OK'
    END as "Problema",
    observaciones
FROM visitas
WHERE (hora_entrada IS NOT NULL AND hora_salida IS NOT NULL AND hora_salida < hora_entrada)
   OR (hora_entrada IS NULL AND hora_salida IS NOT NULL)
   OR (hora_entrada IS NOT NULL AND hora_salida IS NULL AND estado = 'completada')
ORDER BY fecha_visita DESC, documento_visitante
LIMIT 50;

-- PROBLEMA 2: Comparar con entradasalida para ver discrepancias
SELECT 
    v.id as visita_id,
    v.documento_visitante as "RUT",
    v.fecha_visita as "Fecha Visita",
    v.hora_entrada as "Hora Entrada Visita",
    v.hora_salida as "Hora Salida Visita",
    v.estado as "Estado Visita",
    es_entrada.id as entrada_id,
    es_entrada.fecha as "Fecha Entrada",
    es_entrada.fecha::TIME as "Hora Entrada Real",
    es_entrada.i_o as "Tipo Entrada",
    es_salida.id as salida_id,
    es_salida.fecha as "Fecha Salida",
    es_salida.fecha::TIME as "Hora Salida Real",
    es_salida.i_o as "Tipo Salida"
FROM visitas v
LEFT JOIN entradasalida es_entrada ON 
    es_entrada.rut = v.documento_visitante 
    AND es_entrada.fecha::DATE = v.fecha_visita
    AND (es_entrada.i_o = 'I' OR es_entrada.i_o = 'ENTRADA')
LEFT JOIN entradasalida es_salida ON 
    es_salida.rut = v.documento_visitante 
    AND es_salida.fecha::DATE = v.fecha_visita
    AND (es_salida.i_o = 'O' OR es_salida.i_o = 'SALIDA')
WHERE v.hora_entrada IS NOT NULL OR v.hora_salida IS NOT NULL
ORDER BY v.fecha_visita DESC, v.documento_visitante
LIMIT 30;

-- PROBLEMA 3: Verificar orden de registros en entradasalida
SELECT 
    rut as "RUT",
    fecha::DATE as "Fecha",
    fecha::TIME as "Hora",
    i_o as "Tipo",
    id as "ID Registro",
    CASE 
        WHEN LAG(i_o) OVER (PARTITION BY rut, fecha::DATE ORDER BY fecha) = i_o 
        THEN '⚠️ Duplicado consecutivo'
        WHEN i_o = 'O' AND LAG(i_o) OVER (PARTITION BY rut, fecha::DATE ORDER BY fecha) IS NULL
        THEN '❌ Salida sin entrada previa'
        WHEN i_o = 'I' AND LAG(i_o) OVER (PARTITION BY rut, fecha::DATE ORDER BY fecha) = 'I'
        THEN '⚠️ Múltiples entradas'
        ELSE '✅ OK'
    END as "Problema"
FROM entradasalida
WHERE rut IS NOT NULL AND rut != ''
ORDER BY rut, fecha::DATE, fecha
LIMIT 50;

-- RESUMEN: Estadísticas de problemas
SELECT 
    COUNT(*) as "Total visitas",
    SUM(CASE WHEN hora_entrada IS NOT NULL AND hora_salida IS NOT NULL AND hora_salida < hora_entrada THEN 1 ELSE 0 END) as "Salida antes que entrada",
    SUM(CASE WHEN hora_entrada IS NULL AND hora_salida IS NOT NULL THEN 1 ELSE 0 END) as "Solo salida sin entrada",
    SUM(CASE WHEN hora_entrada IS NOT NULL AND hora_salida IS NULL AND estado = 'completada' THEN 1 ELSE 0 END) as "Completada sin salida",
    SUM(CASE WHEN hora_entrada IS NOT NULL AND hora_salida IS NOT NULL AND hora_salida >= hora_entrada THEN 1 ELSE 0 END) as "Horas correctas"
FROM visitas
WHERE hora_entrada IS NOT NULL OR hora_salida IS NOT NULL;






