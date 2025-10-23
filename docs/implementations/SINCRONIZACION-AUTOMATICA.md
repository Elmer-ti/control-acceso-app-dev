# 🔄 Sistema de Sincronización Automática

## 📋 Descripción

El sistema de sincronización automática mantiene actualizada la tabla `visitas` con los registros de `entradasalida` en tiempo real, sin intervención manual.

## 🚀 Características

- **Sincronización automática cada 30 segundos**
- **Detección de registros nuevos y actualizaciones**
- **Manejo de errores robusto**
- **Estadísticas en tiempo real**
- **API de control integrada**

## 🛠️ Componentes

### 1. Servicio Principal
- **Archivo**: `app/services/sync-automatico.service.ts`
- **Función**: Lógica de sincronización automática
- **Frecuencia**: Cada 30 segundos

### 2. API de Control
- **Endpoint**: `/api/sync-automatico`
- **Métodos**: GET (estado), POST (control)
- **Acciones**: start, stop, sync

### 3. Inicializador Automático
- **Archivo**: `app/lib/sync-initializer.ts`
- **Función**: Inicia automáticamente el servicio al arrancar la app

### 4. Script Independiente
- **Archivo**: `sistema-sincronizacion-automatica.js`
- **Función**: Ejecutar como servicio independiente

## 🎯 Uso

### Opción 1: Automático (Recomendado)
El servicio se inicia automáticamente cuando arranca la aplicación Next.js:

```bash
npm run dev
```

### Opción 2: Manual
Iniciar el servicio manualmente:

```bash
# Iniciar servicio
curl -X POST http://localhost:3000/api/sync-automatico \
  -H "Content-Type: application/json" \
  -d '{"action": "start"}'

# Verificar estado
curl http://localhost:3000/api/sync-automatico

# Forzar sincronización
curl -X POST http://localhost:3000/api/sync-automatico \
  -H "Content-Type: application/json" \
  -d '{"action": "sync"}'

# Detener servicio
curl -X POST http://localhost:3000/api/sync-automatico \
  -H "Content-Type: application/json" \
  -d '{"action": "stop"}'
```

### Opción 3: Servicio Independiente
Ejecutar como servicio separado:

```bash
node sistema-sincronizacion-automatica.js
```

## 📊 Monitoreo

### Verificar Estado
```bash
curl http://localhost:3000/api/sync-automatico
```

### Respuesta del API
```json
{
  "success": true,
  "data": {
    "stats": {
      "totalSyncs": 150,
      "visitasCreadas": 25,
      "visitasActualizadas": 8,
      "errores": 0,
      "isRunning": true,
      "lastSync": "2025-10-22T15:30:45.123Z"
    }
  }
}
```

## 🔧 Configuración

### Frecuencia de Sincronización
Modificar en `app/services/sync-automatico.service.ts`:

```typescript
// Cambiar de 30 segundos a otro valor
this.intervalId = setInterval(async () => {
  await this.sincronizar();
}, 60000); // 60 segundos
```

### Período de Búsqueda
Modificar en el método `sincronizar()`:

```typescript
// Cambiar de 24 horas a otro valor
const hace24Horas = new Date();
hace24Horas.setHours(hace24Horas.getHours() - 48); // 48 horas
```

## 🐛 Solución de Problemas

### 1. Servicio No Inicia
```bash
# Verificar logs del servidor
npm run dev

# Verificar estado del API
curl http://localhost:3000/api/sync-automatico
```

### 2. Sincronización No Funciona
```bash
# Forzar sincronización manual
curl -X POST http://localhost:3000/api/sync-automatico \
  -H "Content-Type: application/json" \
  -d '{"action": "sync"}'
```

### 3. Errores de Conexión
- Verificar variables de entorno de Supabase
- Verificar conectividad a la base de datos
- Revisar logs del servidor

## 📈 Estadísticas

El sistema registra:
- **Total de sincronizaciones ejecutadas**
- **Visitas creadas automáticamente**
- **Visitas actualizadas**
- **Errores encontrados**
- **Última sincronización**

## 🔒 Seguridad

- Usa `supabaseAdmin()` para operaciones del servidor
- Manejo seguro de errores
- Validación de datos antes de insertar
- Logs detallados para auditoría

## 🚀 Despliegue

### Producción
1. Asegurar que el servicio se inicie automáticamente
2. Configurar monitoreo de logs
3. Establecer alertas por errores
4. Backup de estadísticas

### Docker
```dockerfile
# Agregar al Dockerfile
COPY sistema-sincronizacion-automatica.js ./
CMD ["node", "sistema-sincronizacion-automatica.js"]
```

## 📝 Logs

El sistema genera logs detallados:
- Inicio/parada del servicio
- Cada sincronización ejecutada
- Registros procesados
- Errores encontrados
- Estadísticas periódicas

## ✅ Verificación

Para verificar que funciona correctamente:

```bash
# 1. Iniciar el servicio
npm run dev

# 2. Crear un registro de prueba en entradasalida
# 3. Esperar 30 segundos
# 4. Verificar que se creó la visita automáticamente
node probar-sincronizacion-automatica.js
```

## 🎯 Resultado Esperado

- ✅ Sincronización automática cada 30 segundos
- ✅ Nuevos registros de entradasalida se convierten en visitas
- ✅ Actualizaciones se reflejan automáticamente
- ✅ Sin intervención manual requerida
- ✅ Monitoreo en tiempo real

