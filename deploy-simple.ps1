# deploy-simple.ps1
# Script simple de despliegue sin interactividad

Write-Host "Iniciando despliegue de ControlAcceso..." -ForegroundColor Cyan

# Verificar Docker
Write-Host "`nVerificando Docker..."
docker --version
if ($LASTEXITCODE -ne 0) {
    Write-Host "Error: Docker no está instalado" -ForegroundColor Red
    exit 1
}

# Verificar que Docker esté corriendo
Write-Host "`nVerificando que Docker esté corriendo..."
docker ps 2>&1 | Out-Null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Error: Docker no está corriendo. Inicia Docker Desktop" -ForegroundColor Red
    exit 1
}

# Crear archivo .env si no existe
if (-not (Test-Path ".env")) {
    Write-Host "`nCreando archivo .env..."
    Copy-Item "env.example" ".env"
}

# Detener contenedores existentes
Write-Host "`nDeteniendo contenedores existentes..."
docker-compose -f docker-compose-windows.yml down 2>&1 | Out-Null

# Construir imágenes
Write-Host "`nConstruyendo imágenes (esto tomará varios minutos)..."
docker-compose -f docker-compose-windows.yml build

if ($LASTEXITCODE -ne 0) {
    Write-Host "`nError al construir las imágenes" -ForegroundColor Red
    exit 1
}

# Iniciar servicios en segundo plano
Write-Host "`nIniciando servicios..."
docker-compose -f docker-compose-windows.yml up -d

if ($LASTEXITCODE -ne 0) {
    Write-Host "`nError al iniciar los servicios" -ForegroundColor Red
    exit 1
}

Write-Host "`n========================================" -ForegroundColor Green
Write-Host "¡Despliegue completado!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host "`nEsperando a que los servicios estén listos (60 segundos)..."
Write-Host "Puedes verificar el estado con: docker-compose -f docker-compose-windows.yml ps"
Write-Host "`nAccede a:"
Write-Host "  Frontend: http://localhost:3000" -ForegroundColor Cyan
Write-Host "  Backend: http://localhost:3001" -ForegroundColor Cyan
Write-Host "`nCredenciales:"
Write-Host "  Usuario: admin" -ForegroundColor Yellow
Write-Host "  Contraseña: admin123" -ForegroundColor Yellow


