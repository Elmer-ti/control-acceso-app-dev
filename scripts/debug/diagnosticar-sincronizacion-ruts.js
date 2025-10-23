/**
 * Script para diagnosticar por qué solo se cargan 2 RUTs de los 15 en entradasalida
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración de Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://tu-proyecto.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'tu-service-role-key';

const supabase = createClient(supabaseUrl, supabaseKey);

async function diagnosticarSincronizacionRuts() {
  console.log('🔍 Diagnosticando sincronización de RUTs...\n');

  try {
    // PASO 1: Verificar todos los RUTs en entradasalida
    console.log('📊 PASO 1: Verificando todos los RUTs en entradasalida...');
    const { data: entradasalida, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('id, rut, fecha, i_o, created_at')
      .order('created_at', { ascending: false });

    if (errorEntradasalida) {
      console.error('❌ Error obteniendo datos de entradasalida:', errorEntradasalida);
      return;
    }

    console.log(`✅ Total de registros en entradasalida: ${entradasalida?.length || 0}`);
    
    if (entradasalida?.length > 0) {
      console.log('📋 Primeros 10 registros de entradasalida:');
      entradasalida.slice(0, 10).forEach((registro, index) => {
        console.log(`   ${index + 1}. ID: ${registro.id}, RUT: "${registro.rut}", Fecha: ${registro.fecha}, I/O: ${registro.i_o}`);
      });
    }

    // PASO 2: Analizar RUTs únicos
    console.log('\n📊 PASO 2: Analizando RUTs únicos...');
    const rutsUnicos = [...new Set(entradasalida?.map(e => e.rut).filter(rut => rut && rut.trim() !== '') || [])];
    console.log(`✅ RUTs únicos encontrados: ${rutsUnicos.length}`);
    console.log('📋 RUTs únicos:', rutsUnicos);

    // PASO 3: Verificar RUTs nulos o vacíos
    console.log('\n📊 PASO 3: Verificando RUTs nulos o vacíos...');
    const rutsNulos = entradasalida?.filter(e => !e.rut || e.rut.trim() === '') || [];
    console.log(`⚠️  Registros con RUT nulo o vacío: ${rutsNulos.length}`);
    if (rutsNulos.length > 0) {
      console.log('📋 Registros problemáticos:');
      rutsNulos.slice(0, 5).forEach((registro, index) => {
        console.log(`   ${index + 1}. ID: ${registro.id}, RUT: "${registro.rut}", Fecha: ${registro.fecha}`);
      });
    }

    // PASO 4: Verificar residentes existentes
    console.log('\n📊 PASO 4: Verificando residentes existentes...');
    const { data: residentesExistentes, error: errorResidentes } = await supabase
      .from('residentes')
      .select('id, documento, nombre, apellido_paterno, created_at')
      .in('documento', rutsUnicos);

    if (errorResidentes) {
      console.error('❌ Error obteniendo residentes existentes:', errorResidentes);
      return;
    }

    console.log(`✅ Residentes ya sincronizados: ${residentesExistentes?.length || 0}`);
    if (residentesExistentes?.length > 0) {
      console.log('📋 Residentes existentes:');
      residentesExistentes.forEach((residente, index) => {
        console.log(`   ${index + 1}. ID: ${residente.id}, RUT: ${residente.documento}, Creado: ${new Date(residente.created_at).toLocaleString()}`);
      });
    }

    // PASO 5: Identificar RUTs pendientes
    console.log('\n📊 PASO 5: Identificando RUTs pendientes de sincronización...');
    const rutsExistentes = residentesExistentes?.map(r => r.documento) || [];
    const rutsPendientes = rutsUnicos.filter(rut => !rutsExistentes.includes(rut));
    
    console.log(`🔄 RUTs pendientes de sincronización: ${rutsPendientes.length}`);
    if (rutsPendientes.length > 0) {
      console.log('📋 RUTs pendientes:', rutsPendientes);
    }

    // PASO 6: Verificar restricciones de la tabla residentes
    console.log('\n📊 PASO 6: Verificando restricciones de la tabla residentes...');
    const { data: restricciones, error: errorRestricciones } = await supabase
      .from('information_schema.check_constraints')
      .select('constraint_name, check_clause')
      .eq('table_name', 'residentes');

    if (errorRestricciones) {
      console.log('⚠️  No se pudieron obtener las restricciones de la tabla');
    } else {
      console.log('✅ Restricciones de la tabla residentes:');
      restricciones?.forEach((restriccion, index) => {
        console.log(`   ${index + 1}. ${restriccion.constraint_name}: ${restriccion.check_clause}`);
      });
    }

    // PASO 7: Intentar sincronización manual
    console.log('\n🔄 PASO 7: Intentando sincronización manual...');
    if (rutsPendientes.length > 0) {
      console.log(`📝 Intentando crear ${rutsPendientes.length} residentes...`);
      
      const residentesParaCrear = rutsPendientes.map(rut => ({
        nombre: 'Residente',
        apellido_paterno: 'Sin',
        apellido_materno: 'Apellido',
        documento: rut,
        tipo_documento: 'RUN',
        estado: 'activo',
        tipo_residente: 'propietario',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }));

      console.log('📋 Datos a insertar:');
      residentesParaCrear.slice(0, 3).forEach((residente, index) => {
        console.log(`   ${index + 1}. RUT: ${residente.documento}, Tipo: ${residente.tipo_documento}`);
      });
      if (residentesParaCrear.length > 3) {
        console.log(`   ... y ${residentesParaCrear.length - 3} más`);
      }

      // Intentar insertar uno por uno para identificar errores
      let exitosos = 0;
      let errores = 0;
      
      for (let i = 0; i < Math.min(3, residentesParaCrear.length); i++) {
        try {
          const { data, error } = await supabase
            .from('residentes')
            .insert([residentesParaCrear[i]])
            .select();

          if (error) {
            console.log(`❌ Error insertando RUT ${residentesParaCrear[i].documento}:`, error.message);
            errores++;
          } else {
            console.log(`✅ RUT ${residentesParaCrear[i].documento} insertado exitosamente`);
            exitosos++;
          }
        } catch (err) {
          console.log(`❌ Excepción insertando RUT ${residentesParaCrear[i].documento}:`, err.message);
          errores++;
        }
      }

      console.log(`\n📊 Resultado de la prueba: ${exitosos} exitosos, ${errores} errores`);
    } else {
      console.log('✅ No hay RUTs pendientes de sincronización');
    }

    // PASO 8: Estadísticas finales
    console.log('\n📈 ESTADÍSTICAS FINALES:');
    console.log(`   • Total registros en entradasalida: ${entradasalida?.length || 0}`);
    console.log(`   • RUTs únicos válidos: ${rutsUnicos.length}`);
    console.log(`   • RUTs nulos/vacíos: ${rutsNulos.length}`);
    console.log(`   • Residentes ya sincronizados: ${rutsExistentes.length}`);
    console.log(`   • RUTs pendientes: ${rutsPendientes.length}`);

    console.log('\n✅ Diagnóstico completado');

  } catch (error) {
    console.error('❌ Error durante el diagnóstico:', error);
  }
}

// Ejecutar el diagnóstico
diagnosticarSincronizacionRuts();
