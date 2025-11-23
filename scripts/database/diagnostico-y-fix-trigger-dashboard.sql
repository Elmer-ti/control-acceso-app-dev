-- =====================================================
-- DIAGNÓSTICO Y CORRECCIÓN: Trigger y Dashboard
-- Sistema de Control de Acceso V2
-- =====================================================
--
-- Este script diagnostica y corrige el problema de los totales
-- en las cards del dashboard después de los últimos cambios al trigger
--
-- =====================================================

-- =====================================================
-- PARTE 1: DIAGNÓSTICO - Verificar Triggers Activos
-- =====================================================

SELECT 
    'TRIGGERS ACTIVOS' as "Sección",
    tgname as "Nombre del Trigger",
    tgrelid::regclass as "Tabla",
    CASE 
        WHEN tgenabled = 'O' THEN '✅ Habilitado'
        WHEN tgenabled = 'D' THEN '❌ Deshabilitado'
        ELSE '⚠️ Otro estado'
    END as "Estado",
    pg_get_triggerdef(oid) as "Definición"
FROM pg_trigger 
WHERE tgrelid = 'entradasalida'::regclass
  AND tgname LIKE '%sync%' OR tgname LIKE '%sincroniz%'
ORDER BY tgname;

-- =====================================================
-- PARTE 2: DIAGNÓSTICO - Verificar Función Actual
-- =====================================================

SELECT 
    'FUNCIÓN ACTUAL' as "Sección",
    proname as "Nombre",
    pg_get_functiondef(oid) as "Definición"
FROM pg_proc 
WHERE proname = 'get_total_visitas_hoy';

-- =====================================================
-- PARTE 3: DIAGNÓSTICO - Verificar Visitas Creadas por Trigger
-- =====================================================

SELECT 
    'VISITAS DE HOY - Análisis' as "Verificación",
    COUNT(*) as "Total visitas hoy",
    COUNT(*) FILTER (WHERE observaciones LIKE '%entradasalida%' OR observaciones LIKE '%Sincronizado%' OR observaciones LIKE '%sincronizado%') as "Visitas desde trigger",
    COUNT(*) FILTER (WHERE estado = 'activa') as "Visitas activas",
    COUNT(*) FILTER (WHERE estado = 'completada') as "Visitas completadas",
    COUNT(*) FILTER (WHERE observaciones LIKE '%SALIDA%' OR observaciones LIKE '%Salida%') as "Visitas con salida en observaciones"
FROM visitas
WHERE fecha_visita = CURRENT_DATE;

-- Ver ejemplos de visitas de hoy
SELECT 
    'VISITAS DE HOY - Ejemplos' as "Verificación",
    id,
    documento_visitante as "RUT",
    fecha_visita as "Fecha",
    hora_entrada as "Entrada",
    hora_salida as "Salida",
    estado,
    LEFT(observaciones, 80) as "Observaciones (primeros 80 chars)",
    created_at as "Creado"
FROM visitas
WHERE fecha_visita = CURRENT_DATE
ORDER BY created_at DESC
LIMIT 10;

-- =====================================================
-- PARTE 4: DIAGNÓSTICO - Probar Función Actual
-- =====================================================

SELECT 
    'PRUEBA FUNCIÓN' as "Verificación",
    get_total_visitas_hoy() as "Total desde función",
    (SELECT COUNT(*) FROM visitas WHERE fecha_visita = CURRENT_DATE) as "Total manual simple",
    (SELECT COUNT(DISTINCT documento_visitante) FROM visitas WHERE fecha_visita = CURRENT_DATE) as "Total manual (únicos)",
    CASE 
        WHEN get_total_visitas_hoy() IS NULL THEN '❌ Retorna NULL'
        WHEN get_total_visitas_hoy() = 0 THEN '⚠️ Retorna 0'
        ELSE '✅ Retorna valor'
    END as "Estado";

-- =====================================================
-- PARTE 5: CORRECCIÓN - Función Simplificada y Correcta
-- =====================================================
-- La función debe contar TODAS las visitas de hoy, sin importar
-- si vienen del trigger o fueron creadas manualmente

CREATE OR REPLACE FUNCTION get_total_visitas_hoy()
RETURNS BIGINT AS $$
DECLARE
    fecha_hoy DATE;
    visitas_count BIGINT;
