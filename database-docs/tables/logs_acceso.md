## Tabla: logs_acceso

### InformaciÃ³n General
- Nombre: `logs_acceso`
- PropÃ³sito: BitÃ¡cora de accesos (entradas, salidas, denegados, errores) por usuario/Ã¡rea/dispositivo.
- Volumen estimado: Alto (crecimiento continuo)
- Frecuencia de uso: Escritura alta; lectura para reportes y auditorÃ­a

### Columnas
- **id**: SERIAL, NOT NULL, PK
- **usuario_id**: INTEGER, NOT NULL, FK `usuarios(id)` ON DELETE CASCADE
  - Ãndice: `idx_logs_acceso_usuario_id`
- **area_id**: INTEGER, NOT NULL, FK `areas(id)` ON DELETE CASCADE
  - Ãndice: `idx_logs_acceso_area_id`
- **dispositivo_id**: INTEGER, NULL, FK `dispositivos(id)` ON DELETE SET NULL
- **tipo_acceso**: VARCHAR(20), NOT NULL, CHECK IN ('entrada','salida','denegado','error')
  - Ãndice: `idx_logs_acceso_tipo_acceso`
- **timestamp**: TIMESTAMP, NOT NULL, DEFAULT CURRENT_TIMESTAMP
  - Ãndice: `idx_logs_acceso_timestamp`
- **ip_address**: INET, NULL
- **user_agent**: TEXT, NULL
- **resultado**: VARCHAR(20), NOT NULL, DEFAULT 'exitoso', CHECK IN ('exitoso','denegado','error')
- **motivo_denegacion**: TEXT, NULL
- **metadata**: JSONB, NULL

### Relaciones
- `usuario_id` â†’ `usuarios(id)` (N:1)
- `area_id` â†’ `areas(id)` (N:1)
- `dispositivo_id` â†’ `dispositivos(id)` (N:1, opcional)

### Ãndices
- `idx_logs_acceso_usuario_id (usuario_id)`
- `idx_logs_acceso_area_id (area_id)`
- `idx_logs_acceso_timestamp (timestamp)`
- `idx_logs_acceso_tipo_acceso (tipo_acceso)`

### Queries comunes
```sql
-- Ãšltimos accesos con detalle
SELECT la.*, u.nombre, u.apellido, a.nombre AS area_nombre, d.nombre AS dispositivo
FROM logs_acceso la
JOIN usuarios u ON la.usuario_id = u.id
JOIN areas a ON la.area_id = a.id
LEFT JOIN dispositivos d ON la.dispositivo_id = d.id
ORDER BY la.timestamp DESC
LIMIT 100;
```
