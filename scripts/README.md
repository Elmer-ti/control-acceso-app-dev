# Scripts Organizados

Esta carpeta contiene todos los scripts del proyecto organizados por categorías.

## 📁 Estructura

### `database/`
Scripts SQL para operaciones de base de datos:
- Creación de tablas
- Migraciones
- Actualizaciones de esquema
- Triggers y funciones

### `sync/`
Scripts de sincronización automática:
- Sincronización entre tablas
- Servicios automáticos
- Scripts de inicialización

### `test/`
Scripts de prueba y testing:
- Tests de API
- Tests de frontend
- Scripts de verificación
- Archivos HTML de prueba

### `debug/`
Scripts de debugging y diagnóstico:
- Análisis de datos
- Verificación de conexiones
- Diagnósticos de problemas
- Investigación de errores

### `migration/`
Scripts de migración y actualización:
- Migraciones de datos
- Actualizaciones de campos
- Scripts de configuración
- Generación de datos de prueba

## 🚀 Uso

Cada script está documentado en su propio archivo. Para ejecutar un script:

```bash
node scripts/[categoria]/[nombre-del-script].js
```

## 📝 Notas

- Los scripts están organizados por funcionalidad
- Cada script tiene comentarios explicando su propósito
- Los scripts de base de datos requieren conexión a Supabase
- Los scripts de test pueden ejecutarse independientemente