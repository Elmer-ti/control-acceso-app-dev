# 🚀 GUÍA DE DEPLOYMENT EN VERCEL

## ✅ PREREQUISITOS (Ya completados)

- [x] Proyecto en Supabase creado
- [x] Database migration ejecutada
- [x] Credenciales de Supabase obtenidas
- [x] `.env.local` configurado localmente
- [x] Repositorio en GitHub actualizado

---

## 📋 PASO A PASO PARA VERCEL

### 1️⃣ Crear Cuenta en Vercel (si no tienes)

1. Ir a https://vercel.com
2. Click en **"Sign Up"**
3. Elegir **"Continue with GitHub"**
4. Autorizar a Vercel acceder a tu cuenta de GitHub

---

### 2️⃣ Importar Proyecto desde GitHub

1. En Vercel Dashboard, click **"Add New..."** → **"Project"**
2. Buscar tu repositorio: `control-de-acceso`
3. Click en **"Import"**

---

### 3️⃣ Configurar el Proyecto

#### Framework Preset
- ✅ Vercel detectará automáticamente **Next.js**
- No cambiar nada en esta sección

#### Root Directory
- ✅ Dejar vacío (el proyecto está en la raíz)

#### Build and Output Settings
- ✅ Build Command: `npm run build` (por defecto)
- ✅ Output Directory: `.next` (por defecto)
- ✅ Install Command: `npm install` (por defecto)

**No cambiar nada aquí, Vercel lo detecta automáticamente ✅**

---

### 4️⃣ CONFIGURAR VARIABLES DE ENTORNO (CRÍTICO) ⚠️

En la sección **"Environment Variables"**, agregar **UNA POR UNA**:

#### Variable 1: NEXT_PUBLIC_SUPABASE_URL
```
Name: NEXT_PUBLIC_SUPABASE_URL
Value: https://tu-proyecto.supabase.co
Environment: Production, Preview, Development (seleccionar los 3)
```

#### Variable 2: NEXT_PUBLIC_SUPABASE_ANON_KEY
```
Name: NEXT_PUBLIC_SUPABASE_ANON_KEY
Value: tu_anon_key_de_supabase_aqui
Environment: Production, Preview, Development (seleccionar los 3)
```

#### Variable 3: SUPABASE_SERVICE_ROLE_KEY
```
Name: SUPABASE_SERVICE_ROLE_KEY
Value: tu_service_role_key_de_supabase_aqui
Environment: Production, Preview, Development (seleccionar los 3)
```

#### Variable 4: JWT_SECRET
```
Name: JWT_SECRET
Value: un_secreto_aleatorio_super_seguro_de_al_menos_32_caracteres
Environment: Production, Preview, Development (seleccionar los 3)
```

**💡 TIP**: Para generar JWT_SECRET seguro:
```bash
# En PowerShell:
-join ((65..90) + (97..122) + (48..57) | Get-Random -Count 32 | % {[char]$_})
```

#### Variable 5: JWT_EXPIRES_IN
```
Name: JWT_EXPIRES_IN
Value: 24h
Environment: Production, Preview, Development (seleccionar los 3)
```

**⚠️ IMPORTANTE**: Asegúrate de que cada variable tenga marcados los 3 ambientes (Production, Preview, Development)

---

### 5️⃣ Deploy

1. Verificar que todas las 5 variables estén configuradas
2. Click en **"Deploy"**
3. Esperar 2-3 minutos mientras se construye el proyecto

#### Durante el Deploy verás:
```
▲ Vercel
Installing dependencies...
Building...
✓ Compiled successfully
Generating static pages...
✓ Build completed

Deploying...
✓ Deployment ready
```

---

### 6️⃣ Verificar el Deploy

1. Una vez completado, Vercel te dará una URL: `https://tu-proyecto.vercel.app`
2. Click en **"Visit"** para abrir tu aplicación
3. Verás la página de login ✅

#### Probar el Login:
```
Usuario: admin
Password: Admin123!
```

---

## 🔧 CONFIGURACIÓN POST-DEPLOY

### Agregar Dominio Personalizado (Opcional)

1. En Vercel Dashboard → Tu proyecto
2. Tab **"Settings"** → **"Domains"**
3. Agregar tu dominio personalizado
4. Seguir instrucciones para configurar DNS

---

## 🐛 TROUBLESHOOTING

### Error: "NEXT_PUBLIC_SUPABASE_URL is required"
**Solución**: Verifica que las variables estén en los 3 ambientes (Production, Preview, Development)

### Error 500 en las APIs
**Solución**: 
1. Verifica que SUPABASE_SERVICE_ROLE_KEY esté configurado
2. Revisa los logs en Vercel Dashboard → Logs

### Login no funciona
**Solución**:
1. Verifica que JWT_SECRET esté configurado
2. Verifica que la migration SQL se haya ejecutado en Supabase
3. Revisa que exista el usuario admin en la tabla usuarios

### Las páginas no se ven con estilos
**Solución**: 
1. Hacer un nuevo deploy (a veces el primero tiene cache)
2. Clear cache en Vercel: Settings → Clear Cache

---

## 📊 MONITOREO Y LOGS

### Ver Logs en Tiempo Real
1. Vercel Dashboard → Tu proyecto
2. Click en tab **"Logs"**
3. Ver errores y peticiones en vivo

### Analytics
1. Tab **"Analytics"**
2. Ver visitas, performance, etc.

---

## 🔐 SEGURIDAD POST-DEPLOY

### 1. Configurar CORS en Supabase
```
1. Supabase Dashboard
2. Settings → API
3. CORS → Agregar tu dominio de Vercel
   https://tu-proyecto.vercel.app
```

### 2. Habilitar RLS (Row Level Security)
```sql
-- En Supabase SQL Editor:
-- Ver DEPLOYMENT_GUIDE.md para scripts RLS
```

### 3. Rotar Secretos Periódicamente
- JWT_SECRET cada 6 meses
- Service Role Key cada año

---

## 🎯 CHECKLIST FINAL

Antes de considerar el deploy como completo:

- [ ] Deploy exitoso en Vercel
- [ ] Login funciona correctamente
- [ ] Dashboard carga con estilos
- [ ] APIs responden correctamente
- [ ] No hay errores en la consola del navegador
- [ ] No hay errores en logs de Vercel
- [ ] Supabase recibe las queries correctamente
- [ ] Variables de entorno configuradas
- [ ] CORS configurado en Supabase
- [ ] RLS habilitado (opcional pero recomendado)

---

## 📞 RECURSOS ÚTILES

- **Vercel Docs**: https://vercel.com/docs
- **Next.js Deployment**: https://nextjs.org/docs/deployment
- **Supabase Docs**: https://supabase.com/docs
- **Tus logs**: https://vercel.com/[tu-usuario]/[tu-proyecto]/logs

---

## 🎉 ¡DEPLOYMENT COMPLETO!

Si todos los checks están verdes, tu aplicación está en producción.

**URL de tu app**: https://[tu-proyecto].vercel.app

**Siguiente paso**: Probar todas las funcionalidades en producción y conectar el frontend con las APIs.

---

**¿Problemas?** Revisa los logs en Vercel o los errores en la consola del navegador.

