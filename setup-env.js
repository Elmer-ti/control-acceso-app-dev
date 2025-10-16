#!/usr/bin/env node

/**
 * Script para configurar variables de entorno de Supabase
 * Ejecutar: node setup-env.js
 */

const fs = require('fs');
const path = require('path');

const envContent = `# =====================================================
# VARIABLES DE ENTORNO - ControlAcceso V2
# =====================================================

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://dokosvvtuzfggidilycs.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjAxOTUzMDUsImV4cCI6MjA3NTc3MTMwNX0.ELoAjui0o1duXMLki4MpC4b774Em8vJMPFdx-zStMik
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s

# JWT
JWT_SECRET=cXxb1F+4Ws7fa7ZoOBCv4iw8Fo5L71MLXzWHylJUBQNBTtcS/kOw46WfHg55GFkKXOWrWjHCIQMXYvw/Jgy5YQ==
JWT_EXPIRES_IN=24h
`;

const envLocalPath = path.join(process.cwd(), '.env.local');

try {
  // Verificar si ya existe el archivo
  if (fs.existsSync(envLocalPath)) {
    console.log('⚠️  El archivo .env.local ya existe');
    console.log('¿Deseas sobrescribirlo? (y/N)');
    
    // En un entorno interactivo, podrías usar readline
    // Por simplicidad, asumimos que queremos sobrescribir
    console.log('Sobrescribiendo archivo existente...');
  }

  // Crear el archivo .env.local
  fs.writeFileSync(envLocalPath, envContent);
  
  console.log('✅ Archivo .env.local creado exitosamente');
  console.log('📋 Variables de entorno configuradas:');
  console.log('   - NEXT_PUBLIC_SUPABASE_URL');
  console.log('   - NEXT_PUBLIC_SUPABASE_ANON_KEY');
  console.log('   - SUPABASE_SERVICE_ROLE_KEY');
  console.log('   - JWT_SECRET');
  console.log('   - JWT_EXPIRES_IN');
  console.log('');
  console.log('🚀 Ahora puedes ejecutar: npm run dev');
  console.log('');
  console.log('📖 Para más información, revisa:');
  console.log('   - SINCRONIZACION_BIDIRECCIONAL.md');
  console.log('   - INSTRUCCIONES_SUPABASE.md');

} catch (error) {
  console.error('❌ Error creando archivo .env.local:', error.message);
  console.log('');
  console.log('🔧 Solución manual:');
  console.log('1. Crea un archivo llamado .env.local en la raíz del proyecto');
  console.log('2. Copia el contenido del archivo env.example');
  console.log('3. Reinicia el servidor de desarrollo');
}


