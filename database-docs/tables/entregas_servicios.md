## Tabla: entregas_servicios

### InformaciÃ³n General
- Nombre: `entregas_servicios`
- PropÃ³sito: Gestiona entregas y servicios externos (encomiendas/paquetes/servicios).
- Volumen estimado: Medio
- Frecuencia de uso: Lectura alta; escritura media

### Columnas
- **id**: SERIAL, NOT NULL, PK
- **nombre_completo**: VARCHAR(255), NOT NULL
- **documento**: VARCHAR(50), NOT NULL
- **tipo_documento**: VARCHAR(20), NOT NULL, DEFAULT 'CC'
- **telefono**: VARCHAR(20), NULL
- **email**: VARCHAR(255), NULL
- **empresa**: VARCHAR(255), NULL
- **motivo_visita**: TEXT, NULL
- **tipo_visita**: VARCHAR(100), NULL
- **ubicacion_destino**: VARCHAR(255), NULL
- **destino_torre**: VARCHAR(50), NULL
- **destino_apartamento**: VARCHAR(50), NULL
- **fecha_entrada**: DATE, NOT NULL, DEFAULT CURRENT_DATE
- **hora_entrada**: TIME, NULL
- **fecha_salida**: DATE, NULL
- **hora_salida**: TIME, NULL
- **estado**: VARCHAR(20), NOT NULL, DEFAULT 'activa', CHECK IN ('activa','completada')
- **vehiculo_placa**: VARCHAR(20), NULL
- **vehiculo_modelo**: VARCHAR(100), NULL
- **vehiculo_color**: VARCHAR(50), NULL
- **ingreso_vehiculo**: BOOLEAN, NOT NULL, DEFAULT FALSE
- **requiere_autorizacion**: BOOLEAN, NOT NULL, DEFAULT FALSE
- **tipo_autorizacion**: VARCHAR(100), NULL
- **nombre_autoriza**: VARCHAR(255), NULL
- **autorizado_por**: VARCHAR(255), NULL
- **requiere_equipamiento**: BOOLEAN, NOT NULL, DEFAULT FALSE
- **observaciones**: TEXT, NULL
- **foto_visitante**: TEXT, NULL
- **created_at**: TIMESTAMPTZ, NOT NULL, DEFAULT NOW()
- **updated_at**: TIMESTAMPTZ, NOT NULL, DEFAULT NOW()

### Relaciones
- (No FK directas obligatorias; puede agregarse trazabilidad `created_by` si aplica)

### Ãndices
- `idx_entregas_servicios_estado (estado)`
- `idx_entregas_servicios_fecha_entrada (fecha_entrada)`
- `idx_entregas_servicios_documento (documento)`
- `idx_entregas_servicios_empresa (empresa)`
- `idx_entregas_servicios_created_at (created_at)`

### Triggers
- `trigger_update_entregas_servicios_updated_at` (BEFORE UPDATE)

### Queries comunes
```sql
-- Listado paginado por fecha y estado
SELECT *
FROM entregas_servicios
WHERE ($1 = 'todos' OR estado = $1)
  AND fecha_entrada >= $2 AND fecha_entrada < $3
ORDER BY fecha_entrada DESC
LIMIT $4 OFFSET $5;
```