BEGIN
    -- Obtener fecha de hoy
    fecha_hoy := CURRENT_DATE;
    
    -- Contar TODAS las visitas de hoy
    -- IMPORTANTE: Contar todas, sin filtrar por observaciones o estado
    -- El dashboard debe mostrar el total de visitas registradas hoy
    SELECT COUNT(*) INTO visitas_count
    FROM visitas
    WHERE fecha_visita = fecha_hoy;
    
    -- Retornar total (siempre un número, nunca NULL)
    RETURN COALESCE(visitas_count, 0);
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- PARTE 6: VERIFICACIÓN POST-CORRECCIÓN
-- =====================================================

SELECT 
    'VERIFICACIÓN POST-CORRECCIÓN' as "Sección",
    get_total_visitas_hoy() as "Total desde función corregida",
    (SELECT COUNT(*) FROM visitas WHERE fecha_visita = CURRENT_DATE) as "Total manual (debe coincidir)",
    CASE 
        WHEN get_total_visitas_hoy() = (SELECT COUNT(*) FROM visitas WHERE fecha_visita = CURRENT_DATE) 
        THEN '✅ Coinciden'
        ELSE '❌ No coinciden'
    END as "Validación";

-- =====================================================
-- PARTE 7: VERIFICAR QUE EL TRIGGER ESTÁ FUNCIONANDO
-- =====================================================

-- Verificar si hay registros en entradasalida de hoy que no tienen visita correspondiente
SELECT 
    'ENTRADASALIDA SIN SINCRONIZAR' as "Verificación",
    COUNT(*) as "Registros sin sincronizar",
    COUNT(DISTINCT rut) as "RUTs únicos sin sincronizar"
FROM entradasalida es
WHERE es.fecha::DATE = CURRENT_DATE
  AND es.rut IS NOT NULL
  AND es.rut != ''
  AND LENGTH(TRIM(es.rut)) > 0
  AND (es.i_o = 'I' OR es.i_o = 'ENTRADA')
  AND NOT EXISTS (
      SELECT 1 
      FROM visitas v
      WHERE v.documento_visitante = es.rut
        AND v.fecha_visita = CURRENT_DATE
  );

-- =====================================================
-- RESUMEN FINAL
-- =====================================================

SELECT 
    'RESUMEN FINAL' as "Sección",
    get_total_visitas_hoy() as "Visitas Hoy (función)",
    (SELECT COUNT(*) FROM visitas WHERE fecha_visita = CURRENT_DATE) as "Visitas Hoy (manual)",
    (SELECT COUNT(*) FROM visitas WHERE estado = 'activa') as "Visitas Activas",
    (SELECT COUNT(*) FROM entregas_servicios WHERE fecha_entrada = CURRENT_DATE) as "Entregas Hoy",
    (SELECT COUNT(*) FROM entregas_servicios WHERE estado = 'activa') as "Entregas Activas",
    (SELECT COUNT(*) FROM usuarios WHERE is_active = true) as "Usuarios Activos",
    (SELECT COUNT(*) FROM residentes) as "Total Residentes";

-- =====================================================
-- FIN DEL SCRIPT
-- =====================================================

/*
NOTAS IMPORTANTES:

1. FUNCIÓN SIMPLIFICADA:
   - La función ahora cuenta TODAS las visitas de hoy sin filtros complejos
   - Esto asegura que el dashboard muestre el total correcto
   - Si el trigger funciona, todas las visitas de entradasalida estarán en visitas

2. TRIGGER:
   - El trigger debe estar activo y funcionando
   - Si hay registros en entradasalida sin sincronizar, el trigger no está funcionando
   - Verificar la sección "ENTRADASALIDA SIN SINCRONIZAR" para detectar problemas

3. VALIDACIÓN:
   - La función debe retornar el mismo valor que COUNT(*) manual
   - Si no coinciden, hay un problema con la función o los datos

4. PRÓXIMOS PASOS:
   - Si el trigger no está funcionando, ejecutar el script de corrección del trigger
   - Si la función retorna valores incorrectos, revisar la lógica de conteo
   - Verificar que las fechas estén correctas (CURRENT_DATE vs fecha_visita)
*/






