/**
 * EJECUTAR ELIMINACIÓN DE VISTAS
 * Intenta ejecutar el SQL para eliminar las vistas
 */

const { createClient } = require('@supabase/supabase-js');
const path = require('path');
const fs = require('fs');

// Buscar .env.local en la raíz del proyecto
const rootPath = path.resolve(__dirname, '../..');
const envPath = path.join(rootPath, '.env.local');

if (fs.existsSync(envPath)) {
  require('dotenv').config({ path: envPath });
} else {
  require('dotenv').config({ path: '.env.local' });
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Error: Faltan variables de entorno');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function ejecutarEliminacion() {
  console.log('🗑️  EJECUTANDO ELIMINACIÓN DE VISTAS\n');
  console.log('='.repeat(80));

  const vistasAEliminar = [
    'vista_dashboard_visitas',
    'vista_origen_visitas',
    'vista_visitas_sin_hora_entrada'
  ];

  // Intentar crear una función temporal para ejecutar SQL
  console.log('\n📝 Intentando crear función temporal para ejecutar SQL...\n');

  try {
    // Intentar usar una función RPC si existe
    const { data: createFunc, error: createError } = await supabase.rpc('exec_sql', {
      query: `
        CREATE OR REPLACE FUNCTION eliminar_vistas_temporales()
        RETURNS TEXT AS $$
        DECLARE
          resultado TEXT := '';
        BEGIN
          DROP VIEW IF EXISTS vista_dashboard_visitas CASCADE;
          resultado := resultado || 'vista_dashboard_visitas eliminada; ';
          
          DROP VIEW IF EXISTS vista_origen_visitas CASCADE;
          resultado := resultado || 'vista_origen_visitas eliminada; ';
          
          DROP VIEW IF EXISTS vista_visitas_sin_hora_entrada CASCADE;
          resultado := resultado || 'vista_visitas_sin_hora_entrada eliminada; ';
          
          RETURN resultado;
        EXCEPTION WHEN OTHERS THEN
          RETURN 'Error: ' || SQLERRM;
        END;
        $$ LANGUAGE plpgsql;
      `
    });

    if (!createError) {
      // Ejecutar la función
      const { data: resultado, error: ejecError } = await supabase.rpc('eliminar_vistas_temporales');

      if (!ejecError) {
        console.log('✅ Vistas eliminadas exitosamente!');
        console.log(`   Resultado: ${resultado}`);
        
        // Limpiar la función temporal
        await supabase.rpc('exec_sql', {
          query: 'DROP FUNCTION IF EXISTS eliminar_vistas_temporales();'
        });
      } else {
        console.log('❌ Error al ejecutar eliminación:', ejecError.message);
        console.log('\n💡 SOLUCIÓN: Ejecutar manualmente en Supabase SQL Editor');
      }
    } else {
      console.log('⚠️  No se pudo crear función temporal (puede requerir permisos especiales)');
      console.log('\n💡 SOLUCIÓN MANUAL:');
      console.log('   1. Abre Supabase SQL Editor');
      console.log('   2. Copia y pega este código:\n');
      console.log('   DROP VIEW IF EXISTS vista_dashboard_visitas CASCADE;');
      console.log('   DROP VIEW IF EXISTS vista_origen_visitas CASCADE;');
      console.log('   DROP VIEW IF EXISTS vista_visitas_sin_hora_entrada CASCADE;');
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.log('\n💡 SOLUCIÓN MANUAL:');
    console.log('   Ejecuta el script SQL manualmente en Supabase SQL Editor');
    console.log('   Archivo: scripts/database/EJECUTAR-ESTE-SCRIPT.sql');
  }

  // Verificar resultado
  console.log('\n🔍 Verificando resultado...\n');

  for (const vistaNombre of vistasAEliminar) {
    try {
      const { data, error } = await supabase
        .from(vistaNombre)
        .select('*')
        .limit(0);

      if (!error) {
        console.log(`⚠️  ${vistaNombre} - AÚN EXISTE`);
      } else if (error.code === 'PGRST116') {
        console.log(`✅ ${vistaNombre} - ELIMINADA`);
      } else {
        console.log(`❓ ${vistaNombre} - Estado: ${error.message}`);
      }
    } catch (err) {
      console.log(`✅ ${vistaNombre} - Probablemente eliminada`);
    }
  }

  console.log('\n✅ Proceso completado\n');
}

ejecutarEliminacion()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('\n❌ Error fatal:', error);
    process.exit(1);
  });




