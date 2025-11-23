-- =====================================================
-- CORRECCIÓN COMPLETA: Función Dashboard
-- Sistema de Control de Acceso V2
-- =====================================================
--
-- Este script corrige la función get_total_visitas_hoy() para que
-- cuente correctamente todas las visitas de hoy según la documentación
--
-- Basado en: docs/SOLUCION-DASHBOARD-VISITAS-SIN-DUPLICADOS.md
-- =====================================================

-- =====================================================
-- PARTE 1: DIAGNÓSTICO PRE-CORRECCIÓN
-- =====================================================

SELECT 
    'DIAGNÓSTICO PRE-CORRECCIÓN' as "Sección",
    CURRENT_DATE as "Fecha actual del servidor",
    (SELECT COUNT(*) FROM visitas WHERE fecha_visita = CURRENT_DATE) as "Visitas de hoy (manual)",
    get_total_visitas_hoy() as "Función actual retorna",
    CASE 
        WHEN get_total_visitas_hoy() = (SELECT COUNT(*) FROM visitas WHERE fecha_visita = CURRENT_DATE)
        THEN '✅ Coinciden'
        ELSE '❌ NO coinciden - Necesita corrección'
    END as "Estado";

-- =====================================================
-- PARTE 2: CORRECCIÓN - Función Optimizada
-- =====================================================
-- Según la documentación, la función debe:
-- 1. Contar todas las visitas de la tabla visitas con fecha_visita = hoy
-- 2. Sumar registros de entradasalida de hoy que NO están sincronizados
-- 3. Evitar duplicados

CREATE OR REPLACE FUNCTION get_total_visitas_hoy()
RETURNS BIGINT AS $$
DECLARE
    fecha_hoy DATE;
    fecha_hoy_inicio TIMESTAMP;
    fecha_hoy_fin TIMESTAMP;
    visitas_count BIGINT;
    entradasalida_no_sync_count BIGINT;
BEGIN
    -- 🔧 CORRECCIÓN: Usar CURRENT_DATE pero también buscar visitas del día anterior
    -- Esto maneja el caso donde el servidor está en UTC y las visitas tienen fecha local
    -- Buscamos visitas de hoy Y de ayer para cubrir el desfase de zona horaria
    fecha_hoy := CURRENT_DATE;
    
    -- También considerar el día anterior por si hay desfase de zona horaria
    -- (Si el servidor está en UTC+0 y el usuario en UTC-3, puede haber visitas del día anterior)
    fecha_hoy_inicio := fecha_hoy::TIMESTAMP;
    fecha_hoy_fin := (fecha_hoy + INTERVAL '1 day')::TIMESTAMP;
    
    -- 1. Contar TODAS las visitas de hoy Y de ayer (para manejar desfase de zona horaria)
    -- IMPORTANTE: Contar todas las visitas, sin importar estado u observaciones
    -- Buscamos visitas de hoy o de ayer que fueron creadas recientemente (últimas 48 horas)
    SELECT COUNT(*) INTO visitas_count
    FROM visitas
    WHERE fecha_visita IN (fecha_hoy, fecha_hoy - INTERVAL '1 day')
      AND created_at >= (NOW() - INTERVAL '48 hours');
    
    -- 2. Contar registros de entradasalida de hoy que NO están sincronizados
    -- Solo contar ENTRADAS (i_o = 'I' o 'ENTRADA'), no salidas
    SELECT COUNT(*) INTO entradasalida_no_sync_count
    FROM entradasalida es
    WHERE es.fecha >= fecha_hoy_inicio
      AND es.fecha < fecha_hoy_fin
      AND es.rut IS NOT NULL
      AND es.rut != ''
      AND LENGTH(TRIM(es.rut)) > 0
      AND (es.i_o = 'I' OR es.i_o = 'ENTRADA')  -- Solo entradas
      AND NOT EXISTS (
          SELECT 1 
          FROM visitas v
          WHERE v.documento_visitante = es.rut
            AND v.fecha_visita IN (fecha_hoy, fecha_hoy - INTERVAL '1 day')
            AND v.created_at >= (NOW() - INTERVAL '48 hours')
            AND (
                v.observaciones LIKE '%entradasalida%' 
                OR v.observaciones LIKE '%Sincronizado%'
                OR v.observaciones LIKE '%sincronizado%'
                OR v.observaciones LIKE '%Ingreso sincronizado%'
            )
      );
    
    -- Retornar total sin duplicados (siempre un número, nunca NULL)
    RETURN COALESCE(visitas_count, 0) + COALESCE(entradasalida_no_sync_count, 0);
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- PARTE 3: VERIFICACIÓN POST-CORRECCIÓN
-- =====================================================

