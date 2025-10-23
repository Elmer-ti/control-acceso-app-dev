-- =====================================================
-- ROLES ESENCIALES PARA SISTEMA DE CONTROL DE ACCESO
-- =====================================================

-- 1. ADMINISTRADOR (Ya existe - mantener como Super Admin)
-- Tu rol actual ya tiene nivel 8, que es perfecto para Super Admin

-- 2. GUARDIA DE SEGURIDAD
INSERT INTO roles (nombre, descripcion, nivel_acceso, color, icono) VALUES 
('Guardia de Seguridad', 'Control de acceso en puertas y registro de visitas', 6, '#388e3c', 'local_police')
ON CONFLICT (nombre) DO UPDATE SET 
  descripcion = EXCLUDED.descripcion,
  nivel_acceso = EXCLUDED.nivel_acceso,
  color = EXCLUDED.color,
  icono = EXCLUDED.icono;

-- 3. RECEPCIONISTA
INSERT INTO roles (nombre, descripcion, nivel_acceso, color, icono) VALUES 
('Recepcionista', 'Atención al público y registro de visitas', 5, '#7b1fa2', 'person_add')
ON CONFLICT (nombre) DO UPDATE SET 
  descripcion = EXCLUDED.descripcion,
  nivel_acceso = EXCLUDED.nivel_acceso,
  color = EXCLUDED.color,
  icono = EXCLUDED.icono;

-- 4. CONSERJE
INSERT INTO roles (nombre, descripcion, nivel_acceso, color, icono) VALUES 
('Conserje', 'Mantenimiento y limpieza del condominio', 4, '#5d4037', 'cleaning_services')
ON CONFLICT (nombre) DO UPDATE SET 
  descripcion = EXCLUDED.descripcion,
  nivel_acceso = EXCLUDED.nivel_acceso,
  color = EXCLUDED.color,
  icono = EXCLUDED.icono;

-- =====================================================
-- PERFILES ESENCIALES
-- =====================================================

-- Guardia de Seguridad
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

-- Recepcionista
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

-- Conserje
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

-- Mostrar todos los roles
SELECT 
    r.id,
    r.nombre,
    r.descripcion,
    r.nivel_acceso,
    r.color,
    r.icono
FROM roles r
WHERE r.is_active = true
ORDER BY r.nivel_acceso DESC;

-- Mostrar todos los perfiles
SELECT 
    p.id,
    p.nombre,
    p.descripcion,
    p.nivel_seguridad,
    p.modulos_acceso,
    p.color,
    p.icono
FROM perfiles p
WHERE p.is_active = true
ORDER BY p.nivel_seguridad DESC;
