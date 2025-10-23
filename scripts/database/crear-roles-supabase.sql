-- =====================================================
-- CREAR ROLES Y PERFILES EN SUPABASE
-- Sistema de Control de Acceso V2
-- =====================================================
-- 
-- INSTRUCCIONES:
-- 1. Ir a tu proyecto de Supabase
-- 2. Ir a SQL Editor
-- 3. Copiar y pegar este script completo
-- 4. Ejecutar
-- 5. Verificar que todos los roles se crearon correctamente
-- 
-- =====================================================

-- =====================================================
-- CREAR ROLES
-- =====================================================

-- 1. GUARDIA DE SEGURIDAD
INSERT INTO roles (nombre, descripcion, nivel_acceso, color, icono) VALUES 
('Guardia de Seguridad', 'Control de acceso en puertas y registro de visitas', 6, '#388e3c', 'local_police')
ON CONFLICT (nombre) DO UPDATE SET 
  descripcion = EXCLUDED.descripcion,
  nivel_acceso = EXCLUDED.nivel_acceso,
  color = EXCLUDED.color,
  icono = EXCLUDED.icono;

-- 2. RECEPCIONISTA
INSERT INTO roles (nombre, descripcion, nivel_acceso, color, icono) VALUES 
('Recepcionista', 'Atención al público y registro de visitas', 5, '#7b1fa2', 'person_add')
ON CONFLICT (nombre) DO UPDATE SET 
  descripcion = EXCLUDED.descripcion,
  nivel_acceso = EXCLUDED.nivel_acceso,
  color = EXCLUDED.color,
  icono = EXCLUDED.icono;

-- 3. CONSERJE
INSERT INTO roles (nombre, descripcion, nivel_acceso, color, icono) VALUES 
('Conserje', 'Mantenimiento y limpieza del condominio', 4, '#5d4037', 'cleaning_services')
ON CONFLICT (nombre) DO UPDATE SET 
  descripcion = EXCLUDED.descripcion,
  nivel_acceso = EXCLUDED.nivel_acceso,
  color = EXCLUDED.color,
  icono = EXCLUDED.icono;

-- =====================================================
-- CREAR PERFILES
-- =====================================================

-- 1. GUARDIA DE SEGURIDAD
INSERT INTO perfiles (nombre, descripcion, nivel_seguridad, modulos_acceso, color, icono) VALUES 
('Guardia', 'Perfil para guardias de seguridad', 6, 
 ARRAY['visitas', 'visitas-externas', 'enrolamiento', 'dashboard'], 
 '#388e3c', 'local_police')
ON CONFLICT (nombre) DO UPDATE SET 
  descripcion = EXCLUDED.descripcion,
  nivel_seguridad = EXCLUDED.nivel_seguridad,
  modulos_acceso = EXCLUDED.modulos_acceso,
  color = EXCLUDED.color,
  icono = EXCLUDED.icono;

-- 2. RECEPCIONISTA
INSERT INTO perfiles (nombre, descripcion, nivel_seguridad, modulos_acceso, color, icono) VALUES 
('Recepcionista', 'Perfil para recepcionistas', 5, 
 ARRAY['visitas', 'visitas-externas', 'residentes'], 
 '#7b1fa2', 'person_add')
ON CONFLICT (nombre) DO UPDATE SET 
  descripcion = EXCLUDED.descripcion,
  nivel_seguridad = EXCLUDED.nivel_seguridad,
  modulos_acceso = EXCLUDED.modulos_acceso,
  color = EXCLUDED.color,
  icono = EXCLUDED.icono;

-- 3. CONSERJE
INSERT INTO perfiles (nombre, descripcion, nivel_seguridad, modulos_acceso, color, icono) VALUES 
('Conserje', 'Perfil para conserjes del condominio', 4, 
 ARRAY['dashboard', 'residentes'], 
 '#5d4037', 'cleaning_services')
ON CONFLICT (nombre) DO UPDATE SET 
  descripcion = EXCLUDED.descripcion,
  nivel_seguridad = EXCLUDED.nivel_seguridad,
  modulos_acceso = EXCLUDED.modulos_acceso,
  color = EXCLUDED.color,
  icono = EXCLUDED.icono;

-- =====================================================
-- VERIFICACIÓN
-- =====================================================

-- Mostrar todos los roles creados
SELECT 
    r.id,
    r.nombre,
    r.descripcion,
    r.nivel_acceso,
    r.color,
    r.icono,
    r.is_active,
    r.created_at
FROM roles r
WHERE r.is_active = true
ORDER BY r.nivel_acceso DESC;

-- Mostrar todos los perfiles creados
SELECT 
    p.id,
    p.nombre,
    p.descripcion,
    p.nivel_seguridad,
    p.modulos_acceso,
    p.color,
    p.icono,
    p.is_active,
    p.created_at
FROM perfiles p
WHERE p.is_active = true
ORDER BY p.nivel_seguridad DESC;

-- =====================================================
-- RESUMEN DE ROLES CREADOS
-- =====================================================

-- 1. Administrador (Nivel 8) - Ya existía
-- 2. Guardia de Seguridad (Nivel 6) - Nuevo
-- 3. Recepcionista (Nivel 5) - Nuevo  
-- 4. Conserje (Nivel 4) - Nuevo

-- =====================================================
-- ✅ SCRIPT COMPLETADO
-- =====================================================
-- 
-- Los roles y perfiles han sido creados exitosamente.
-- Ahora puedes asignar estos roles a los usuarios en el sistema.
-- 
-- =====================================================

