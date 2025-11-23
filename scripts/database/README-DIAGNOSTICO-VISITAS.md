# 🔍 Diagnóstico y Simplificación de Estructura de Visitas

## Problema Identificado

Se detectó confusión en la estructura de la base de datos relacionada con visitas:
- Existen múltiples vistas que pueden causar confusión
- **IMPORTANTE**: Las vistas son SOLO para lectura, NUNCA para inserción
- Todas las inserciones deben ir **SOLO** a la tabla `visitas`

## Estructura Correcta

### ✅ Tablas (Se puede insertar)
- **`visitas`**: ÚNICA fuente de verdad para todas las visitas
- **`entradasalida`**: Fuente de datos de entrada/salida (sincronizada por triggers)

### 👁️ Vistas (SOLO lectura, NO insertar)
- `vista_origen_visitas`: Vista de diagnóstico que clasifica el origen de cada visita
- `vista_dashboard_visitas`: Vista de estadísticas (debe eliminarse)
- `vista_visitas_sin_hora_entrada`: Vista de diagnóstico (debe eliminarse)

## Scripts Disponibles

### 1. Diagnóstico Completo (Node.js)
**Archivo**: `diagnostico-completo-tablas-visitas.js`

**Uso**:
```bash
cd scripts/database
node diagnostico-completo-tablas-visitas.js
```

**Qué hace**:
- Lista todas las tablas y vistas relacionadas con visitas
- Verifica la estructura de la tabla `visitas`
- Revisa triggers y funciones de sincronización
- Cuenta registros en cada tabla/vista
- Muestra registros recientes
- Proporciona recomendaciones

### 2. Simplificar Estructura (SQL)
**Archivo**: `simplificar-estructura-visitas.sql`

**Uso**:
1. Abrir Supabase SQL Editor
2. Copiar y pegar el contenido del script
3. Ejecutar

**Qué hace**:
- Elimina vistas innecesarias
- Verifica que solo exista la tabla `visitas` como fuente de verdad
- Verifica triggers de sincronización
- Muestra reglas de inserción
- Proporciona resumen final

### 3. Eliminar Vistas Innecesarias (SQL)
**Archivo**: `eliminar-vistas-visitas-innecesarias.sql`

**Uso**: Ejecutar en Supabase SQL Editor

**Qué hace**:
- Elimina `vista_dashboard_visitas`
- Elimina `vista_visitas_sin_hora_entrada`
- Proporciona consultas alternativas sin vistas

## Reglas de Inserción

### ✅ CORRECTO
```typescript
// Insertar en la tabla visitas
await supabase
  .from('visitas')
  .insert({ ... });
```

```sql
-- Insertar en la tabla visitas
INSERT INTO visitas (...) VALUES (...);
```

### ❌ INCORRECTO
```typescript
// NUNCA insertar en vistas
await supabase
  .from('vista_origen_visitas')  // ❌ ERROR
  .insert({ ... });
```

```sql
-- NUNCA insertar en vistas
INSERT INTO vista_origen_visitas (...) VALUES (...);  -- ❌ ERROR
```

## Flujo de Datos Correcto

```
┌─────────────────┐
│ entradasalida   │  (Tabla de entrada/salida)
└────────┬────────┘
         │
         │ Triggers automáticos
         ▼
┌─────────────────┐
│    visitas      │  ← ÚNICA fuente de verdad
└────────┬────────┘
         │
         │ Consulta (SELECT)
         ▼
┌─────────────────┐
│  Vistas (READ)  │  ← Solo para lectura/diagnóstico
└─────────────────┘
```

## Pasos para Resolver el Problema

### Paso 1: Ejecutar Diagnóstico
```bash
node scripts/database/diagnostico-completo-tablas-visitas.js
```

### Paso 2: Revisar Resultados
- Verificar qué tablas y vistas existen
- Identificar vistas innecesarias
- Verificar que los triggers estén habilitados

### Paso 3: Simplificar Estructura
Ejecutar en Supabase SQL Editor:
```sql
-- Ejecutar simplificar-estructura-visitas.sql
```

### Paso 4: Verificar Código
Buscar en el código cualquier intento de insertar en vistas:
```bash
# Buscar intentos de inserción en vistas
grep -r "\.from(['\"]vista_" app/
grep -r "INSERT.*vista_" scripts/
```

### Paso 5: Validar
- Verificar que solo la tabla `visitas` recibe inserciones
- Confirmar que las vistas solo se usan para SELECT
- Asegurar que los triggers funcionan correctamente

## Verificación Post-Simplificación

### Verificar Estructura
```sql
-- Ver tablas y vistas relacionadas
SELECT 
    table_name,
    table_type
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name LIKE '%visita%'
ORDER BY table_type, table_name;
```

### Verificar Triggers
```sql
-- Ver triggers en entradasalida
SELECT 
    t.tgname,
    CASE WHEN t.tgenabled = 'O' THEN 'HABILITADO' ELSE 'DESHABILITADO' END as estado
FROM pg_trigger t
JOIN pg_class c ON t.tgrelid = c.oid
WHERE c.relname = 'entradasalida'
  AND t.tgname NOT LIKE 'RI_%';
```

### Verificar Inserciones
```sql
-- Ver últimas inserciones en visitas
SELECT 
    id,
    documento_visitante,
    fecha_visita,
    estado,
    observaciones,
    created_at
FROM visitas
ORDER BY created_at DESC
LIMIT 10;
```

## Troubleshooting

### Error: "relation vista_origen_visitas does not exist"
- **Causa**: La vista fue eliminada
- **Solución**: Usar directamente la tabla `visitas` o recrear la vista si es necesaria para diagnóstico

### Error: "cannot insert into a view"
- **Causa**: Intento de insertar en una vista
- **Solución**: Cambiar el código para insertar en la tabla `visitas`

### Triggers no funcionan
- **Causa**: Triggers deshabilitados
- **Solución**: 
  ```sql
  ALTER TABLE entradasalida ENABLE TRIGGER ALL;
  ```

## Mantenimiento

### Revisión Periódica
Ejecutar el diagnóstico cada mes para:
- Verificar que la estructura se mantiene limpia
- Identificar nuevas vistas innecesarias
- Confirmar que los triggers funcionan

### Documentación
- Documentar cualquier vista que se mantenga
- Explicar por qué se mantiene
- Actualizar este README si hay cambios

## Contacto y Soporte

Si encuentras problemas o tienes preguntas:
1. Revisar los logs de la aplicación
2. Ejecutar el script de diagnóstico
3. Verificar la estructura en Supabase SQL Editor
4. Consultar la documentación de triggers y funciones




