## Tabla: auditoria

### InformaciÃ³n General
- Nombre: `auditoria`
- PropÃ³sito: Registro de auditorÃ­a generado por triggers para INSERT/UPDATE/DELETE.
- Volumen estimado: Medio/alto
- Frecuencia de uso: Escritura automÃ¡tica por triggers; lectura para administraciÃ³n

### Columnas
- **id**: SERIAL, NOT NULL, PK
- **usuario_id**: INTEGER, NULL, FK `usuarios(id)` ON DELETE SET NULL
- **accion**: VARCHAR(100), NOT NULL ('INSERT'|'UPDATE'|'DELETE')
- **tabla_afectada**: VARCHAR(100), NULL
- **registro_id**: INTEGER, NULL
- **datos_anteriores**: JSONB, NULL
- **datos_nuevos**: JSONB, NULL
- **ip_address**: INET, NULL
- **user_agent**: TEXT, NULL
- **timestamp**: TIMESTAMP, NOT NULL, DEFAULT CURRENT_TIMESTAMP

### Relaciones
- `usuario_id` â†’ `usuarios(id)` (N:1, opcional)

### Ãndices
- `idx_auditoria_usuario_id (usuario_id)`
- `idx_auditoria_timestamp (timestamp)`
- `idx_auditoria_accion (accion)`

### Triggers asociados
- `audit_trigger_function()` aplicada a:
  - `usuarios` (AFTER INSERT/UPDATE/DELETE)
  - `permisos_acceso` (AFTER INSERT/UPDATE/DELETE)
  - `logs_acceso` (AFTER INSERT/UPDATE/DELETE)

### Queries comunes
```sql
-- Ãšltimos eventos de auditorÃ­a
SELECT *
FROM auditoria
ORDER BY timestamp DESC
LIMIT 200;
```
