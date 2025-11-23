## Objetivo

Crear una versión móvil instalable, privada y orientada a residentes del sistema **AccessHub**, reutilizando el backend Supabase y el proyecto Next.js existente, con experiencia similar a una app nativa distribuida mediante código QR.

---

## Resumen Ejecutivo

- **Estrategia principal**: Progressive Web App (PWA) + landing de instalación accesible vía QR.
- **Ventajas**: un solo codebase, instalación directa, actualizaciones inmediatas, soporte Android/iOS, mínima fricción de distribución.
- **Deliverables clave**: manifest y service worker, landing `/install`, interfaz residente en `(resident)`, autenticación dual, scripts/QR e integración Supabase con políticas RLS.

---

## Arquitectura Propuesta

```
app/
  (auth)/                  # Panel administrativo actual
  (public)/                # Rutas públicas (login/register)
  (resident)/              # NUEVO: interfaz residentes
    layout.tsx
    dashboard/
    visitas/
    autorizaciones/
    perfil/
    notificaciones/
  (install)/               # NUEVO: landing instalación PWA
    layout.tsx
    page.tsx
    download/
  manifest.json            # NUEVO: manifiesto PWA
  service-worker.ts        # NUEVO: service worker

public/
  icons/                   # NUEVO: iconos PWA (192, 512, maskable)
  splash/                  # NUEVO: splash screens iOS
  install-guide.pdf        # NUEVO: guía rápida residente (opcional)

scripts/
  generate-qr.js           # NUEVO: script para QR de instalación
```

---

## Fases de Implementación

### Fase 1 · Configuración PWA Base

- [ ] Crear `app/manifest.json` con metadatos, colores y rutas iniciales.
- [ ] Generar iconos 192x192 y 512x512 (maskable) en `public/icons`.
- [ ] Implementar `app/service-worker.ts` con caché y offline básico.
- [ ] Ajustar `next.config.ts` para servir PWA y headers correctos.
- [ ] Añadir splash screens para iOS en `public/splash/` y meta tags en layout.
- [ ] Verificar Lighthouse (PWA) ≥ 90.

### Fase 2 · Landing de Instalación (QR → `/install`)

- [ ] Crear segmento `(install)` con layout minimalista.
- [ ] Detectar sistema operativo (User-Agent / `navigator.userAgentData`).
- [ ] Mostrar instrucciones específicas para Android (Chrome) e iOS (Safari).
- [ ] Preparar fallback para desktop (explicar uso o bloquear instalación).
- [ ] Generar QR dinámico apuntando a `/install` (script `scripts/generate-qr.js`).
- [ ] Documentar proceso para administración (PDF breve en `public/install-guide.pdf`).

### Fase 3 · Autenticación Dual y Rutas Protegidas

- [ ] Extender `AuthContext` para reconocer rol/perfil residente vs. admin.
- [ ] Ajustar middleware para redirigir según rol a `/dashboard` o `/resident/dashboard`.
- [ ] Añadir columna `usuario_id` a `RESIDENTES` (si falta) y migración asociada.
- [ ] Configurar políticas RLS en Supabase para residentes (ver sección Seguridad).
- [ ] Actualizar endpoints `/api/auth/*` para devolver tipo de usuario o claims.
- [ ] Probar login con ambos perfiles (admin/residente) y redirecciones.

### Fase 4 · Interfaz Residente

- [ ] Crear `app/(resident)/layout.tsx` con navegación inferior (bottom nav).
- [ ] Implementar `dashboard` con resumen: próximas visitas, estatus accesos, alertas.
- [ ] Construir `visitas` (historial, próximas, filtros por estado).
- [ ] Construir `autorizaciones` para aprobar visitas/entregas y generar QR de visitante.
- [ ] Crear `perfil` con edición de datos básicos y ajustes de notificaciones.
- [ ] Añadir `notificaciones` (lista + badge en navegación).
- [ ] Asegurar diseño mobile-first (`@mui/material` + Tailwind si aplica).

### Fase 5 · Funcionalidades Avanzadas (Opcionales/Prioritarias)

- [ ] Notificaciones push (OneSignal, Firebase o Supabase Edge Functions).
- [ ] Captura de QR con cámara (`MediaDevices.getUserMedia`) para validar visitantes.
- [ ] Soporte offline mejorado (cola de acciones pendientes + reintentos).
- [ ] Generación de “pases temporales” con expiración (tabla `autorizaciones_visitas`).
- [ ] Geolocalización para verificar proximidad (si es requisito futuro).

### Fase 6 · QA, Seguridad y Despliegue

- [ ] Testing instalación Android (Chrome) + verificación icono/splash.
- [ ] Testing instalación iOS (Safari) + “Añadir a pantalla de inicio”.
- [ ] Validar reinstalación tras actualización (cache busting).
- [ ] Auditoría de seguridad (JWT, RLS, HTTPS en QR/landing).
- [ ] Lighthouse final (Performance, PWA, Accessibility).
- [ ] Preparar QR definitivo y comunicación a residentes.

---

## Consideraciones de Back-End y Base de Datos (Supabase)

### Enlaces Usuario ↔ Residente

- [ ] Confirmar columna `usuario_id` en `RESIDENTES` (FK a `USUARIOS.id`).
- [ ] Crear vista o función para obtener residente por `auth.uid()`.

