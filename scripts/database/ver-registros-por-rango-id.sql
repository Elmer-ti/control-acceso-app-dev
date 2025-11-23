-- =====================================================
-- Ver registros de visitas por rango de ID
-- Útil si sabes que hay registros con IDs más altos
-- =====================================================

-- Ver el ID máximo actual
SELECT MAX(id) as ultimo_id, COUNT(*) as total_registros FROM visitas;

-- Ver registros con ID mayor a un número específico
-- (Cambia 1700 por el último ID que ves en la tabla)
SELECT * FROM visitas
WHERE id > 1700
ORDER BY id DESC;

-- Ver registros con ID mayor a 1700 (ajusta según necesites)
SELECT 
    id,
    nombre_visitante,
    documento_visitante,
    fecha_visita,
    estado,
    created_at,
    updated_at
FROM visitas
WHERE id > 1700
ORDER BY id DESC
LIMIT 100;

-- Ver todos los IDs en orden descendente (solo IDs, útil para verificar)
SELECT id FROM visitas
ORDER BY id DESC
LIMIT 100;




