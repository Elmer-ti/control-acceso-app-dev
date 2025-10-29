# 🛡️ Configurar Rate Limiting con Upstash

## 📋 Resumen

Esta guía te ayudará a configurar rate limiting (límite de peticiones) para proteger tu aplicación contra:
- ✅ Ataques de fuerza bruta (login)
- ✅ Abuso de APIs
- ✅ Scraping no autorizado
- ✅ DDoS básicos

**Tiempo estimado:** 10 minutos  
**Costo:** GRATIS (plan free de Upstash)

---

## 🚀 PASO 1: Crear Cuenta en Upstash (3 minutos)

### 1.1 Ir a Upstash

```
🌐 URL: https://console.upstash.com/
```

### 1.2 Crear Cuenta

1. Click en **"Sign Up"**
2. Opciones:
   - Email y contraseña
   - O GitHub
   - O Google

3. Confirmar email (si usas email/contraseña)

✅ **Ya tienes cuenta en Upstash**

---

## 🔧 PASO 2: Crear Base de Datos Redis (2 minutos)

### 2.1 Crear Database

1. En el dashboard de Upstash
2. Click en **"Create Database"**

### 2.2 Configuración

```
📝 Name: controlacceso-ratelimit
🌍 Region: us-east-1 (o la más cercana a ti)
💰 Type: Free (seleccionar plan gratuito)
🔄 Eviction: Select eviction policy (dejar por defecto)
```

### 2.3 Crear

1. Click en **"Create"**
2. ⏱️ Esperar 10-20 segundos
3. ✅ Database creada

---

## 🔑 PASO 3: Obtener Credenciales (1 minuto)

### 3.1 Ir a la Database

1. Click en la database que acabas de crear
2. Ir a la pestaña **"Details"** o **"REST API"**

### 3.2 Copiar Credenciales

Verás algo como:

```
UPSTASH_REDIS_REST_URL: https://xxxx-xxxx.upstash.io
UPSTASH_REDIS_REST_TOKEN: AXxxxxxxxxxxxxxxxxxxxxxx
```

### 3.3 Guardar

- 📋 Copia ambos valores
- 💾 Los usaremos en el siguiente paso

---

## ⚙️ PASO 4: Configurar Variables de Entorno (2 minutos)

### 4.1 Abrir archivo .env.local

```bash
# Si no existe, créalo en la raíz del proyecto
touch .env.local
```

### 4.2 Agregar Variables

```env
# Rate Limiting (Upstash Redis)
UPSTASH_REDIS_REST_URL=https://tu-xxxx.upstash.io
UPSTASH_REDIS_REST_TOKEN=AXxxxxxxxxxxxxxxxxxxxx
RATE_LIMIT_ENABLED=true
```

**Reemplaza con tus valores reales de Upstash**

### 4.3 Verificar

```env
✅ UPSTASH_REDIS_REST_URL debe empezar con https://
✅ UPSTASH_REDIS_REST_TOKEN debe ser una cadena larga
✅ RATE_LIMIT_ENABLED=true (para habilitar)
```

### 4.4 Guardar

- `Ctrl+S` para guardar
- **NO subir este archivo a Git** (debe estar en .gitignore)

---

## 🧪 PASO 5: Probar Rate Limiting (2 minutos)

### 5.1 Reiniciar Servidor

```bash
# Detener el servidor (Ctrl+C)
# Iniciar de nuevo
npm run dev
```

### 5.2 Test 1: Login Normal

1. Abrir tu aplicación
2. Ir a `/login`
3. Hacer login (debería funcionar normal)

✅ **Esperado:** Login exitoso

### 5.3 Test 2: Intentos Múltiples

1. Hacer logout
2. Intentar login con contraseña incorrecta **6 veces seguidas**

✅ **Esperado:** 
- Primeros 5 intentos: "Contraseña incorrecta"
- 6to intento: "Demasiados intentos de login. Intenta de nuevo en X segundos."

### 5.4 Test 3: API Rate Limit

```bash
# En terminal, hacer múltiples requests rápidos
for i in {1..110}; do
  curl http://localhost:3000/api/users \
    -H "Authorization: Bearer TU_TOKEN"
done
```

✅ **Esperado:**
- Primeras 100 requests: 200 OK
- Request 101+: 429 Rate Limit Exceeded

---

## ✅ Verificación Completa

### Checklist

- [ ] Cuenta de Upstash creada
- [ ] Base de datos Redis creada
- [ ] Variables de entorno configuradas
- [ ] Servidor reiniciado
- [ ] Test de login múltiple funciona
- [ ] Test de API rate limit funciona

### ¿Todo OK?

Si todos los tests pasaron: **¡Rate limiting está funcionando!** 🎉

---

## 📊 Configuración de Límites