```sql
ALTER TABLE residentes
ADD COLUMN IF NOT EXISTS usuario_id INT REFERENCES usuarios(id);
```

### Tabla `autorizaciones_visitas`

```sql
CREATE TABLE IF NOT EXISTS autorizaciones_visitas (
  id SERIAL PRIMARY KEY,
  residente_id INT REFERENCES residentes(id),
  visita_id INT REFERENCES visitas(id),
  codigo_qr VARCHAR(100) UNIQUE,
  fecha_autorizacion TIMESTAMPTZ DEFAULT NOW(),
  fecha_expiracion TIMESTAMPTZ,
  estado VARCHAR(20) DEFAULT 'pendiente',
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Tabla `notificaciones_residentes`

```sql
CREATE TABLE IF NOT EXISTS notificaciones_residentes (
  id SERIAL PRIMARY KEY,
  residente_id INT REFERENCES residentes(id),
  tipo VARCHAR(50),
  titulo VARCHAR(200),
  mensaje TEXT,
  leido BOOLEAN DEFAULT FALSE,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## Seguridad · RLS (Row Level Security)

```sql
-- Solo permitir a residentes ver/editar su propio registro
ALTER TABLE residentes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Residentes ven solo sus datos"
ON residentes FOR SELECT
USING (
  usuario_id = (
    SELECT id FROM usuarios
    WHERE uuid = auth.uid()
  )
);

CREATE POLICY "Residentes actualizan su perfil"
ON residentes FOR UPDATE
USING (
  usuario_id = (
    SELECT id FROM usuarios
    WHERE uuid = auth.uid()
  )
);

-- Autorizaciones
ALTER TABLE autorizaciones_visitas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Residentes gestionan sus autorizaciones"
ON autorizaciones_visitas FOR ALL
USING (
  residente_id IN (
    SELECT id FROM residentes
    WHERE usuario_id = (
      SELECT id FROM usuarios
      WHERE uuid = auth.uid()
    )
  )
);

-- Notificaciones
ALTER TABLE notificaciones_residentes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Residentes ven sus notificaciones"
ON notificaciones_residentes FOR SELECT
USING (
  residente_id IN (
    SELECT id FROM residentes
    WHERE usuario_id = (
      SELECT id FROM usuarios
      WHERE uuid = auth.uid()
    )
  )
);
```

---

## UI · Diferencias Clave

| Característica          | Panel Admin (Desktop)       | App Residente (PWA móvil) |
|-------------------------|-----------------------------|---------------------------|
| Layout                  | Sidebar + topbar            | Bottom navigation         |
| Colores                 | Azul corporativo actual     | Paleta mobile-friendly    |
| Acciones                | CRUD completo               | Acceso personal + autorizaciones |
| Módulos                 | Residentes, visitas, etc.   | Dashboard, visitas, perfil, notificaciones |
| Dispositivos            | Desktop/tablet              | Teléfonos residenciales   |

---

## Flujo de Distribución con QR

1. Administración genera QR (script `scripts/generate-qr.js`).
2. QR apunta a `https://tu-dominio/install`.
3. Residente escanea QR y abre landing.
4. Landing detecta OS:
   - Android → botón "Instalar app" (Chrome PWA prompt).
   - iOS → instrucciones "Compartir → Añadir a pantalla de inicio".
5. App instalada con ícono propio y splash screen.
6. Login vía Supabase y redirección automática a `/resident/dashboard`.

---

## Configuración PWA (Manifiesto de Referencia)

```json
{
  "name": "AccessHub Residentes",
  "short_name": "AccessHub",
  "description": "Control de acceso para residentes",
  "start_url": "/resident/dashboard",
  "display": "standalone",
  "background_color": "#1976d2",
  "theme_color": "#1976d2",
  "orientation": "portrait",
  "icons": [
    {
      "src": "/icons/icon-192.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "/icons/icon-512.png",
      "sizes": "512x512",
      "type": "image/png"
    }
  ]
}
```

---

## Dependencias/Uso de Librerías Sugeridas

- `next-pwa` o configuración manual del service worker.
- `ua-parser-js` o simple detección con `navigator.userAgentData`.
- `qrcode` (NPM) para scripts de generación QR.
- `@mui/material` (ya presente) para UI mobile.
- `workbox` (opcional) para caché avanzada.

---

## Métricas de Éxito / Validación

- [ ] Instalación exitosa mediante QR en Android y iOS.
- [ ] Inicio de sesión y redirección correcta para residentes.
- [ ] PWA validada por Lighthouse (PWA score ≥ 90).
- [ ] RLS funcionando: residente solo ve sus datos.
- [ ] Actualizaciones se reflejan sin reinstalación (cache busting probado).
- [ ] Documentación completa para soporte/operaciones.

---

## Próximos Pasos Recomendados

1. Priorizar Fase 1 y Fase 2 para habilitar distribución temprana.
2. Crear prototipo UI residente (wireframes rápidos) antes de implementar Fase 4.
3. Validar con stakeholders las funcionalidades de Fase 5 (push, QR visitante).
4. Planificar pruebas piloto con un grupo reducido de residentes.

---

## Historial de Cambios

- **2025-10-31** · Documento inicial del plan móvil (Agente GPT-5 Codex).











