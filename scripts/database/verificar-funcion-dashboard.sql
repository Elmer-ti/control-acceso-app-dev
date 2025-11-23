-- =====================================================
-- VERIFICACIÓN: Función Dashboard Visitas
-- Sistema de Control de Acceso V2
-- =====================================================
--
-- Este script verifica que la función get_total_visitas_hoy() existe y funciona
--
-- =====================================================

-- Verificar si la función existe
SELECT 
    proname as "Nombre de la Función",
    pronargs as "Argumentos",
    prorettype::regtype as "Tipo de Retorno"
FROM pg_proc 
WHERE proname = 'get_total_visitas_hoy';

-- Probar la función
SELECT get_total_visitas_hoy() as "Total Visitas Hoy";

-- Comparar con conteo manual
SELECT 
    get_total_visitas_hoy() as "Total desde función",
    (SELECT COUNT(*) 
     FROM (
         SELECT DISTINCT documento_visitante, fecha_visita
         FROM visitas 
         WHERE fecha_visita = CURRENT_DATE
     ) v) as "Total manual (sin duplicados)",
    (SELECT COUNT(*) 
     FROM visitas 
     WHERE fecha_visita = CURRENT_DATE) as "Total manual (con posibles duplicados)",
    (SELECT COUNT(DISTINCT documento_visitante) 
     FROM visitas 
     WHERE fecha_visita = CURRENT_DATE) as "Total visitantes únicos";

-- Ver visitas de hoy para debugging
SELECT 
    documento_visitante as "RUT",
    fecha_visita as "Fecha",
    hora_entrada as "Entrada",
    hora_salida as "Salida",
    estado,
    COUNT(*) OVER (PARTITION BY documento_visitante, fecha_visita) as "Duplicados"
FROM visitas
WHERE fecha_visita = CURRENT_DATE
ORDER BY documento_visitante, created_at;






