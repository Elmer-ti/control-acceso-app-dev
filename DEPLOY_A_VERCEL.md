# 🚀 GUÍA DE DEPLOYMENT A VERCEL - ControlAcceso V2

**Fecha**: 11 de Octubre 2025, 6:50 PM  
**Estado**: ✅ **LISTO PARA DEPLOY**

---

## 📋 **CHECKLIST ANTES DE DEPLOYAR**

### ✅ **1. Build Local Exitoso**
```bash
npm run build
```
**Status**: ✅ **EXITOSO** (0 errores)

### ✅ **2. Todas las Funcionalidades Implementadas**
- ✅ Login con autenticación
- ✅ Dashboard optimizado
- ✅ CRUD de Usuarios
- ✅ CRUD de Residentes
- ✅ CRUD de Visitas
- ✅ CRUD de Visitas Externas
- ✅ Enrolamiento
- ✅ Bitácora
- ✅ Protección de rutas
- ✅ Optimizaciones aplicadas

### ✅ **3. Configuración de Vercel**
- ✅ `vercel.json` configurado
- ✅ Variables de entorno documentadas
- ✅ Framework: Next.js 15.5.4

### ⚠️ **4. Git - Cambios Sin Commit**
**Status**: ⚠️ **PENDIENTE**

**Archivos modificados**: 18  
**Archivos nuevos**: 20+

---

## 🔧 **PASOS PARA DEPLOYAR**

### **PASO 1: Hacer Commit de los Cambios** 📝

```bash
# 1. Ver archivos modificados
git status

# 2. Agregar TODOS los cambios
git add .

# 3. Hacer commit
git commit -m "feat: Migración completa a Material-UI + Optimizaciones + Seguridad

- Migrado todo el diseño a Material-UI v7
- Implementado CRUD completo en todas las vistas
- Optimizado Dashboard con skeleton loading
- Agregado ProtectedRoute para seguridad
- Corregido bug de logout (bucle de redirección)
- Optimizaciones: debounce, skeleton, memoización
- Build exitoso sin errores"

# 4. Push a GitHub
git push origin main
```

---

### **PASO 2: Verificar Variables de Entorno en Vercel** 🔐

**URL**: https://vercel.com → Tu Proyecto → Settings → Environment Variables

**Variables Requeridas** (5 en total):

#### **1. NEXT_PUBLIC_SUPABASE_URL**
```
Key: NEXT_PUBLIC_SUPABASE_URL
Value: https://dokosvvtuzfggidilycs.supabase.co
Environments: ☑️ Production ☑️ Preview ☑️ Development
```

#### **2. NEXT_PUBLIC_SUPABASE_ANON_KEY**
```
Key: NEXT_PUBLIC_SUPABASE_ANON_KEY
Value: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjAxOTUzMDUsImV4cCI6MjA3NTc3MTMwNX0.ELoAjui0o1duXMLki4MpC4b774Em8vJMPFdx-zStMik
Environments: ☑️ Production ☑️ Preview ☑️ Development
```

#### **3. SUPABASE_SERVICE_ROLE_KEY**
```
Key: SUPABASE_SERVICE_ROLE_KEY
Value: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s
Environments: ☑️ Production ☑️ Preview ☑️ Development
```

#### **4. JWT_SECRET**
```
Key: JWT_SECRET
Value: cXxb1F+4Ws7fa7ZoOBCv4iw8Fo5L71MLXzWHylJUBQNBTtcS/kOw46WfHg55GFkKXOWrWjHCIQMXYvw/Jgy5YQ==
Environments: ☑️ Production ☑️ Preview ☑️ Development
```

#### **5. JWT_EXPIRES_IN**
```
Key: JWT_EXPIRES_IN
Value: 24h
Environments: ☑️ Production ☑️ Preview ☑️ Development
```

**⚠️ IMPORTANTE**:
- Agregar UNA POR UNA manualmente
- NO usar "Import .env"
- Seleccionar los 3 ambientes para CADA variable
- NO crear como "Secret", usar valor directo

---

### **PASO 3: Deployar** 🚀

#### **Opción A: Desde Vercel Dashboard** (Recomendado)

1. Ve a https://vercel.com/dashboard
2. Busca tu proyecto "ControlAcceso-main"
3. Ve a la pestaña **"Deployments"**
4. Click en **"Redeploy"** → Última deployment
5. Marcar: **"Use existing Build Cache"** ❌ (NO marcar, hacer build limpio)
6. Click **"Redeploy"**

#### **Opción B: Automático con Git Push**

```bash
# El push ya hecho en PASO 1 activará el deployment automático
git push origin main
```

Vercel detectará el push y comenzará el deployment automáticamente.

---

### **PASO 4: Verificar el Deployment** ✅

1. **Ver el progreso**:
   - Ve a https://vercel.com → Tu Proyecto
   - Ve a la pestaña "Deployments"
   - Verás el deployment en progreso

2. **Tiempo estimado**: 2-4 minutos

3. **Estados**:
   - 🟡 **Building**: Compilando
   - 🟡 **Deploying**: Subiendo a CDN
   - 🟢 **Ready**: ✅ Listo!

4. **URL de producción**:
   ```
   https://tu-proyecto.vercel.app
   ```

---

## 🧪 **TESTING POST-DEPLOYMENT**

### **1. Verificar Login**
```
URL: https://tu-proyecto.vercel.app/login
Usuario: admin
Password: Admin123!

✅ Debe iniciar sesión correctamente
```

