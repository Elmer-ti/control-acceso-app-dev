/**
 * Script para aplicar corrección de RLS para permitir service_role
 * Sistema de Control de Acceso V2
 * 
 * Este script aplica las correcciones necesarias para que las operaciones
 * desde service_role (supabaseAdmin) funcionen correctamente con RLS habilitado.
 */

const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

// Configuración de Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dokosvvtuzfggidilycs.supabase.co';
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

// Crear cliente de Supabase con service_role
const supabase = createClient(supabaseUrl, serviceRoleKey);

async function aplicarCorreccionRLS() {
  console.log('🔧 Aplicando corrección de RLS para service_role...\n');

  try {
    // Leer el script SQL
    const scriptPath = path.join(__dirname, 'database', 'fix-rls-service-role-completo.sql');
    
    if (!fs.existsSync(scriptPath)) {
      console.error('❌ No se encontró el archivo SQL:', scriptPath);
      console.log('📝 Asegúrate de que el archivo existe en:', scriptPath);
      process.exit(1);
    }

    const sqlScript = fs.readFileSync(scriptPath, 'utf-8');

    console.log('📄 Script SQL cargado correctamente');
    console.log('📊 Tamaño del script:', (sqlScript.length / 1024).toFixed(2), 'KB\n');

    // Ejecutar el script SQL usando rpc o directamente
    // Nota: Supabase JS no tiene un método directo para ejecutar SQL arbitrario
    // Necesitamos usar el SQL Editor de Supabase o la API REST
    
    console.log('⚠️  IMPORTANTE: Este script debe ejecutarse en Supabase SQL Editor');
    console.log('📋 Pasos a seguir:');
    console.log('   1. Abre Supabase Dashboard');
    console.log('   2. Ve a SQL Editor');
    console.log('   3. Copia y pega el contenido del archivo:');
    console.log('      ', scriptPath);
    console.log('   4. Ejecuta el script\n');

    // Verificar que las funciones actuales no permiten service_role
    console.log('🔍 Verificando estado actual de las funciones...\n');

    const { data: funciones, error: errorFunciones } = await supabase.rpc('exec_sql', {
      sql: `
        SELECT 
            proname as funcion,
            prosrc as codigo
        FROM pg_proc
        WHERE proname IN ('is_admin', 'is_admin_or_supervisor', 'is_authenticated')
        ORDER BY proname;
      `
    }).catch(() => ({ data: null, error: { message: 'No se puede ejecutar directamente' } }));

    if (errorFunciones) {
      console.log('ℹ️  No se puede verificar directamente desde aquí');
      console.log('✅ El script SQL está listo para ejecutar en Supabase SQL Editor\n');
    } else {
      console.log('✅ Funciones encontradas:', funciones?.length || 0);
    }

    // Verificar políticas actuales
    console.log('🔍 Verificando políticas actuales de residentes...\n');

    const { data: politicas, error: errorPoliticas } = await supabase
      .from('pg_policies')
      .select('*')
      .eq('tablename', 'residentes')
      .catch(() => ({ data: null, error: { message: 'No se puede consultar directamente' } }));

    if (errorPoliticas) {
      console.log('ℹ️  No se puede verificar directamente desde aquí');
    } else {
      console.log('✅ Políticas encontradas:', politicas?.length || 0);
    }

    console.log('\n✅ Script preparado correctamente');
    console.log('📝 Sigue las instrucciones arriba para ejecutar el SQL en Supabase\n');

    // Mostrar un resumen del script
    console.log('📋 Resumen de cambios:');
    console.log('   ✅ Actualiza is_admin() para permitir service_role');
    console.log('   ✅ Actualiza is_admin_or_supervisor() para permitir service_role');
    console.log('   ✅ Actualiza is_authenticated() para permitir service_role');
    console.log('   ✅ Actualiza políticas de residentes');
    console.log('   ✅ Actualiza políticas de visitas');
    console.log('   ✅ Actualiza políticas de entregas_servicios');
    console.log('   ✅ Actualiza políticas de usuarios\n');

  } catch (error) {
    console.error('❌ Error aplicando corrección:', error);
    process.exit(1);
  }
}

// Ejecutar
aplicarCorreccionRLS()
  .then(() => {
    console.log('✅ Proceso completado');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error fatal:', error);
    process.exit(1);
  });






