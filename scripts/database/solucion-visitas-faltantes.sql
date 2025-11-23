-- =====================================================
-- SOLUCIÓN DEFINITIVA: Ver todos los registros de visitas
-- Sistema de Control de Acceso V2
-- =====================================================

-- =====================================================
-- OPCIÓN 1: VERIFICAR Y CORREGIR RLS (Row Level Security)
-- =====================================================

-- 1.1 Verificar si RLS está habilitado
SELECT 
    tablename,
    rowsecurity as rls_habilitado
FROM pg_tables 
WHERE schemaname = 'public' AND tablename = 'visitas';

-- 1.2 Ver todas las políticas RLS
SELECT 
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE schemaname = 'public' AND tablename = 'visitas';

-- 1.3 Si RLS está bloqueando, crear política permisiva para admin
-- (Ajusta el rol según tu configuración)
CREATE POLICY "admin_puede_ver_todas_las_visitas" 
ON visitas
FOR SELECT
TO postgres, service_role, authenticated
USING (true);

-- 1.4 O deshabilitar RLS temporalmente (SOLO PARA DIAGNÓSTICO)
-- ALTER TABLE visitas DISABLE ROW LEVEL SECURITY;

-- =====================================================
-- OPCIÓN 2: VERIFICAR Y CORREGIR SECUENCIA
-- =====================================================

-- 2.1 Ver estado de la secuencia (método correcto)
SELECT 
    last_value as ultimo_valor_secuencia,
    (SELECT MAX(id) FROM visitas) as max_id_tabla,
    (SELECT MAX(id) FROM visitas) - last_value as diferencia
FROM pg_sequences
WHERE sequencename = 'visitas_id_seq';

-- 2.2 Corregir secuencia si está desincronizada
SELECT setval('visitas_id_seq', 
    COALESCE((SELECT MAX(id) FROM visitas), 1), 
    true);

-- =====================================================
-- OPCIÓN 3: VER TODOS LOS REGISTROS CON PAGINACIÓN
-- =====================================================

-- Ver registros en lotes de 1000
-- Lote 1: IDs 1-1000
SELECT * FROM visitas 
WHERE id BETWEEN 1 AND 1000
ORDER BY id;

-- Lote 2: IDs 1001-2000
SELECT * FROM visitas 
WHERE id BETWEEN 1001 AND 2000
ORDER BY id;

-- Lote 3: IDs 2001-3000
SELECT * FROM visitas 
WHERE id BETWEEN 2001 AND 3000
ORDER BY id;

-- Continuar según sea necesario...

-- =====================================================
-- OPCIÓN 4: EXPORTAR TODOS LOS REGISTROS
-- =====================================================

-- Crear una vista temporal con todos los registros
CREATE OR REPLACE VIEW vista_todas_las_visitas AS
SELECT * FROM visitas
ORDER BY id;

-- Luego consultar la vista
SELECT * FROM vista_todas_las_visitas;

-- =====================================================
-- OPCIÓN 5: VERIFICAR CON ROL ADMINISTRADOR
-- =====================================================

-- Cambiar a rol postgres (superusuario)
SET ROLE postgres;

-- Ver todos los registros
SELECT COUNT(*) as total FROM visitas;
SELECT * FROM visitas ORDER BY id DESC LIMIT 100;

-- =====================================================
-- OPCIÓN 6: VERIFICAR FILTROS EN TABLE EDITOR
-- =====================================================

-- En Supabase Table Editor:
-- 1. Haz clic en "Filter" y asegúrate de que NO haya filtros aplicados
-- 2. Haz clic en "Sort" y ordena por "id" DESC
-- 3. Verifica que no haya límite de filas configurado
-- 4. Haz clic en "Refresh" para recargar

-- =====================================================
-- OPCIÓN 7: CONSULTA DIRECTA SIN RESTRICCIONES
-- =====================================================

-- Esta consulta debería mostrar TODOS los registros
-- (Puede tardar si hay muchos)
SELECT 
    id,
    residente_id,
    nombre_visitante,
    documento_visitante,
    fecha_visita,
    estado,
    created_at,
    updated_at
FROM visitas
ORDER BY id;

-- Contar total sin restricciones
SELECT COUNT(*) as total_registros FROM visitas;