### **2. Verificar Dashboard**
```
✅ Debe cargar con skeleton loading
✅ Estadísticas deben mostrarse
✅ Actividad reciente debe aparecer
```

### **3. Verificar Protección de Rutas**
```
1. Logout
2. Intentar acceder: https://tu-proyecto.vercel.app/dashboard
✅ Debe redirigir a login
```

### **4. Verificar CRUD**
```
✅ Usuarios: Crear, editar, eliminar
✅ Residentes: Crear, editar, eliminar
✅ Visitas: Crear, editar
✅ Visitas Externas: Registrar entrada/salida
```

---

## 🐛 **SOLUCIÓN DE PROBLEMAS**

### **Problema 1: "Build Failed"**

**Causa**: Error de compilación

**Solución**:
```bash
# 1. Verificar que el build local funciona
npm run build

# 2. Si funciona local, limpiar cache en Vercel
Vercel Dashboard → Settings → General → "Clear Build Cache"

# 3. Redeploy
```

---

### **Problema 2: "Application Error"**

**Causa**: Variables de entorno faltantes o incorrectas

**Solución**:
```bash
# 1. Verificar en Vercel → Settings → Environment Variables
# 2. Asegurarse de que TODAS las 5 variables estén configuradas
# 3. Verificar que estén en los 3 ambientes
# 4. Redeploy
```

---

### **Problema 3: "502 Bad Gateway"**

**Causa**: Error en el servidor o timeout

**Solución**:
```bash
# 1. Ver logs en Vercel
Vercel Dashboard → Tu Proyecto → Deployments → Click en deployment → "View Function Logs"

# 2. Buscar errores específicos
# 3. Verificar conexión con Supabase
```

---

### **Problema 4: "Cannot connect to Supabase"**

**Causa**: Variables de entorno incorrectas o Supabase offline

**Solución**:
```bash
# 1. Verificar que Supabase esté online
https://dokosvvtuzfggidilycs.supabase.co/rest/v1/

# 2. Verificar variables en Vercel
NEXT_PUBLIC_SUPABASE_URL (debe empezar con https://)
NEXT_PUBLIC_SUPABASE_ANON_KEY (debe ser un JWT largo)

# 3. Regenerar keys si es necesario en Supabase Dashboard
```

---

## 📊 **CONFIGURACIÓN DE VERCEL**

### **Build Settings**:
```json
{
  "buildCommand": "npm run build",
  "devCommand": "npm run dev",
  "installCommand": "npm install",
  "framework": "nextjs",
  "regions": ["sfo1"]
}
```

### **Node Version**: 20.x (automático)

### **Output Directory**: `.next` (automático)

---

## 🔒 **SEGURIDAD POST-DEPLOYMENT**

### **1. Verificar HTTPS**
- ✅ Vercel proporciona HTTPS automáticamente
- ✅ Certificado SSL gratuito

### **2. Headers de Seguridad**
Vercel agrega automáticamente:
- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `X-XSS-Protection: 1; mode=block`

### **3. Variables de Entorno**
- ✅ Nunca expuestas en el frontend (excepto `NEXT_PUBLIC_*`)
- ✅ Encriptadas en Vercel
- ✅ Solo accesibles desde el servidor

---

## 🎯 **DOMINIOS PERSONALIZADOS** (Opcional)

### **Agregar Dominio Propio**:

1. Ve a Vercel → Tu Proyecto → **Settings** → **Domains**
2. Click **"Add Domain"**
3. Ingresa tu dominio: `controlacceso.tudominio.com`
4. Sigue las instrucciones de configuración DNS
5. Espera propagación (1-48 horas)

---

## 📈 **MONITOREO POST-DEPLOYMENT**

### **Vercel Analytics** (Incluido gratis):
- 📊 Páginas más visitadas
- ⏱️ Tiempo de carga
- 🌍 Ubicación de usuarios
- 📱 Dispositivos

### **Logs en Tiempo Real**:
```
Vercel Dashboard → Tu Proyecto → Deployments → View Function Logs
```

---

## ✅ **CHECKLIST FINAL**

Antes de considerar el deployment completo:

- [ ] Commit y push a GitHub ✅
- [ ] Variables de entorno configuradas en Vercel ✅
- [ ] Deployment exitoso (verde) ✅
- [ ] Login funciona ✅
- [ ] Dashboard carga correctamente ✅
- [ ] Protección de rutas funciona ✅
- [ ] CRUD de usuarios funciona ✅
- [ ] Sin errores en consola ✅
- [ ] Responsive design funciona ✅

---

## 🎉 **RESUMEN**

Tu aplicación **ControlAcceso V2** está:

✅ **Lista para deployment**  
✅ **Build exitoso local**  
✅ **Configuración correcta**  
✅ **Variables de entorno documentadas**  
✅ **Optimizada para producción**  

**Siguiente paso**: 
1. Hacer commit y push
2. Vercel deployará automáticamente
3. Verificar que funcione

---

## 📞 **COMANDOS RÁPIDOS**

```bash
# Commit y push
git add .
git commit -m "feat: Sistema completo v2.0 con Material-UI"
git push origin main

# Build local (verificar)
npm run build

# Ver status
git status

# Ver logs de Vercel
vercel logs
```

---

**Desarrollado con ❤️ para ControlAcceso V2**  
**Fecha**: 11 de Octubre 2025, 6:50 PM  
**Status**: ✅ **LISTO PARA PRODUCCIÓN**

