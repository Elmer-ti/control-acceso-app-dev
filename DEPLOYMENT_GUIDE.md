# 🚀 GUÍA DE DEPLOYMENT A VERCEL

## ✅ PRE-REQUISITOS COMPLETADOS

- ✅ Proyecto Next.js 15 configurado
- ✅ TypeScript sin errores
- ✅ Tailwind CSS 4.x funcionando
- ✅ Todos los endpoints API migrados
- ✅ Frontend completo con glassmorphism
- ✅ Middleware de autenticación implementado

---

## 📝 PASOS PARA DEPLOY

### 1. Configurar Supabase (SI AÚN NO LO HICISTE)

Sigue las instrucciones detalladas en `INSTRUCCIONES_SUPABASE.md`

### 2. Preparar el Repositorio

```bash
cd controlacceso-v2

# Inicializar git
git init
git add .
git commit -m "Initial commit: ControlAcceso V2 - Next.js Migration"

# Crear repositorio en GitHub y conectar
git remote add origin https://github.com/tu-usuario/controlacceso-v2.git
git push -u origin main
```

### 3. Crear Proyecto en Vercel

1. Ve a [vercel.com](https://vercel.com)
2. Haz clic en "**New Project**"
3. Importa tu repositorio de GitHub
4. Configura el proyecto:
   - **Framework Preset**: Next.js
   - **Root Directory**: `./` (raíz)
   - **Build Command**: `npm run build`
   - **Output Directory**: `.next`

### 4. Configurar Variables de Entorno en Vercel

En la sección "Environment Variables", agrega:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbG...
SUPABASE_SERVICE_ROLE_KEY=eyJhbG...
JWT_SECRET=tu_jwt_secret_super_seguro
JWT_EXPIRES_IN=24h
NEXT_PUBLIC_APP_NAME=ControlAcceso Pro
NEXT_PUBLIC_APP_VERSION=2.0.0
```

⚠️ **IMPORTANTE**: Marca `SUPABASE_SERVICE_ROLE_KEY` y `JWT_SECRET` como **sensibles**

### 5. Deploy

Haz clic en "**Deploy**" y espera (2-3 minutos)

### 6. Verificar el Deploy

Una vez completado:

1. Visita la URL de tu deploy (ej: `https://controlacceso-v2.vercel.app`)
2. Deberías ser redirigido a `/login`
3. Prueba iniciar sesión con el usuario administrador

---

## 🔧 COMANDOS ÚTILES

### Testing Local

```bash
# Instalar dependencias
npm install

# Ejecutar en desarrollo
npm run dev

# Build de producción (para probar antes de deploy)
npm run build
npm start
```

### Debugging

```bash
# Ver logs en tiempo real
vercel logs --follow

# Ver última build
vercel logs
```

---

## 📊 ESTRUCTURA DE DEPLOY EN VERCEL

```
Vercel
├── Build Output: .next/
├── Serverless Functions: app/api/**/*.ts (automático)
├── Edge Middleware: app/middleware.ts (automático)
└── Static Assets: public/
```

---

## ⚡ OPTIMIZACIONES AUTOMÁTICAS

Vercel aplica automáticamente:

✅ **Image Optimization** - Next.js Image component
✅ **Edge Caching** - Para contenido estático
✅ **Serverless Functions** - Todas las API routes
✅ **Edge Runtime** - Middleware de autenticación
✅ **Automatic HTTPS** - Certificado SSL gratuito
✅ **Global CDN** - Distribuido mundialmente

---

## 🌐 CONFIGURACIÓN DE DOMINIO PERSONALIZADO

### Si quieres usar tu propio dominio:

1. En Vercel, ve a **Settings → Domains**
2. Añade tu dominio: `tudominio.com`
3. Configura los DNS según las instrucciones:
   ```
   Type: A
   Name: @
   Value: 76.76.21.21

   Type: CNAME
   Name: www
   Value: cname.vercel-dns.com
   ```
4. Espera propagación (5-30 minutos)

---

## 🔐 SEGURIDAD EN PRODUCCIÓN

✅ **HTTPS automático** con certificados de Let's Encrypt
✅ **Cookies HTTP-only** para tokens JWT
✅ **CORS configurado** en API routes
✅ **Variables de entorno** encriptadas en Vercel
✅ **Middleware** protege rutas automáticamente
✅ **Supabase RLS** (Row Level Security) recomendado

---

## 📈 MONITOREO

### Analytics de Vercel

- Ve a **Analytics** en tu proyecto
- Monitorea:
  - Visitas por página
  - Core Web Vitals
  - Tiempo de carga
  - Errores de API

### Logs de Supabase

- Ve a tu proyecto en Supabase
- **Logs → API** para ver queries
- **Logs → Postgres** para errores de DB

---

## 🐛 TROUBLESHOOTING COMÚN

### Error: "Build failed"

**Causa**: Error de TypeScript o linting
**Solución**:
```bash
npm run build
# Corrige errores localmente primero
```

### Error: "Function timeout"

**Causa**: Query de Supabase muy lenta
**Solución**: Optimiza índices en Supabase o aumenta timeout en `next.config.ts`

### Error: "Cannot connect to Supabase"

**Causa**: Variables de entorno incorrectas
**Solución**: Verifica en Vercel Settings → Environment Variables

### Error: "JWT expired"

**Causa**: Token expirado normal
**Solución**: Usuario debe hacer login nuevamente

---

## 🎯 CHECKLIST FINAL

Antes de considerar el deploy completo:

- [ ] Login funciona correctamente
- [ ] Todos los endpoints API responden
- [ ] Glassmorphism se ve bien en producción
- [ ] Navegación entre páginas funciona
- [ ] Logout funciona correctamente
- [ ] Rutas protegidas redirigen a login
- [ ] No hay errores en la consola del navegador
- [ ] No hay errores en logs de Vercel
- [ ] Supabase responde correctamente

---

## 🚀 PRÓXIMOS PASOS

1. ✅ Agregar datos reales en Supabase
2. ✅ Configurar usuarios administradores
3. ✅ Testing end-to-end en producción
4. ✅ Configurar backups automáticos en Supabase
5. ✅ Agregar métricas y monitoreo avanzado

---

**¡Tu aplicación está lista para producción!** 🎉

**URL de Documentación**: https://nextjs.org/docs/app/building-your-application/deploying
**Soporte de Vercel**: https://vercel.com/support

