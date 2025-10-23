# Servicio de Sincronización Automática

## Descripción

El servicio de sincronización automática se encarga de sincronizar los registros de la tabla `entradasalida` con la tabla `visitas` de forma automática y periódica.

## Características

- **Sincronización automática**: Se ejecuta cada 30 segundos por defecto
- **Intervalo adaptativo**: Reduce la frecuencia cuando no hay cambios
- **Estadísticas en tiempo real**: Monitorea el rendimiento del servicio
- **Manejo de errores**: Registra y maneja errores de forma robusta

## Configuración

### Variables de Entorno

```env
NODE_ENV=production  # Solo se ejecuta en producción
```

### Scripts Disponibles

```bash
# Desarrollo
npm run dev

# Build
npm run build

# Producción (sin sincronización)
npm start

# Producción (con sincronización)
npm run start:prod
```

## API Endpoints

### GET /api/sync-automatico

Obtiene las estadísticas del servicio de sincronización.

**Respuesta:**
```json
{
  "success": true,
  "data": {
    "stats": {
      "totalSyncs": 150,
      "visitasCreadas": 45,
      "visitasActualizadas": 12,
      "errores": 2,
      "isRunning": true,
      "lastSync": "2024-01-15T10:30:00.000Z"
    },
    "message": "Estadísticas del servicio de sincronización"
  }
}
```

### POST /api/sync-automatico

Controla el servicio de sincronización.

**Acciones disponibles:**

1. **Iniciar servicio:**
```json
{
  "action": "start"
}
```

2. **Detener servicio:**
```json
{
  "action": "stop"
}
```

3. **Forzar sincronización:**
```json
{
  "action": "sync"
}
```

## Optimizaciones Implementadas

### 1. Intervalo Adaptativo

- **Frecuencia normal**: 30 segundos (cuando hay actividad)
- **Frecuencia reducida**: 1 minuto (después de 3 sincronizaciones vacías)
- **Frecuencia mínima**: 2 minutos (después de 5 sincronizaciones vacías)

### 2. Límite de Registros

- Procesa máximo 50 registros por sincronización
- Filtra registros de las últimas 6 horas
- Evita sobrecarga del sistema

### 3. Verificación de Duplicados

- Utiliza Set para verificación eficiente de IDs sincronizados
- Evita procesar registros ya sincronizados
- Mejora el rendimiento significativamente

## Monitoreo

### Logs del Servicio

```
🚀 Inicializando servicio de sincronización automática...
🚀 Iniciando servicio de sincronización automática...
🔄 [10:30:00] Ejecutando sincronización automática...
📊 Registros de entradasalida encontrados: 5
📊 IDs ya sincronizados: [1, 2, 3, 4, 5]
📊 Registros pendientes de sincronización: 0
✅ Todos los registros ya están sincronizados
```

### Estadísticas Periódicas

Cada 5 minutos se muestran estadísticas detalladas:

```
📊 [SYNC] Estadísticas del sincronizador:
   🔄 Sincronizaciones totales: 150
   ✅ Visitas creadas: 45
   ✅ Visitas actualizadas: 12
   ❌ Errores: 2
   🕐 Última sincronización: 15/01/2024 10:30:00
```

## Solución de Problemas

### El servicio no se inicia

1. Verificar que `NODE_ENV=production`
2. Verificar conexión a Supabase
3. Revisar logs de error

### Sincronización lenta

1. Verificar el número de registros pendientes
2. Revisar la conexión a la base de datos
3. Considerar ajustar el intervalo de sincronización

### Errores de duplicados

1. Verificar la lógica de detección de duplicados
2. Revisar los IDs en las observaciones de las visitas
3. Ejecutar limpieza de duplicados si es necesario

## Arquitectura

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   entradasalida │───▶│  Sync Service    │───▶│     visitas     │
│   (fuente)      │    │  (procesador)    │    │  (destino)      │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                              │
                              ▼
                       ┌──────────────────┐
                       │   Estadísticas   │
                       │   y Monitoreo    │
                       └──────────────────┘
```

## Consideraciones de Rendimiento

- El servicio está optimizado para manejar hasta 50 registros por sincronización
- Utiliza índices de base de datos para consultas eficientes
- Implementa caché de IDs sincronizados para evitar consultas repetitivas
- Maneja errores de forma asíncrona para no bloquear el proceso principal
