## Tabla: sesiones

### InformaciÃ³n General
- Nombre: `sesiones`
- PropÃ³sito: GestiÃ³n de sesiones (token, refresh, expiraciÃ³n, actividad).
- Volumen estimado: Medio
- Frecuencia de uso: Escritura alta en login/refresh; lectura frecuente en validaciÃ³n

### Columnas
- **id**: SERIAL, NOT NULL, PK
- **usuario_id**: INTEGER, NOT NULL, FK `usuarios(id)` ON DELETE CASCADE
  - Ãndice: `idx_sesiones_usuario_id`
- **token**: VARCHAR(500), NOT NULL, UNIQUE
  - Ãndice: `idx_sesiones_token`
- **refresh_token**: VARCHAR(500), NULL
- **ip_address**: INET, NULL
- **user_agent**: TEXT, NULL
- **expires_at**: TIMESTAMP, NOT NULL
  - Ãndice: `idx_sesiones_expires_at`
- **is_active**: BOOLEAN, NOT NULL, DEFAULT true
- **created_at**: TIMESTAMP, NOT NULL, DEFAULT CURRENT_TIMESTAMP
- **last_activity**: TIMESTAMP, NOT NULL, DEFAULT CURRENT_TIMESTAMP

### Relaciones
- `usuario_id` â†’ `usuarios(id)` (N:1)

### Ãndices
- `idx_sesiones_usuario_id (usuario_id)`
- `idx_sesiones_token (token)`
- `idx_sesiones_expires_at (expires_at)`

### Queries comunes
```sql
-- Sesiones activas de un usuario
SELECT *
FROM sesiones
WHERE usuario_id = $1 AND is_active = true AND expires_at > NOW();
```
