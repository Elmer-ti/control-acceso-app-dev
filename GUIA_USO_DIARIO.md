# 📘 Guía de Uso Diario - ControlAcceso

## 🚀 Iniciar la Aplicación

### Opción 1: Comando Simple (Recomendado)
```powershell
# Navegar al directorio del proyecto
cd C:\Users\escob\Downloads\ControlAcceso-main\ControlAcceso-main

# Iniciar todos los servicios
docker-compose -f docker-compose-windows.yml up -d
```

**Tiempo de inicio:** 10-15 segundos

### Opción 2: Verificar Estado y luego Iniciar
```powershell
# Navegar al directorio
cd C:\Users\escob\Downloads\ControlAcceso-main\ControlAcceso-main

# Ver si ya están corriendo
docker-compose -f docker-compose-windows.yml ps

# Iniciar si no están corriendo
docker-compose -f docker-compose-windows.yml up -d

# Verificar que todo esté bien
docker-compose -f docker-compose-windows.yml ps
```

### ✅ Cómo Saber que Está Lista
1. Espera 15 segundos después de ejecutar el comando
2. Abre tu navegador en: **http://localhost:3000**
3. Si ves la página de login, ¡está lista!

---

## 🛑 Detener la Aplicación

### Opción 1: Detener Manteniendo los Datos (Recomendado)
```powershell
# Navegar al directorio
cd C:\Users\escob\Downloads\ControlAcceso-main\ControlAcceso-main

# Detener todos los servicios
docker-compose -f docker-compose-windows.yml down
```

**Esto:**
- ✅ Detiene todos los contenedores
- ✅ Mantiene todos los datos (usuarios, registros, configuraciones)
- ✅ La próxima vez que inicies, todo estará como lo dejaste

### Opción 2: Detener y Limpiar Todo
```powershell
# ⚠️ CUIDADO: Esto borra TODOS los datos
docker-compose -f docker-compose-windows.yml down -v
```

**Esto:**
- ❌ Detiene todos los contenedores
- ❌ **BORRA todos los datos** (base de datos, usuarios, registros)
- ⚠️ Solo usa esto si quieres empezar desde cero

---

## 🔄 Reiniciar la Aplicación

### Reiniciar Todo
```powershell
docker-compose -f docker-compose-windows.yml restart
```

### Reiniciar Solo un Servicio
```powershell
# Solo el backend
docker-compose -f docker-compose-windows.yml restart backend

# Solo el frontend
docker-compose -f docker-compose-windows.yml restart frontend

# Solo la base de datos
docker-compose -f docker-compose-windows.yml restart database
```

---

## 📊 Ver el Estado de la Aplicación

```powershell
# Ver qué servicios están corriendo
docker-compose -f docker-compose-windows.yml ps

# Ver logs en tiempo real
docker-compose -f docker-compose-windows.yml logs -f

# Ver logs de un servicio específico
docker-compose -f docker-compose-windows.yml logs -f backend
docker-compose -f docker-compose-windows.yml logs -f frontend
docker-compose -f docker-compose-windows.yml logs -f database
```

---

## 📝 Scripts de Acceso Rápido

### Crear un Script para Iniciar (iniciar-app.ps1)
```powershell
# Guardar esto como: iniciar-app.ps1

Write-Host "Iniciando ControlAcceso..." -ForegroundColor Cyan
cd C:\Users\escob\Downloads\ControlAcceso-main\ControlAcceso-main
docker-compose -f docker-compose-windows.yml up -d

Write-Host "`nEsperando 15 segundos a que los servicios inicien..." -ForegroundColor Yellow
Start-Sleep -Seconds 15

Write-Host "`n¡Aplicación lista!" -ForegroundColor Green
Write-Host "Accede en: http://localhost:3000" -ForegroundColor Cyan
Write-Host "Usuario: admin | Contraseña: admin123`n" -ForegroundColor Yellow

# Abrir el navegador automáticamente
Start-Process "http://localhost:3000"
```

### Crear un Script para Detener (detener-app.ps1)
```powershell
# Guardar esto como: detener-app.ps1

Write-Host "Deteniendo ControlAcceso..." -ForegroundColor Cyan
cd C:\Users\escob\Downloads\ControlAcceso-main\ControlAcceso-main
docker-compose -f docker-compose-windows.yml down

