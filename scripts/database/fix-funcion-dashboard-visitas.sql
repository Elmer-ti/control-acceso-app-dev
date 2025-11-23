-- =====================================================
-- CORRECCIÓN: Función Dashboard Visitas
-- Sistema de Control de Acceso V2
-- =====================================================
--
-- PROBLEMA: La función no cuenta correctamente las visitas de hoy
-- SOLUCIÓN: Simplificar la lógica para contar todas las visitas de hoy
--
-- =====================================================

-- CORRECCIÓN: Función optimizada para dashboard
CREATE OR REPLACE FUNCTION get_total_visitas_hoy()
RETURNS BIGINT AS $$
DECLARE
    fecha_hoy DATE;
    visitas_count BIGINT;
BEGIN
    -- Obtener fecha de hoy
    fecha_hoy := CURRENT_DATE;
    
    -- Contar TODAS las visitas de hoy (sin filtrar por observaciones)
    -- Contar visitas únicas por RUT y fecha para evitar duplicados
    SELECT COUNT(*) INTO visitas_count
    FROM (
        SELECT DISTINCT documento_visitante, fecha_visita
        FROM visitas
        WHERE fecha_visita = fecha_hoy
    ) visitas_unicas;
    
    -- Retornar total (siempre un número, nunca NULL)
    RETURN COALESCE(visitas_count, 0);
END;
$$ LANGUAGE plpgsql;

-- Verificar que la función funciona
SELECT get_total_visitas_hoy() as total_visitas_hoy;

-- Comparar con conteo manual para verificación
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
     WHERE fecha_visita = CURRENT_DATE) as "Total manual (con posibles duplicados)";
