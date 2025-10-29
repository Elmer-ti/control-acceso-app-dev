# ✅ Checklist de Implementación RLS - Control Acceso V2

**Fecha de Implementación:** _______________  
**Ejecutado por:** _______________  
**Hora de inicio:** _______________  
**Hora de fin:** _______________

---

## 🔴 FASE 1: PRE-IMPLEMENTACIÓN (Estimado: 10 minutos)

### 1.1 Backup y Preparación
- [ ] **Backup de base de datos creado en Supabase**
  - Ir a: Database > Backups > Create backup
  - Verificar que el backup se creó exitosamente
  - Anotar ID del backup: _______________

- [ ] **Verificar estructura de usuarios**
```sql
SELECT COUNT(*) as total_usuarios,
       COUNT(CASE WHEN rol_id = 1 THEN 1 END) as admins
FROM usuarios
WHERE is_active = true;
```
  - Total usuarios: _______________
  - Total admins: _______________

- [ ] **Variables de entorno configuradas**
  - [ ] `SUPABASE_SERVICE_ROLE_KEY` configurada en `.env.local`
  - [ ] `NEXT_PUBLIC_SUPABASE_URL` configurada
  - [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY` configurada

### 1.2 Comunicación
- [ ] **Equipo notificado** del mantenimiento programado
- [ ] **Horario confirmado** (preferible: madrugada/bajo tráfico)
- [ ] **Plan de rollback** revisado y entendido

### 1.3 Scripts Preparados
- [ ] `scripts/database/01-habilitar-rls-completo.sql` descargado
- [ ] `scripts/database/02-verificar-rls.sql` descargado
- [ ] `scripts/database/03-deshabilitar-rls-rollback.sql` preparado (por si acaso)

---

## 🟡 FASE 2: IMPLEMENTACIÓN (Estimado: 15 minutos)

### 2.1 Ejecutar Script Principal
- [ ] **Abrir Supabase SQL Editor**
  - URL: https://app.supabase.com/project/dokosvvtuzfggidilycs/sql
  
- [ ] **Copiar y ejecutar `01-habilitar-rls-completo.sql`**
  - [ ] Script ejecutado sin errores
  - [ ] Tiempo de ejecución: _______________ segundos

- [ ] **Verificar output inicial**
```sql
-- Debe mostrar 13 tablas con RLS habilitado
SELECT COUNT(*) FROM pg_tables 
WHERE schemaname = 'public' AND rowsecurity = true;
```
  - Tablas con RLS: _______________ (esperado: 13+)

### 2.2 Verificación Básica
- [ ] **Ejecutar `02-verificar-rls.sql`**
  - [ ] ✅ VERIFICACIÓN 1: RLS Habilitado - PASÓ
  - [ ] ✅ VERIFICACIÓN 2: Políticas por Tabla - PASÓ
  - [ ] ✅ VERIFICACIÓN 3: Detalle de Políticas - PASÓ
  - [ ] ✅ VERIFICACIÓN 4: Funciones Helper - PASÓ
  - [ ] ✅ VERIFICACIÓN 10: Resumen General - COMPLETO

- [ ] **Conteo de políticas**
```sql
SELECT COUNT(*) as total_politicas
FROM pg_policies
WHERE schemaname = 'public';
```
  - Total políticas: _______________ (esperado: 40+)

---

## 🟢 FASE 3: TESTING FUNCIONAL (Estimado: 20 minutos)

### 3.1 Test de Login
- [ ] **Login como usuario normal**
  - Usuario: _______________
  - [ ] Login exitoso
  - [ ] Token generado correctamente
  - [ ] Redirige a dashboard

- [ ] **Login como administrador**
  - Usuario: _______________
  - [ ] Login exitoso
  - [ ] Token generado correctamente
  - [ ] Redirige a dashboard

### 3.2 Test de Permisos - Usuario Normal

#### Operaciones que DEBEN FUNCIONAR ✅
- [ ] **Ver propio perfil**
  - Endpoint: `GET /api/users/me`
  - Esperado: 200 con datos propios
  - Resultado: _______________

- [ ] **Actualizar propio perfil**
  - Endpoint: `PATCH /api/users/me`
  - Cambio: (ej: teléfono)
  - Esperado: 200 
  - Resultado: _______________

- [ ] **Ver lista de visitas**
  - Endpoint: `GET /api/visitas`
  - Esperado: 200 con lista de visitas
  - Resultado: _______________

- [ ] **Crear nueva visita**
  - Endpoint: `POST /api/visitas`
  - Esperado: 201
  - Resultado: _______________

- [ ] **Ver lista de residentes**
  - Endpoint: `GET /api/residentes`
  - Esperado: 200
  - Resultado: _______________

#### Operaciones que DEBEN FALLAR ❌
- [ ] **Ver lista completa de usuarios**
  - Endpoint: `GET /api/users`
  - Esperado: 403 Forbidden O solo propio usuario
  - Resultado: _______________

- [ ] **Crear nuevo usuario**
  - Endpoint: `POST /api/users`
  - Esperado: 403 Forbidden
  - Resultado: _______________

- [ ] **Actualizar otro usuario**
  - Endpoint: `PATCH /api/users/[otro_id]`
  - Esperado: 403 Forbidden
  - Resultado: _______________

- [ ] **Eliminar usuario**
  - Endpoint: `DELETE /api/users/[id]`
  - Esperado: 403 Forbidden
  - Resultado: _______________

- [ ] **Ver auditoría**
  - Endpoint: `GET /api/auditoria`
  - Esperado: 403 Forbidden
  - Resultado: _______________

### 3.3 Test de Permisos - Administrador

#### Todas las operaciones DEBEN FUNCIONAR ✅
- [ ] **Ver todos los usuarios**
  - Endpoint: `GET /api/users`
  - Esperado: 200 con lista completa
  - Cantidad retornada: _______________
  - Resultado: _______________

- [ ] **Crear nuevo usuario**
  - Endpoint: `POST /api/users`
  - Datos: username: `test_rls_user`
  - Esperado: 201
  - Resultado: _______________

- [ ] **Actualizar cualquier usuario**
  - Endpoint: `PATCH /api/users/[test_rls_user_id]`
  - Esperado: 200
  - Resultado: _______________

- [ ] **Ver auditoría**
  - Endpoint: `GET /api/auditoria`
  - Esperado: 200 con registros
  - Debe incluir: CREATE de test_rls_user
  - Resultado: _______________

- [ ] **Eliminar usuario de prueba**
  - Endpoint: `DELETE /api/users/[test_rls_user_id]`
  - Esperado: 200
  - Resultado: _______________

- [ ] **Ver estadísticas del dashboard**
  - Ruta: `/dashboard`
  - Esperado: Cargan todas las métricas
  - Resultado: _______________

### 3.4 Test de Interface de Usuario

- [ ] **Dashboard carga correctamente**
  - [ ] Sin errores en consola del navegador
  - [ ] Todas las cards/widgets visibles
  - [ ] Gráficos se renderizan

- [ ] **Módulo de Usuarios**
  - [ ] Tabla carga (para admin)
  - [ ] Filtros funcionan
  - [ ] Paginación funciona
  - [ ] Crear usuario funciona (admin)
  - [ ] Editar usuario funciona (admin)

- [ ] **Módulo de Visitas**
  - [ ] Tabla carga
  - [ ] Crear visita funciona
  - [ ] Actualizar visita funciona
  - [ ] Filtros funcionan

- [ ] **Módulo de Residentes**
  - [ ] Tabla carga
  - [ ] Crear residente funciona (admin/supervisor)
  - [ ] Editar residente funciona (admin/supervisor)

### 3.5 Test de Performance

- [ ] **Medir tiempos de carga**
  - Dashboard (antes de RLS): _______________ ms
  - Dashboard (después de RLS): _______________ ms
  - Diferencia aceptable: < 500ms

- [ ] **Verificar queries lentas**
```sql
SELECT query, mean_exec_time, calls
FROM pg_stat_statements
WHERE query LIKE '%usuarios%'
ORDER BY mean_exec_time DESC
LIMIT 5;
```
  - Query más lenta: _______________ ms
  - [ ] Todas las queries < 1000ms

---

## 🔵 FASE 4: VERIFICACIÓN DE CÓDIGO (Estimado: 15 minutos)

### 4.1 Verificar uso de clientes Supabase

- [ ] **Buscar usos incorrectos en API routes**
```bash
grep -r "from '@/app/lib/supabase'" app/api/ | grep -v "supabaseAdmin"
```
  - Archivos a revisar: _______________
  - [ ] Todos corregidos a `supabaseAdmin`

- [ ] **Archivos revisados y corregidos:**
  - [ ] `app/api/users/route.ts`
  - [ ] `app/api/visitas/route.ts`
  - [ ] `app/api/residentes/route.ts`
  - [ ] `app/api/entregas-servicios/route.ts`
  - [ ] `app/api/auditoria/route.ts`
  - [ ] Otros: _______________

### 4.2 Verificar manejo de errores

- [ ] **Errores RLS capturados correctamente**
```typescript
try {
  await supabase.from('usuarios').select('*');
} catch (error) {
  if (error.code === 'PGRST301') {
    // Row level security violation
    return Response.json({ error: 'Unauthorized' }, { status: 403 });
  }
}
```
  - [ ] Errores de permisos devuelven 403
  - [ ] Mensajes de error son user-friendly
  - [ ] No se expone información sensible

---

## 🟣 FASE 5: MONITOREO POST-IMPLEMENTACIÓN

### Primera Hora
- [ ] **T+15 minutos: Primera verificación**
  - [ ] No hay errores en logs de Vercel
  - [ ] No hay quejas de usuarios
  - [ ] Dashboard accesible

- [ ] **T+30 minutos: Segunda verificación**
  - [ ] Verificar logs de Supabase
  - [ ] Verificar métricas de performance
  - [ ] Verificar tasa de errores

- [ ] **T+60 minutos: Tercera verificación**
  - [ ] Todo funcionando normalmente
  - [ ] Performance estable
  - [ ] Sin incidentes reportados

### Primeras 24 Horas
- [ ] **T+6 horas**
  - Fecha/Hora: _______________
  - Estado: _______________
  - Notas: _______________

- [ ] **T+12 horas**
  - Fecha/Hora: _______________
  - Estado: _______________
  - Notas: _______________

- [ ] **T+24 horas**
  - Fecha/Hora: _______________
  - Estado: _______________
  - Notas: _______________

### Primera Semana
- [ ] **Día 2**: _______________
- [ ] **Día 3**: _______________
- [ ] **Día 4**: _______________
- [ ] **Día 5**: _______________
- [ ] **Día 6**: _______________
- [ ] **Día 7**: _______________

---

## 📊 MÉTRICAS Y KPIs

### Métricas de Implementación
| Métrica | Antes | Después | Diferencia |
|---------|-------|---------|------------|
| Tiempo de carga dashboard | _____ ms | _____ ms | _____ ms |
| Queries/segundo | _____ | _____ | _____ |
| Tiempo promedio de query | _____ ms | _____ ms | _____ ms |
| Errores/hora | _____ | _____ | _____ |

### Métricas de Seguridad
- [ ] **RLS habilitado en:** _____ / 13 tablas
- [ ] **Políticas creadas:** _____ / 40+ políticas
- [ ] **Tests de seguridad pasados:** _____ / 15 tests
- [ ] **Vulnerabilidades cerradas:** Acceso no autorizado a datos

---

## 🚨 PLAN DE ROLLBACK (Solo si es necesario)

### Indicadores para Rollback
⚠️ **Ejecutar rollback si:**
- [ ] La aplicación está completamente caída
- [ ] No se puede hacer login
- [ ] Más del 50% de funcionalidad no sirve
- [ ] Errores críticos masivos

### Proceso de Rollback
1. [ ] **Ejecutar script de rollback**
   ```sql
   -- Ejecutar: scripts/database/03-deshabilitar-rls-rollback.sql
   ```
   - Hora de inicio: _______________
   - Hora de fin: _______________

2. [ ] **Verificar que RLS está deshabilitado**
   ```sql
   SELECT COUNT(*) FROM pg_tables 
   WHERE schemaname = 'public' AND rowsecurity = true;
   ```
   - Resultado: _______________ (esperado: 0)

3. [ ] **Verificar funcionalidad restaurada**
   - [ ] Login funciona
   - [ ] Dashboard carga
   - [ ] Operaciones CRUD funcionan

4. [ ] **Documentar el incidente**
   - Causa: _______________
   - Impacto: _______________
   - Lecciones aprendidas: _______________

5. [ ] **Crear plan de reimplementación**
   - Fecha tentativa: _______________
   - Correcciones necesarias: _______________

---

## ✅ CHECKLIST FINAL DE APROBACIÓN

### Criterios de Éxito
- [ ] ✅ **RLS implementado:** 13+ tablas protegidas
- [ ] ✅ **Políticas activas:** 40+ políticas funcionando
- [ ] ✅ **Funcionalidad:** 100% de features funcionando
- [ ] ✅ **Seguridad:** Tests de permisos pasados
- [ ] ✅ **Performance:** Degradación < 20%
- [ ] ✅ **Estabilidad:** Sin errores críticos
- [ ] ✅ **Código:** APIs usando `supabaseAdmin` correctamente

### Aprobaciones

**Implementación completada exitosamente:**
- Nombre: _______________
- Firma: _______________
- Fecha: _______________

**Revisión técnica:**
- Nombre: _______________
- Firma: _______________
- Fecha: _______________

**Aprobación final:**
- Nombre: _______________
- Firma: _______________
- Fecha: _______________

---

## 📝 NOTAS Y OBSERVACIONES

### Incidentes durante implementación:
```
_______________________________________________________________
_______________________________________________________________
_______________________________________________________________
```

### Mejoras identificadas:
```
_______________________________________________________________
_______________________________________________________________
_______________________________________________________________
```

### Próximos pasos:
```
_______________________________________________________________
_______________________________________________________________
_______________________________________________________________
```

---

## 📚 REFERENCIAS

- **Documentación técnica:** `docs/implementations/IMPLEMENTACION-RLS.md`
- **Scripts SQL:** `scripts/database/01-habilitar-rls-completo.sql`
- **Verificación:** `scripts/database/02-verificar-rls.sql`
- **Rollback:** `scripts/database/03-deshabilitar-rls-rollback.sql`

---

**Versión del Checklist:** 1.0  
**Última actualización:** 29 de Octubre, 2025  
**Proyecto:** Control Acceso V2

