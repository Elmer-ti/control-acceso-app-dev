#!/bin/bash

# Script para reemplazar console.log con logger en archivos restantes
# Uso: bash scripts/replace-console-logs.sh

echo "🔍 Buscando console.log en archivos de API..."

# Contar archivos con console.log
count=$(grep -r "console\.log\|console\.error\|console\.warn" app/api --include="*.ts" | wc -l)
echo "📊 Encontrados $count usos de console en app/api"

echo ""
echo "⚠️  IMPORTANTE:"
echo "Este es un proceso manual. Revisa cada archivo y:"
echo ""
echo "1. Importar logger:"
echo "   import logger, { loggers } from '@/app/lib/logger';"
echo ""
echo "2. Reemplazar:"
echo "   console.log('mensaje') → logger.info('mensaje')"
echo "   console.error('error') → logger.error('error')"
echo "   console.warn('warning') → logger.warn('warning')"
echo "   console.debug('debug') → logger.debug('debug')"
echo ""
echo "3. Para logs contextuales:"
echo "   loggers.auth('mensaje', { data })"
echo "   loggers.api('mensaje', { data })"
echo "   loggers.security('mensaje', { data })"
echo ""
echo "📝 Archivos con console.*:"
grep -r "console\.log\|console\.error\|console\.warn" app/api --include="*.ts" -l | head -20

echo ""
echo "✅ Los archivos más críticos ya están migrados:"
echo "   - app/api/auth/login/route.ts ✅"
echo ""
echo "🔧 Para reemplazar masivamente (con cuidado):"
echo "   Usa tu editor (VS Code) con búsqueda y reemplazo global"
echo "   Ctrl+Shift+H → Buscar: console.log → Reemplazar: logger.info"

