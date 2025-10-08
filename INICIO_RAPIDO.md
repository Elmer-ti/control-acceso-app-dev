# ⚡ Inicio Rápido - ControlAcceso

## 🎯 Comandos Esenciales

### ✅ INICIAR la aplicación
```powershell
cd C:\Users\escob\Downloads\ControlAcceso-main\ControlAcceso-main
docker-compose -f docker-compose-windows.yml up -d
```
**Espera 15 segundos y luego accede a:** http://localhost:3000

### ❌ DETENER la aplicación
```powershell
cd C:\Users\escob\Downloads\ControlAcceso-main\ControlAcceso-main
docker-compose -f docker-compose-windows.yml down
```

### 🔄 REINICIAR la aplicación
```powershell
cd C:\Users\escob\Downloads\ControlAcceso-main\ControlAcceso-main
docker-compose -f docker-compose-windows.yml restart
```

### 📊 VER ESTADO
```powershell
cd C:\Users\escob\Downloads\ControlAcceso-main\ControlAcceso-main
docker-compose -f docker-compose-windows.yml ps
```

---

## 🚀 Scripts Automatizados (MÁS FÁCIL)

### Opción 1: Usar los Scripts
Desde el directorio del proyecto, ejecuta:

```powershell
# Para INICIAR
.\iniciar-app.ps1

# Para DETENER
.\detener-app.ps1

# Para VER ESTADO
.\ver-estado.ps1
```

### Opción 2: Crear Accesos Directos en el Escritorio

#### Iniciar Aplicación:
1. Click derecho en el escritorio > Nuevo > Acceso directo
2. Ubicación: `powershell.exe -ExecutionPolicy Bypass -File "C:\Users\escob\Downloads\ControlAcceso-main\ControlAcceso-main\iniciar-app.ps1"`
3. Nombre: `Iniciar ControlAcceso`

#### Detener Aplicación:
1. Click derecho en el escritorio > Nuevo > Acceso directo
2. Ubicación: `powershell.exe -ExecutionPolicy Bypass -File "C:\Users\escob\Downloads\ControlAcceso-main\ControlAcceso-main\detener-app.ps1"`
3. Nombre: `Detener ControlAcceso`

---

## 🔑 Credenciales de Acceso

```
URL:        http://localhost:3000
Usuario:    admin
Contraseña: admin123
```

---

## 📋 Checklist Diario

### Al Empezar:
- [ ] Docker Desktop está abierto y corriendo (ícono verde)
- [ ] Ejecutar: `.\iniciar-app.ps1` o el comando de inicio
- [ ] Esperar 15 segundos
- [ ] Abrir http://localhost:3000
- [ ] Iniciar sesión

### Al Terminar:
- [ ] Cerrar la aplicación en el navegador
- [ ] Ejecutar: `.\detener-app.ps1` o el comando de detención
- [ ] (Opcional) Cerrar Docker Desktop

---

## 🆘 Solución de Problemas Rápida

### No puedo ejecutar los scripts .ps1
```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

### La aplicación no inicia
```powershell
# 1. Verificar Docker
docker --version

# 2. Ver logs
docker-compose -f docker-compose-windows.yml logs

# 3. Reiniciar todo
docker-compose -f docker-compose-windows.yml down
docker-compose -f docker-compose-windows.yml up -d
```

### Error "puerto ocupado"
```powershell
# Detener y reiniciar
docker-compose -f docker-compose-windows.yml down
docker-compose -f docker-compose-windows.yml up -d
```

---

## 📚 Documentación Completa

- **GUIA_USO_DIARIO.md** - Guía detallada de uso diario
- **DESPLIEGUE_WINDOWS.md** - Guía completa de despliegue
- **DESPLIEGUE_EXITOSO.md** - Resumen del despliegue realizado

---

## ⚡ Atajos de Teclado

| Acción | Atajo |
|--------|-------|
| Crear acceso directo | `Win + D` (va al escritorio) |
| Abrir PowerShell | `Win + X` → `A` |
| Copiar en terminal | `Ctrl + C` |
| Pegar en terminal | `Click derecho` |

---

**¡Listo! Ahora tienes todo lo necesario para usar ControlAcceso. 🎉**


