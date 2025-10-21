/**
 * Script para verificar que todos los registros de entregas tengan iconos apropiados
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración de Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function verificarIconosEntregas() {
  console.log('🔍 Verificando iconos en todas las filas de entregas...\n');

  try {
    // PASO 1: Obtener todas las entregas
    console.log('📊 PASO 1: Obteniendo todas las entregas...');
    const { data: entregas, error: errorEntregas } = await supabase
      .from('entregas_servicios')
      .select('id, nombre_completo, documento, estado, created_at')
      .order('created_at', { ascending: false });

    if (errorEntregas) {
      console.error('❌ Error obteniendo entregas:', errorEntregas);
      return;
    }

    console.log(`✅ Total de entregas: ${entregas?.length || 0}`);

    // PASO 2: Verificar cada entrega
    console.log('\n📊 PASO 2: Verificando iconos por entrega...');
    
    let entregasSinId = 0;
    let entregasActivas = 0;
    let entregasCompletadas = 0;
    let entregasCanceladas = 0;
    let entregasConEstadoInvalido = 0;

    entregas?.forEach((entrega, index) => {
      console.log(`\n${index + 1}. ID: ${entrega.id || 'SIN ID'}, Nombre: ${entrega.nombre_completo}, Estado: ${entrega.estado}`);
      
      // Verificar si tiene ID
      if (!entrega.id) {
        entregasSinId++;
        console.log('   ⚠️  PROBLEMA: Sin ID - botón Editar estará deshabilitado');
      }

      // Verificar estado y iconos correspondientes
      switch (entrega.estado) {
        case 'activa':
          entregasActivas++;
          console.log('   ✅ Iconos: Editar + Registrar Salida');
          break;
        case 'completada':
          entregasCompletadas++;
          console.log('   ✅ Iconos: Editar + Completada (deshabilitado)');
          break;
        case 'cancelada':
          entregasCanceladas++;
          console.log('   ✅ Iconos: Editar + Cancelada (deshabilitado)');
          break;
        default:
          entregasConEstadoInvalido++;
          console.log(`   ❌ PROBLEMA: Estado inválido "${entrega.estado}" - solo mostrará Editar`);
      }
    });

    // PASO 3: Estadísticas de problemas
    console.log('\n📊 PASO 3: Resumen de problemas encontrados...');
    console.log(`   • Entregas sin ID: ${entregasSinId}`);
    console.log(`   • Entregas con estado inválido: ${entregasConEstadoInvalido}`);
    console.log(`   • Entregas activas: ${entregasActivas}`);
    console.log(`   • Entregas completadas: ${entregasCompletadas}`);
    console.log(`   • Entregas canceladas: ${entregasCanceladas}`);

    // PASO 4: Verificar entregas sincronizadas
    console.log('\n📊 PASO 4: Verificando entregas sincronizadas...');
    const { data: entregasSincronizadas, error: errorSincronizadas } = await supabase
      .from('entregas_servicios')
      .select('id, nombre_completo, documento, estado, observaciones')
      .eq('nombre_completo', 'Visitante')
      .eq('observaciones', 'Sincronizado desde entradasalida');

    if (errorSincronizadas) {
      console.error('❌ Error obteniendo entregas sincronizadas:', errorSincronizadas);
    } else {
      console.log(`✅ Entregas sincronizadas: ${entregasSincronizadas?.length || 0}`);
      if (entregasSincronizadas?.length > 0) {
        console.log('📋 Entregas sincronizadas:');
        entregasSincronizadas.forEach((entrega, index) => {
          console.log(`   ${index + 1}. ID: ${entrega.id || 'SIN ID'}, Documento: ${entrega.documento}, Estado: ${entrega.estado}`);
        });
      }
    }

    // PASO 5: Recomendaciones
    console.log('\n💡 RECOMENDACIONES:');
    
    if (entregasSinId > 0) {
      console.log('   ⚠️  Hay entregas sin ID - verificar sincronización');
    }
    
    if (entregasConEstadoInvalido > 0) {
      console.log('   ⚠️  Hay entregas con estados inválidos - corregir en la base de datos');
    }

    if (entregasSinId === 0 && entregasConEstadoInvalido === 0) {
      console.log('   ✅ Todas las entregas tienen ID y estado válido');
      console.log('   ✅ Todos los iconos deberían mostrarse correctamente');
    }

    console.log('\n✅ Verificación de iconos completada');

  } catch (error) {
    console.error('❌ Error durante la verificación:', error);
  }
}

// Ejecutar la verificación
verificarIconosEntregas();