Los límites actuales son:

| Endpoint | Límite | Ventana |
|----------|--------|---------|
| `/api/auth/login` | 5 requests | 10 segundos |
| `/api/*` (general) | 100 requests | 1 minuto |
| POST requests | 30 requests | 1 minuto |

### ¿Quieres cambiar los límites?

Edita `app/lib/ratelimit.ts`:

```typescript
// Cambiar límite de login
export const loginRateLimiter = redis ? new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(10, "10 s"), // 10 intentos en vez de 5
  analytics: true,
  prefix: "ratelimit:login",
}) : null;
```

---

## 🚨 Troubleshooting

### Problema 1: "Rate limiting deshabilitado"

**Síntoma:** Logs muestran "Rate limiting deshabilitado"

**Solución:**
1. Verificar que las variables estén en `.env.local`
2. Reiniciar servidor
3. Verificar que `RATE_LIMIT_ENABLED=true`

### Problema 2: "Error al conectar con Redis"

**Síntoma:** Errores de conexión

**Solución:**
1. Verificar URL (debe incluir `https://`)
2. Verificar token (debe ser el token completo)
3. Verificar que la database en Upstash esté activa

### Problema 3: Rate limiting no funciona

**Síntoma:** Puedes hacer infinitos requests

**Solución:**
1. Verificar que el servidor se reinició
2. Verificar logs en consola
3. Verificar que las variables existan:
```bash
echo $UPSTASH_REDIS_REST_URL
```

### Problema 4: Plan free se agotó

**Síntoma:** Errores después de muchos requests

**Solución:**
- Plan free de Upstash: 10,000 requests/día
- Si lo superas, considera:
  - Upgrade a plan pago (~$0.20 por 100K requests)
  - O reducir límites
  - O deshabilitar temporalmente: `RATE_LIMIT_ENABLED=false`

---

## 💰 Límites del Plan Free

| Recurso | Límite Free |
|---------|-------------|
| Requests/día | 10,000 |
| Storage | 256 MB |
| Bandwidth | 500 MB |
| Commands/sec | 1,000 |

**Para la mayoría de apps pequeñas/medianas, el plan free es suficiente.**

---

## 🔒 Seguridad

### ⚠️ IMPORTANTE

1. **NUNCA subir .env.local a Git**
   - Agregar a `.gitignore`:
   ```
   .env.local
   .env*.local
   ```

2. **Rotar credenciales periódicamente**
   - En Upstash dashboard → Database → Reset Credentials

3. **Usar diferentes databases para dev/prod**
   - Dev: `controlacceso-dev`
   - Prod: `controlacceso-prod`

---

## 📈 Monitoreo

### Ver métricas en Upstash

1. Ir a tu database en Upstash
2. Click en **"Metrics"**
3. Ver:
   - Requests por hora
   - Latencia
   - Errores

### Ver rate limits en tu app

```typescript
// Agregar endpoint de status
// app/api/rate-limit/status/route.ts
import { getRateLimitStatus } from '@/app/lib/ratelimit';

export async function GET() {
  return Response.json(getRateLimitStatus());
}
```

Luego visita: `http://localhost:3000/api/rate-limit/status`

---

## 🎯 Próximos Pasos

Después de configurar rate limiting:

1. ✅ **Verificar en producción** (deploy a Vercel)
2. ✅ **Configurar variables en Vercel**:
   - Vercel Dashboard → Settings → Environment Variables
   - Agregar las mismas variables de `.env.local`

3. ✅ **Monitorear uso** (primeros días)
   - Ver métricas en Upstash
   - Ajustar límites si es necesario

4. ✅ **Siguiente mejora:** Logging mejorado
   - Reemplazar `console.log` con logger profesional
   - Ver: `CHECKLIST-MEJORAS-CRITICAS.md` Fase 1.5

---

## 🆘 Necesitas Ayuda?

### Recursos

- 📖 **Docs de Upstash:** https://docs.upstash.com/redis
- 📖 **Docs de @upstash/ratelimit:** https://github.com/upstash/ratelimit
- 💬 **Discord de Upstash:** https://discord.gg/upstash

### Alternativas a Upstash

Si Upstash no funciona para ti:

1. **Vercel KV** (si usas Vercel)
   - Más integrado con Vercel
   - Configuración similar

2. **Redis local** (solo desarrollo)
   ```bash
   docker run -d -p 6379:6379 redis
   ```

3. **Redis Cloud** (alternativa)
   - https://redis.com/try-free/

---

**¡Rate limiting configurado!** 🎉

Tu aplicación ahora está protegida contra ataques de fuerza bruta y abuso de APIs.

---

**Última actualización:** 29 de Octubre, 2025  
**Versión:** 1.0  
**Tiempo total:** ~10 minutos