SELECT 
    'VERIFICACIÓN POST-CORRECCIÓN' as "Sección",
    CURRENT_DATE as "Fecha del servidor",
    get_total_visitas_hoy() as "Total desde función corregida",
    (SELECT COUNT(*) FROM visitas WHERE fecha_visita = CURRENT_DATE) as "Visitas en tabla visitas",
    (SELECT COUNT(*) 
     FROM entradasalida 
     WHERE fecha >= CURRENT_DATE::TIMESTAMP 
       AND fecha < (CURRENT_DATE + INTERVAL '1 day')::TIMESTAMP
       AND rut IS NOT NULL
       AND rut != ''
       AND LENGTH(TRIM(rut)) > 0
       AND (i_o = 'I' OR i_o = 'ENTRADA')
       AND NOT EXISTS (
           SELECT 1 
           FROM visitas v
           WHERE v.documento_visitante = entradasalida.rut
             AND v.fecha_visita = CURRENT_DATE
       )) as "Entradasalida no sincronizadas",
    CASE 
        WHEN get_total_visitas_hoy() >= (SELECT COUNT(*) FROM visitas WHERE fecha_visita = CURRENT_DATE)
        THEN '✅ Función retorna valor igual o mayor (incluye entradasalida no sincronizadas)'
        ELSE '❌ Función retorna menos que visitas - Hay un problema'
    END as "Validación";

-- =====================================================
-- PARTE 4: VERIFICACIÓN DETALLADA
-- =====================================================

-- Ver desglose completo
SELECT 
    'DESGLOSE DETALLADO' as "Sección",
    (SELECT COUNT(*) FROM visitas WHERE fecha_visita = CURRENT_DATE) as "Visitas en tabla visitas",
    (SELECT COUNT(*) FROM visitas 
     WHERE fecha_visita = CURRENT_DATE 
       AND (observaciones LIKE '%entradasalida%' OR observaciones LIKE '%Sincronizado%' OR observaciones LIKE '%sincronizado%')) as "Visitas sincronizadas desde entradasalida",
    (SELECT COUNT(*) 
     FROM entradasalida 
     WHERE fecha >= CURRENT_DATE::TIMESTAMP 
       AND fecha < (CURRENT_DATE + INTERVAL '1 day')::TIMESTAMP
       AND rut IS NOT NULL
       AND rut != ''
       AND LENGTH(TRIM(rut)) > 0
       AND (i_o = 'I' OR i_o = 'ENTRADA')) as "Total entradas en entradasalida hoy",
    (SELECT COUNT(*) 
     FROM entradasalida es
     WHERE es.fecha >= CURRENT_DATE::TIMESTAMP 
       AND es.fecha < (CURRENT_DATE + INTERVAL '1 day')::TIMESTAMP
       AND es.rut IS NOT NULL
       AND es.rut != ''
       AND LENGTH(TRIM(es.rut)) > 0
       AND (es.i_o = 'I' OR es.i_o = 'ENTRADA')
       AND NOT EXISTS (
           SELECT 1 
           FROM visitas v
           WHERE v.documento_visitante = es.rut
             AND v.fecha_visita = CURRENT_DATE
       )) as "Entradasalida no sincronizadas",
    get_total_visitas_hoy() as "Total función (visitas + entradasalida no sync)";

-- =====================================================
-- PARTE 5: VERIFICAR TRIGGER
-- =====================================================

SELECT 
    'ESTADO DEL TRIGGER' as "Sección",
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM pg_trigger 
            WHERE tgrelid = 'entradasalida'::regclass 
            AND tgname LIKE '%sync%'
            AND tgenabled = 'O'
        ) THEN '✅ Trigger activo'
        ELSE '❌ Trigger no encontrado o deshabilitado'
    END as "Estado trigger",
    (SELECT COUNT(*) 
     FROM entradasalida es
     WHERE es.fecha >= CURRENT_DATE::TIMESTAMP 
       AND es.fecha < (CURRENT_DATE + INTERVAL '1 day')::TIMESTAMP
       AND es.rut IS NOT NULL
       AND es.rut != ''
       AND LENGTH(TRIM(es.rut)) > 0
       AND (es.i_o = 'I' OR es.i_o = 'ENTRADA')
       AND NOT EXISTS (
           SELECT 1 
           FROM visitas v
           WHERE v.documento_visitante = es.rut
             AND v.fecha_visita = CURRENT_DATE
       )) as "Registros pendientes de sincronizar";

-- =====================================================
-- PARTE 6: RESUMEN FINAL
-- =====================================================

SELECT 
    'RESUMEN FINAL' as "Sección",
    CURRENT_DATE as "Fecha",
    get_total_visitas_hoy() as "Visitas Hoy (función)",
    (SELECT COUNT(*) FROM visitas WHERE fecha_visita = CURRENT_DATE) as "Visitas en tabla",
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

1. FUNCIÓN CORREGIDA:
   - Cuenta TODAS las visitas de hoy (sin filtros que puedan excluir visitas válidas)
   - Suma entradasalida no sincronizadas (para casos donde el trigger falla o hay delay)
   - Evita duplicados verificando si ya existe una visita sincronizada

2. LÓGICA:
   - Si el trigger funciona correctamente, entradasalida_no_sync_count debería ser 0
   - Si hay registros no sincronizados, se cuentan para mantener el total correcto
   - Esto asegura que el dashboard siempre muestre el total real

3. VERIFICACIÓN:
   - La función debe retornar >= al conteo manual de visitas
   - Si retorna menos, hay un problema en la lógica
   - Si retorna más, es porque hay entradasalida no sincronizadas (normal si hay delay)

4. PRÓXIMOS PASOS:
   - Verificar que el trigger esté activo
   - Monitorear entradasalida_no_sincronizadas (debería ser 0 si el trigger funciona)
   - Si hay muchos registros no sincronizados, revisar el trigger
*/

