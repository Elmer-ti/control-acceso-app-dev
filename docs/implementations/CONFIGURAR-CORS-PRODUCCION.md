# 🔒 Configurar CORS para Producción

## ✅ CORS Ya Configurado

El código ya está configurado con CORS restrictivo. Solo necesitas actualizar la URL cuando tengas tu dominio de producción.

---

## 📋 Configuración Actual

### vercel.json (CORS de APIs)

```json
"Access-Control-Allow-Origin": "https://controlacceso-v2.vercel.app"
```

**Estado:** 
- ✅ Restringido (solo tu dominio)
- 🔄 Actualizar cuando tengas dominio personalizado

### next.config.ts (Imágenes)

```typescript
hostname: 'dokosvvtuzfggidilycs.supabase.co'
```

**Estado:**
- ✅ Restringido (solo Supabase Storage)
- ✅ Listo para producción

---

## 🔄 Cuando Tengas Dominio Personalizado

### PASO 1: Actualizar vercel.json

Si tu dominio es `https://miapp.com`, cambia:

```json
{
  "source": "/api/(.*)",
  "headers": [
    {
      "key": "Access-Control-Allow-Origin",
      "value": "https://miapp.com"  // ← Tu dominio aquí
    }
  ]
}
```

### PASO 2: Múltiples Dominios (Opcional)

Si necesitas permitir múltiples dominios (dev + prod):

```typescript
// app/middleware.ts
const allowedOrigins = [
  'https://miapp.com',
  'https://www.miapp.com',
  'https://staging.miapp.com',
  process.env.NODE_ENV === 'development' ? 'http://localhost:3000' : null,
].filter(Boolean);

// En el middleware, verificar origen dinámicamente
const origin = request.headers.get('origin');
if (allowedOrigins.includes(origin)) {
  response.headers.set('Access-Control-Allow-Origin', origin);
}
```

### PASO 3: Redeploy

```bash
git add .
git commit -m "Update CORS for production domain"
git push
```

---

## 🧪 Cómo Probar CORS

### Test 1: Desde tu dominio (debe funcionar)

```javascript
// En tu app
fetch('https://tu-api.vercel.app/api/users', {
  headers: { 'Authorization': 'Bearer token' }
})
.then(res => res.json())
.then(data => console.log('✅ Funciona:', data));
```

### Test 2: Desde otro dominio (debe fallar)

```javascript
// En consola de otro sitio web
fetch('https://tu-api.vercel.app/api/users')
.then(res => res.json())
.catch(err => console.log('❌ Bloqueado por CORS:', err));
```

**Resultado esperado:**
```
Access to fetch has been blocked by CORS policy: 
The 'Access-Control-Allow-Origin' header has a value 
'https://tu-dominio.com' that is not equal to the supplied origin.
```

---

## 🎯 Configuración Recomendada por Ambiente

### Desarrollo (localhost)

```typescript
// En middleware o API routes
const isDevelopment = process.env.NODE_ENV === 'development';
const allowedOrigin = isDevelopment 
  ? '*' 
  : 'https://tu-dominio-produccion.com';
```

### Staging

```json
// vercel.json para staging
"value": "https://staging.tu-dominio.com"
```

### Producción

```json
// vercel.json para producción
"value": "https://tu-dominio.com"
```

---

## 📊 Tabla de Configuración

| Ambiente | CORS Origin | Imagen Hostname |
|----------|-------------|-----------------|
| **Desarrollo** | `*` (todos) | `**` (todos) |
| **Staging** | `https://staging.miapp.com` | `dokosvvtuzfggidilycs.supabase.co` |
| **Producción** | `https://miapp.com` | `dokosvvtuzfggidilycs.supabase.co` |

---

## ⚠️ Errores Comunes

### Error 1: CORS bloqueando tu propia app

**Causa:** URL en vercel.json no coincide con tu dominio actual

**Solución:**
1. Verificar dominio exacto en navegador
2. Actualizar vercel.json con dominio correcto
3. Redeploy

### Error 2: CORS funciona en dev pero no en prod

**Causa:** middleware.ts tiene CORS = '*' que sobrescribe vercel.json

**Solución:**
Verificar que middleware NO tenga:
```typescript
// ❌ NO hacer esto en producción
response.headers.set('Access-Control-Allow-Origin', '*');
```

### Error 3: Imágenes no cargan

**Causa:** hostname en next.config.ts no coincide con Supabase

**Solución:**
```typescript
// Verificar hostname correcto
hostname: 'dokosvvtuzfggidilycs.supabase.co'
// NO: 'supabase.co' (demasiado genérico)
```

---

## 🔐 Seguridad

### ✅ CORS Restrictivo Previene:

1. **Cross-Site Request Forgery (CSRF)**
   - Otros sitios no pueden hacer requests a tu API

2. **Scraping no autorizado**
   - Bots no pueden acceder desde otros dominios

3. **Robo de datos**
   - Scripts maliciosos no pueden leer respuestas

### ⚠️ CORS NO Previene:

1. **Ataques directos a la API**
   - Usar rate limiting para esto ✅ (ya implementado)

2. **Ataques desde tu propio dominio**
   - Usar autenticación JWT ✅ (ya implementado)

3. **Ataques a nivel de red**
   - Usar HTTPS ✅ (Vercel lo incluye)

---

## 📝 Checklist de Producción

Antes de ir a producción:

- [ ] CORS configurado con dominio específico
- [ ] Imágenes restringidas a Supabase
- [ ] Probado desde el dominio de producción
- [ ] Probado que otros dominios son bloqueados
- [ ] Headers de seguridad configurados (X-Frame-Options, etc.)

---

## 🚀 Estado Actual

### Tu configuración AHORA:

```
✅ CORS: Configurado para Vercel
✅ Imágenes: Restringidas a Supabase
✅ Headers de seguridad: Configurados
✅ Listo para producción

🔄 Acción pendiente:
Cuando tengas dominio personalizado, actualizar la URL en vercel.json
```

---

**Tu aplicación ya tiene CORS restrictivo configurado.** ✅

Cuando tengas tu dominio personalizado, solo actualiza la URL en `vercel.json` y haz redeploy.

---

**Última actualización:** 29 de Octubre, 2025  
**Tiempo de configuración:** ~2 minutos cuando tengas dominio