Write-Host "`n¡Aplicación detenida correctamente!" -ForegroundColor Green
Write-Host "Todos los datos han sido guardados.`n" -ForegroundColor Yellow
```

---

## 🎯 Flujo de Trabajo Típico

### Al Empezar tu Día:
1. **Asegúrate de que Docker Desktop esté corriendo** (ícono en la bandeja del sistema)
2. **Abre PowerShell**
3. **Ejecuta:**
   ```powershell
   cd C:\Users\escob\Downloads\ControlAcceso-main\ControlAcceso-main
   docker-compose -f docker-compose-windows.yml up -d
   ```
4. **Espera 15 segundos**
5. **Abre http://localhost:3000**
6. **Inicia sesión** (admin / admin123)

### Al Terminar tu Día:
1. **Cierra la aplicación en el navegador**
2. **Abre PowerShell**
3. **Ejecuta:**
   ```powershell
   cd C:\Users\escob\Downloads\ControlAcceso-main\ControlAcceso-main
   docker-compose -f docker-compose-windows.yml down
   ```
4. **Puedes cerrar Docker Desktop si quieres** (opcional)

---

## ⚡ Comandos Rápidos de Referencia

| Acción | Comando |
|--------|---------|
| **Iniciar** | `docker-compose -f docker-compose-windows.yml up -d` |
| **Detener** | `docker-compose -f docker-compose-windows.yml down` |
| **Reiniciar** | `docker-compose -f docker-compose-windows.yml restart` |
| **Ver Estado** | `docker-compose -f docker-compose-windows.yml ps` |
| **Ver Logs** | `docker-compose -f docker-compose-windows.yml logs -f` |
| **Actualizar** | `docker-compose -f docker-compose-windows.yml up -d --build` |

---

## 🐛 Solución de Problemas Comunes

### La aplicación no inicia
```powershell
# 1. Verificar que Docker esté corriendo
docker --version

# 2. Ver el estado
docker-compose -f docker-compose-windows.yml ps

# 3. Ver los logs para identificar errores
docker-compose -f docker-compose-windows.yml logs
```

### Error de puerto ocupado
```powershell
# Ver qué está usando los puertos
netstat -ano | findstr :3000
netstat -ano | findstr :3001
netstat -ano | findstr :5432

# Detener la aplicación y reiniciar
docker-compose -f docker-compose-windows.yml down
docker-compose -f docker-compose-windows.yml up -d
```

### Los contenedores están "corriendo" pero no responden
```powershell
# Reiniciar todos los servicios
docker-compose -f docker-compose-windows.yml restart

# O reiniciar completamente
docker-compose -f docker-compose-windows.yml down
docker-compose -f docker-compose-windows.yml up -d
```

---

## 💡 Consejos Importantes

1. **Docker Desktop debe estar corriendo siempre** antes de ejecutar comandos
2. **Usa siempre `docker-compose down`** antes de apagar tu computadora (guarda los datos correctamente)
3. **No uses `-v` al hacer `down`** a menos que quieras borrar todos los datos
4. **Espera 15 segundos** después de iniciar antes de acceder a la aplicación
5. **Los datos persisten** entre reinicios si usas `down` sin `-v`

---

## 📍 Accesos Directos

Puedes crear accesos directos en tu escritorio:

### Iniciar Aplicación:
- **Target:** `powershell.exe`
- **Arguments:** `-NoExit -Command "cd C:\Users\escob\Downloads\ControlAcceso-main\ControlAcceso-main; docker-compose -f docker-compose-windows.yml up -d; Start-Sleep 10; Start-Process 'http://localhost:3000'"`

### Detener Aplicación:
- **Target:** `powershell.exe`
- **Arguments:** `-NoExit -Command "cd C:\Users\escob\Downloads\ControlAcceso-main\ControlAcceso-main; docker-compose -f docker-compose-windows.yml down"`

---

## ✅ Checklist Rápido

**Antes de Iniciar:**
- [ ] Docker Desktop está corriendo
- [ ] PowerShell abierto
- [ ] Navegado al directorio correcto

**Para Iniciar:**
- [ ] Ejecutar `docker-compose -f docker-compose-windows.yml up -d`
- [ ] Esperar 15 segundos
- [ ] Abrir http://localhost:3000
- [ ] Login: admin / admin123

**Para Detener:**
- [ ] Ejecutar `docker-compose -f docker-compose-windows.yml down`
- [ ] Verificar que los contenedores se detuvieron

---

**¡Listo! Ahora sabes cómo usar ControlAcceso todos los días. 🎉**


