-- Actualizar contraseña del usuario admin
UPDATE usuarios 
SET password_hash = '$2a$10$dKcvMkL4nY76CamYBzHll.uhmT/GdVfYDAOTGs1iMlaRWgMScxKF2' 
WHERE username = 'admin';


