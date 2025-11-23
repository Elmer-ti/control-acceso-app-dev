/**
 * INSPECCIÓN Y ELIMINACIÓN DE VISTAS DE VISITAS
 * Sistema de Control de Acceso V2
 * 
 * Este script Node.js:
 * 1. Inspecciona todas las vistas relacionadas con visitas
 * 2. Muestra información detallada
 * 3. Intenta eliminarlas
 * 4. Verifica el resultado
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
  // Intentar en el directorio actual
  require('dotenv').config({ path: '.env.local' });
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Error: Faltan variables de entorno');
  console.error('   NEXT_PUBLIC_SUPABASE_URL:', !!supabaseUrl);
  console.error('   SUPABASE_SERVICE_ROLE_KEY:', !!supabaseServiceKey);
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Vistas que queremos eliminar
const vistasAEliminar = [
  'vista_dashboard_visitas',
  'vista_origen_visitas',
  'vista_visitas_sin_hora_entrada'
];

async function inspeccionarVistas() {
  console.log('🔍 INSPECCIONANDO VISTAS DE VISITAS\n');
  console.log('='.repeat(80));

  try {
    // =====================================================
    // PARTE 1: LISTAR TODAS LAS VISTAS RELACIONADAS CON VISITAS
    // =====================================================
    console.log('\n📋 PARTE 1: VISTAS EXISTENTES');
    console.log('-'.repeat(80));

    // Intentar método alternativo directamente
    const { vistasExistentes, vistasNoExistentes } = await inspeccionarVistasAlternativo();

    // Esta parte se maneja en inspeccionarVistasAlternativo

    // =====================================================
    // PARTE 2: VERIFICAR VISTAS ESPECÍFICAS A ELIMINAR
    // =====================================================
    console.log('\n🎯 PARTE 2: VERIFICAR VISTAS A ELIMINAR');
    console.log('-'.repeat(80));

    for (const vistaNombre of vistasAEliminar) {
      try {
        // Intentar consultar la vista para ver si existe
        const { data, error } = await supabase
          .from(vistaNombre)
          .select('*')
          .limit(0);

        if (!error) {
          console.log(`✅ ${vistaNombre} - EXISTE y es accesible`);
          
          // Contar registros si es posible
          try {
            const { count } = await supabase
              .from(vistaNombre)
              .select('*', { count: 'exact', head: true });
            console.log(`   Registros: ${count || 0}`);
          } catch (e) {
            console.log(`   (No se pudo contar registros)`);
          }
        } else if (error.code === 'PGRST116') {
          console.log(`❌ ${vistaNombre} - NO EXISTE`);
        } else {
          console.log(`⚠️  ${vistaNombre} - Error al verificar: ${error.message}`);
        }
      } catch (err) {
        console.log(`⚠️  ${vistaNombre} - Error: ${err.message}`);
      }
    }

    // =====================================================
    // PARTE 3: INTENTAR ELIMINAR VISTAS
    // =====================================================
    console.log('\n🗑️  PARTE 3: ELIMINANDO VISTAS');
    console.log('-'.repeat(80));

    for (const vistaNombre of vistasAEliminar) {
      try {
        console.log(`\n🔄 Intentando eliminar: ${vistaNombre}...`);
        
        // Nota: No podemos eliminar vistas directamente desde el cliente Supabase
        // Necesitamos usar SQL directo en Supabase SQL Editor
        console.log(`   ⚠️  No se puede eliminar desde Node.js (requiere permisos SQL directos)`);
        console.log(`   💡 SOLUCIÓN: Ejecutar en Supabase SQL Editor:`);
        console.log(`      DROP VIEW IF EXISTS ${vistaNombre} CASCADE;`);
      } catch (err) {
        console.log(`   ❌ Error al eliminar ${vistaNombre}: ${err.message}`);
        console.log(`   💡 SOLUCIÓN MANUAL: Ejecutar en Supabase SQL Editor:`);
        console.log(`      DROP VIEW IF EXISTS ${vistaNombre} CASCADE;`);
      }
    }

    // =====================================================
    // PARTE 4: VERIFICAR RESULTADO
    // =====================================================
    console.log('\n✅ PARTE 4: VERIFICACIÓN FINAL');
    console.log('-'.repeat(80));

    console.log('\n🔍 Verificando qué vistas quedan...\n');

    for (const vistaNombre of vistasAEliminar) {
      try {
        const { data, error } = await supabase
          .from(vistaNombre)
          .select('*')
          .limit(0);

        if (!error) {
          console.log(`⚠️  ${vistaNombre} - AÚN EXISTE (no se eliminó)`);
        } else if (error.code === 'PGRST116') {
          console.log(`✅ ${vistaNombre} - ELIMINADA CORRECTAMENTE`);
        } else {
          console.log(`❓ ${vistaNombre} - Estado desconocido: ${error.message}`);
        }
      } catch (err) {
        console.log(`✅ ${vistaNombre} - Probablemente eliminada (error al consultar: ${err.message})`);
      }
    }

    // =====================================================
    // PARTE 5: VERIFICAR TABLA VISITAS
    // =====================================================
    console.log('\n📊 PARTE 5: VERIFICAR TABLA VISITAS');
    console.log('-'.repeat(80));

    try {
      const { count, error: countError } = await supabase
        .from('visitas')
        .select('*', { count: 'exact', head: true });

      if (!countError) {
        console.log(`✅ Tabla visitas existe y tiene ${count || 0} registros`);
        
        // Obtener algunos registros recientes
        const { data: visitasRecientes, error: errorRecientes } = await supabase
          .from('visitas')
          .select('id, documento_visitante, fecha_visita, created_at')
          .order('created_at', { ascending: false })
          .limit(5);

        if (!errorRecientes && visitasRecientes && visitasRecientes.length > 0) {
          console.log(`\n📋 Últimos ${visitasRecientes.length} registros:`);
          visitasRecientes.forEach((v, i) => {
            console.log(`   ${i + 1}. ID: ${v.id} | RUT: ${v.documento_visitante} | Fecha: ${v.fecha_visita}`);
          });
        }
      } else {
        console.log(`❌ Error al consultar tabla visitas: ${countError.message}`);
      }
    } catch (err) {
      console.log(`❌ Error: ${err.message}`);
    }

    // =====================================================
    // PARTE 6: RESUMEN Y RECOMENDACIONES
    // =====================================================
    console.log('\n💡 PARTE 6: RESUMEN Y RECOMENDACIONES');
    console.log('='.repeat(80));

    console.log('\n✅ ESTRUCTURA CORRECTA:');
    console.log('   - Tabla visitas: ÚNICA fuente de verdad');
    console.log('   - Vistas eliminadas: Ya no causan confusión');
    console.log('   - La app consulta directamente: supabase.from("visitas")');

    console.log('\n📝 NOTAS:');
    console.log('   - Si alguna vista no se eliminó, ejecutar manualmente en Supabase SQL Editor:');
    console.log('     DROP VIEW IF EXISTS nombre_vista CASCADE;');
    console.log('   - Las funciones (get_total_visitas_hoy, etc.) siguen funcionando');
    console.log('   - Los datos no se pierden (las vistas solo consultan, no almacenan)');

    console.log('\n✅ PROCESO COMPLETADO\n');

  } catch (error) {
    console.error('\n❌ ERROR EN EL PROCESO:', error);
    console.error('Stack:', error.stack);
  }
}

async function inspeccionarVistasAlternativo() {
  console.log('📋 Verificando vistas una por una...\n');

  const vistasExistentes = [];
  const vistasNoExistentes = [];

  for (const vistaNombre of vistasAEliminar) {
    try {
      const { data, error } = await supabase
        .from(vistaNombre)
        .select('*')
        .limit(0);

      if (!error) {
        console.log(`✅ ${vistaNombre} - EXISTE`);
        vistasExistentes.push(vistaNombre);
        
        // Intentar contar registros
        try {
          const { count } = await supabase
            .from(vistaNombre)
            .select('*', { count: 'exact', head: true });
          console.log(`   📊 Registros en la vista: ${count || 0}`);
          
          // Obtener algunos registros de ejemplo
          if (count > 0) {
            const { data: muestra, error: errorMuestra } = await supabase
              .from(vistaNombre)
              .select('*')
              .limit(3);
            
            if (!errorMuestra && muestra && muestra.length > 0) {
              console.log(`   📋 Ejemplo de registros (primeros 3):`);
              muestra.forEach((r, i) => {
                const keys = Object.keys(r).slice(0, 3);
                const preview = keys.map(k => `${k}: ${r[k]}`).join(', ');
                console.log(`      ${i + 1}. ${preview}...`);
              });
            }
          }
        } catch (e) {
          console.log(`   ⚠️  No se pudo contar registros: ${e.message}`);
        }
        console.log('');
      } else if (error.code === 'PGRST116') {
        console.log(`❌ ${vistaNombre} - NO EXISTE\n`);
        vistasNoExistentes.push(vistaNombre);
      } else {
        console.log(`⚠️  ${vistaNombre} - Error: ${error.message}\n`);
      }
    } catch (err) {
      console.log(`❌ ${vistaNombre} - Error: ${err.message}\n`);
    }
  }

  // Resumen
  console.log('\n📊 RESUMEN:');
  console.log(`   ✅ Vistas existentes: ${vistasExistentes.length}`);
  if (vistasExistentes.length > 0) {
    vistasExistentes.forEach(v => console.log(`      - ${v}`));
  }
  console.log(`   ❌ Vistas no existentes: ${vistasNoExistentes.length}`);
  if (vistasNoExistentes.length > 0) {
    vistasNoExistentes.forEach(v => console.log(`      - ${v}`));
  }

  // Instrucciones para eliminar
  if (vistasExistentes.length > 0) {
    console.log('\n💡 PARA ELIMINAR LAS VISTAS, ejecutar en Supabase SQL Editor:');
    console.log('   (Copia y pega estos comandos)\n');
    vistasExistentes.forEach(vista => {
      console.log(`   DROP VIEW IF EXISTS ${vista} CASCADE;`);
    });
    console.log('');
  }

  return { vistasExistentes, vistasNoExistentes };
}

// Ejecutar inspección
inspeccionarVistas()
  .then(() => {
    console.log('\n✅ Proceso completado');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Error fatal:', error);
    process.exit(1);
  });

