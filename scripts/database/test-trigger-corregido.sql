-- =====================================================
-- PRUEBA: Trigger Corregido de Visitas
-- Sistema de Control de Acceso V2
-- =====================================================
-- 
-- Este script prueba que el trigger corregido funciona correctamente
-- Usa valores 'ENTRADA' y 'SALIDA' para el campo i_o
-- =====================================================

-- =====================================================
-- PASO 1: Limpiar datos de prueba anteriores
-- =====================================================

DELETE FROM visitas 
WHERE documento_visitante IN ('12345678-9', '98765432-1')
  AND (observaciones LIKE '%Prueba%' OR observaciones LIKE '%entradasalida%');

DELETE FROM entradasalida 
WHERE rut IN ('12345678-9', '98765432-1');

-- =====================================================
-- TEST 1: Registro de ENTRADA (debe crear 1 registro)
-- =====================================================

-- 📝 TEST 1: Registrando ENTRADA...
INSERT INTO entradasalida (rut, fecha, i_o)
VALUES ('12345678-9', NOW(), 'ENTRADA');

-- Esperar un momento para el trigger
SELECT pg_sleep(0.5);

-- Verificar que se creó 1 registro en visitas
-- Esperado: 1 registro
SELECT 
    'TEST 1 - Conteo de registros' as test,
    COUNT(*) as total_registros,
    '1' as esperado
FROM visitas
WHERE documento_visitante = '12345678-9';

-- Ver detalle del registro
SELECT 
    'TEST 1 - Detalle' as test,
    id,
    documento_visitante,
    fecha_visita,
    hora_entrada,
    hora_salida,
    estado,
    'Debe tener hora_entrada llena y hora_salida = NULL, estado = activa' as validacion
FROM visitas
WHERE documento_visitante = '12345678-9'
ORDER BY created_at DESC
LIMIT 1;

-- =====================================================
-- TEST 2: Registro de SALIDA (debe ACTUALIZAR el mismo registro)
-- =====================================================

-- 📝 TEST 2: Registrando SALIDA para el mismo RUT y fecha...
INSERT INTO entradasalida (rut, fecha, i_o)
VALUES ('12345678-9', NOW(), 'SALIDA');

-- Esperar un momento para el trigger
SELECT pg_sleep(0.5);

-- Verificar que TODAVÍA hay 1 solo registro (no se creó otro)
-- Esperado: 1 registro (NO 2!)
SELECT 
    'TEST 2 - Conteo de registros' as test,
    COUNT(*) as total_registros,
    '1 (NO 2!)' as esperado
FROM visitas
WHERE documento_visitante = '12345678-9';

-- Ver detalle del registro actualizado
SELECT 
    'TEST 2 - Detalle' as test,
    id,
    documento_visitante,
    fecha_visita,
    hora_entrada,
    hora_salida,
    estado,
    'Debe tener hora_entrada Y hora_salida llenas, estado = completada' as validacion
FROM visitas
WHERE documento_visitante = '12345678-9'
ORDER BY created_at DESC
LIMIT 1;

-- =====================================================
-- TEST 3: Entrada duplicada (no debe crear otro registro)
-- =====================================================

-- 📝 TEST 3: Intentando registrar OTRA entrada para el mismo RUT y fecha...
INSERT INTO entradasalida (rut, fecha, i_o)
VALUES ('12345678-9', NOW(), 'ENTRADA');

-- Esperar un momento
SELECT pg_sleep(0.5);

-- Verificar que SIGUE habiendo 1 solo registro
SELECT 
    'TEST 3 - Conteo de registros' as test,
    COUNT(*) as total_registros,
    '1' as esperado
FROM visitas
WHERE documento_visitante = '12345678-9';

-- =====================================================
-- TEST 4: Nuevo visitante con entrada y salida
-- =====================================================

-- 📝 TEST 4: Nuevo visitante con entrada y salida...

-- Entrada
INSERT INTO entradasalida (rut, fecha, i_o)
VALUES ('98765432-1', NOW(), 'ENTRADA');

SELECT pg_sleep(0.5);

-- Verificar registros creados
SELECT 
    'TEST 4 - Después de ENTRADA' as test,
    COUNT(*) as total_registros,
    '1' as esperado
FROM visitas
WHERE documento_visitante = '98765432-1';

-- Salida
INSERT INTO entradasalida (rut, fecha, i_o)
VALUES ('98765432-1', NOW(), 'SALIDA');

SELECT pg_sleep(0.5);

-- Verificar que sigue siendo 1 registro
SELECT 
    'TEST 4 - Después de SALIDA' as test,
    COUNT(*) as total_registros,
    '1' as esperado
FROM visitas  
WHERE documento_visitante = '98765432-1';

-- =====================================================
-- RESUMEN DE PRUEBAS
-- =====================================================

-- 📊 RESUMEN DE PRUEBAS
SELECT 
    '===== RESUMEN DE PRUEBAS =====' as titulo;

SELECT 
    documento_visitante as RUT,
    COUNT(*) as total_registros,
    CASE 
        WHEN COUNT(*) = 1 THEN '✅ CORRECTO'
        ELSE '❌ ERROR (duplicado)'
    END as resultado
FROM visitas
WHERE documento_visitante IN ('12345678-9', '98765432-1')
GROUP BY documento_visitante;

-- Detalles de los registros creados
SELECT 
    '===== DETALLES DE REGISTROS =====' as titulo;

SELECT 
    id,
    documento_visitante as RUT,
    fecha_visita,
    hora_entrada,
    hora_salida,
    estado,
    CASE 
        WHEN hora_entrada IS NOT NULL AND hora_salida IS NOT NULL AND estado = 'completada' 
        THEN '✅ Visita completa'
        WHEN hora_entrada IS NOT NULL AND hora_salida IS NULL AND estado = 'activa'
        THEN '⏳ Visita activa (solo entrada)'
        ELSE '⚠️ Estado inesperado'
    END as validacion
FROM visitas
WHERE documento_visitante IN ('12345678-9', '98765432-1')
ORDER BY documento_visitante, created_at;

-- =====================================================
-- INTERPRETACIÓN DE RESULTADOS
-- =====================================================
-- 
-- ✅ ÉXITO: Si todos los resultados muestran "✅ CORRECTO"
--           el trigger está funcionando perfectamente y NO crea duplicados.
--
-- ❌ ERROR: Si ves "❌ ERROR (duplicado)", el trigger no se aplicó correctamente.
--           Vuelve a ejecutar fix-duplicados-visitas-trigger.sql
-- =====================================================

-- =====================================================
-- LIMPIEZA: Eliminar datos de prueba
-- =====================================================

-- Descomentar estas líneas si quieres limpiar los datos de prueba
-- DELETE FROM visitas WHERE documento_visitante IN ('12345678-9', '98765432-1');
-- DELETE FROM entradasalida WHERE rut IN ('12345678-9', '98765432-1');
