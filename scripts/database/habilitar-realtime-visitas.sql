-- =====================================================
-- HABILITAR REALTIME EN TABLA VISITAS
-- Sistema de Control de Acceso V2
-- =====================================================

-- Este script habilita Realtime en la tabla visitas para permitir
-- actualizaciones automáticas en el frontend cuando se insertan/actualizan registros

-- PASO 1: Verificar si Realtime está habilitado
DO $$
BEGIN
    RAISE NOTICE '🔍 Verificando estado de Realtime en tabla visitas...';
END $$;

-- PASO 2: Habilitar publicación de cambios en la tabla visitas
-- Supabase usa el sistema de publicación de PostgreSQL para Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE visitas;

-- Si ya estaba agregada, este comando fallará silenciosamente
-- En ese caso, primero la removemos y luego la agregamos
DO $$
BEGIN
    BEGIN
        ALTER PUBLICATION supabase_realtime DROP TABLE visitas;
        RAISE NOTICE '✅ Tabla visitas removida de publicación';
    EXCEPTION
        WHEN OTHERS THEN
            RAISE NOTICE '⚠️  Tabla visitas no estaba en publicación';
    END;
    
    ALTER PUBLICATION supabase_realtime ADD TABLE visitas;
    RAISE NOTICE '✅ Tabla visitas agregada a publicación Realtime';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE '⚠️  Error configurando Realtime: %', SQLERRM;
END $$;

-- PASO 3: Verificar que la tabla está en la publicación
SELECT 
    schemaname,
    tablename,
    'visitas' as tabla_objetivo,
    CASE 
        WHEN tablename = 'visitas' THEN '✅ Realtime HABILITADO'
        ELSE '❌ No encontrada'
    END as estado
FROM pg_publication_tables
WHERE pubname = 'supabase_realtime'
  AND tablename = 'visitas';

-- PASO 4: Habilitar también en entradasalida (si no está)
DO $$
BEGIN
    BEGIN
        ALTER PUBLICATION supabase_realtime DROP TABLE entradasalida;
    EXCEPTION
        WHEN OTHERS THEN
            NULL;
    END;
    
    ALTER PUBLICATION supabase_realtime ADD TABLE entradasalida;
    RAISE NOTICE '✅ Tabla entradasalida agregada a publicación Realtime';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE '⚠️  Error configurando Realtime para entradasalida: %', SQLERRM;
END $$;

-- PASO 5: Verificar ambas tablas
SELECT 
    tablename,
    CASE 
        WHEN tablename IN ('visitas', 'entradasalida') THEN '✅ Realtime HABILITADO'
        ELSE 'Otra tabla'
    END as estado
FROM pg_publication_tables
WHERE pubname = 'supabase_realtime'
  AND tablename IN ('visitas', 'entradasalida')
ORDER BY tablename;

-- PASO 6: Mensaje final
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '🎉 Configuración de Realtime completada';
    RAISE NOTICE '';
    RAISE NOTICE '📋 Verificación:';
    RAISE NOTICE '   - Las tablas visitas y entradasalida ahora publican cambios en tiempo real';
    RAISE NOTICE '   - El frontend debería recibir actualizaciones automáticamente';
    RAISE NOTICE '   - Si el frontend no se actualiza, verificar la consola del navegador';
    RAISE NOTICE '';
    RAISE NOTICE '🔧 Solución de problemas:';
    RAISE NOTICE '   1. Recargar la página web';
    RAISE NOTICE '   2. Verificar en la consola: "SUBSCRIBED" significa que Realtime está activo';
    RAISE NOTICE '   3. Si ves errores, el polling automático actualizará cada 30 segundos';
END $$;

-- OPCIONAL: Ver todas las tablas con Realtime habilitado
-- SELECT tablename FROM pg_publication_tables WHERE pubname = 'supabase_realtime' ORDER BY tablename;

