## Tabla: configuracion_sistema

### InformaciÃ³n General
- Nombre: `configuracion_sistema`
- PropÃ³sito: Clave-valor de configuraciÃ³n tipada con estado.
- Volumen estimado: Bajo (decenas)
- Frecuencia de uso: Lectura media; escritura baja

### Columnas
- **id**: SERIAL, NOT NULL, PK
- **clave**: VARCHAR(100), NOT NULL, UNIQUE
- **valor**: TEXT, NULL
- **descripcion**: TEXT, NULL
- **tipo**: VARCHAR(50), NOT NULL, DEFAULT 'string'
- **is_active**: BOOLEAN, NOT NULL, DEFAULT true
- **created_at**: TIMESTAMP, NOT NULL, DEFAULT CURRENT_TIMESTAMP
- **updated_at**: TIMESTAMP, NOT NULL, DEFAULT CURRENT_TIMESTAMP

### Ãndices
- UNIQUE(`clave`): evita duplicados de configuraciÃ³n

### Queries comunes
```sql
-- Obtener valor por clave
SELECT valor, tipo
FROM configuracion_sistema
WHERE clave = $1 AND is_active = true;
```
