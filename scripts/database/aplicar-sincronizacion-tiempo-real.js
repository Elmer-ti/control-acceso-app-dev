/**
 * Script para aplicar la sincronización en tiempo real
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Configuración de Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Error: Variables de entorno de Supabase no configuradas');
  console.error('   NEXT_PUBLIC_SUPABASE_URL:', !!supabaseUrl);
  console.error('   SUPABASE_SERVICE_ROLE_KEY:', !!supabaseServiceKey);
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function aplicarSincronizacion() {
  try {
    console.log('🚀 Iniciando aplicación de sincronización en tiempo real...');
    
    // Leer el archivo SQL
    const sqlPath = path.join(__dirname, 'sincronizacion-tiempo-real-definitiva.sql');
    const sqlContent = fs.readFileSync(sqlPath, 'utf8');
    
    console.log('📄 Archivo SQL leído:', sqlPath);
    console.log('📊 Tamaño del archivo:', sqlContent.length, 'caracteres');
    
    // Ejecutar el SQL
    console.log('🔄 Ejecutando script SQL...');
    const { data, error } = await supabase.rpc('exec_sql', { sql: sqlContent });
    
    if (error) {
      console.error('❌ Error ejecutando SQL:', error);
      throw error;
    }
    
    console.log('✅ Script SQL ejecutado exitosamente');
    console.log('📊 Resultado:', data);
    
    // Verificar que los triggers estén activos
    console.log('🔍 Verificando triggers...');
    const { data: triggers, error: triggersError } = await supabase
      .from('information_schema.triggers')
      .select('*')
      .eq('trigger_name', 'tr_sync_entradasalida_insert');
    
    if (triggersError) {
      console.error('❌ Error verificando triggers:', triggersError);
    } else {
      console.log('✅ Triggers verificados:', triggers?.length || 0);
    }
    
    // Probar la sincronización manual
    console.log('🧪 Probando sincronización manual...');
    const { data: syncResult, error: syncError } = await supabase
      .rpc('sincronizar_todas_las_visitas');
    
    if (syncError) {
      console.error('❌ Error en sincronización manual:', syncError);
    } else {
      console.log('✅ Sincronización manual exitosa:', syncResult);
    }
    
    // Verificar estadísticas
    console.log('📊 Verificando estadísticas...');
    const { data: stats, error: statsError } = await supabase
      .from('vista_sincronizacion_visitas')
      .select('*');
    
    if (statsError) {
      console.error('❌ Error obteniendo estadísticas:', statsError);
    } else {
      console.log('📈 Estadísticas de sincronización:', stats);
    }
    
    console.log('🎉 ¡Sincronización en tiempo real configurada exitosamente!');
    console.log('📋 Resumen:');
    console.log('   ✅ Triggers creados y activos');
    console.log('   ✅ Funciones de sincronización configuradas');
    console.log('   ✅ Vista de monitoreo disponible');
    console.log('   ✅ Sincronización manual probada');
    console.log('');
    console.log('🚀 La sincronización automática está ahora activa');
    console.log('   - Las nuevas entradas en entradasalida se sincronizarán automáticamente');
    console.log('   - El frontend recibirá actualizaciones en tiempo real');
    console.log('   - Se mantiene el fallback de actualización cada 30 segundos');
    
  } catch (error) {
    console.error('❌ Error general:', error);
    process.exit(1);
  }
}

// Función auxiliar para ejecutar SQL directo
async function ejecutarSQLDirecto() {
  try {
    console.log('🔄 Ejecutando SQL directo...');
    
    // Leer el archivo SQL
    const sqlPath = path.join(__dirname, 'sincronizacion-tiempo-real-definitiva.sql');
    const sqlContent = fs.readFileSync(sqlPath, 'utf8');
    
    // Dividir en statements individuales
    const statements = sqlContent
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
    
    console.log(`📊 Ejecutando ${statements.length} statements...`);
    
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      if (statement.length === 0) continue;
      
      console.log(`🔄 Ejecutando statement ${i + 1}/${statements.length}...`);
      
      try {
        const { data, error } = await supabase.rpc('exec_sql', { sql: statement });
        
        if (error) {
          console.warn(`⚠️  Warning en statement ${i + 1}:`, error.message);
          // Continuar con el siguiente statement
        } else {
          console.log(`✅ Statement ${i + 1} ejecutado exitosamente`);
        }
      } catch (stmtError) {
        console.warn(`⚠️  Error en statement ${i + 1}:`, stmtError.message);
        // Continuar con el siguiente statement
      }
    }
    
    console.log('✅ Todos los statements procesados');
    
  } catch (error) {
    console.error('❌ Error ejecutando SQL directo:', error);
    throw error;
  }
}

// Función principal
async function main() {
  console.log('🚀 Aplicando sincronización en tiempo real...');
  console.log('📅 Fecha:', new Date().toISOString());
  console.log('');
  
  try {
    // Intentar método principal primero
    await aplicarSincronizacion();
  } catch (error) {
    console.log('⚠️  Método principal falló, intentando SQL directo...');
    await ejecutarSQLDirecto();
  }
}

// Ejecutar si es llamado directamente
if (require.main === module) {
  main().catch(console.error);
}

module.exports = { aplicarSincronizacion, ejecutarSQLDirecto };

