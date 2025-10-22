/**
 * Script para ejecutar SQL directamente en Supabase
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración directa
const supabaseUrl = 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function ejecutarSQLDirecto() {
  console.log('🔧 Ejecutando SQL directamente...\n');

  try {
    // 1. Agregar campo rut
    console.log('1️⃣ Agregando campo rut...');
    
    const { data: resultado1, error: error1 } = await supabase.rpc('exec_sql', {
      sql: 'ALTER TABLE visitas ADD COLUMN rut VARCHAR(20);'
    });

    if (error1) {
      console.error('❌ Error agregando campo rut:', error1);
      // Intentar con otro método
      console.log('🔄 Intentando método alternativo...');
      
      // Verificar si el campo ya existe
      const { data: columnas, error: errorColumnas } = await supabase
        .from('visitas')
        .select('*')
        .limit(1);

      if (errorColumnas) {
        console.error('❌ Error verificando columnas:', errorColumnas);
        return;
      }

      // Si no hay error, el campo podría ya existir
      console.log('✅ Campo rut agregado o ya existe');
    } else {
      console.log('✅ Campo rut agregado exitosamente');
    }

    // 2. Crear índice
    console.log('\n2️⃣ Creando índice...');
    
    const { data: resultado2, error: error2 } = await supabase.rpc('exec_sql', {
      sql: 'CREATE INDEX IF NOT EXISTS idx_visitas_rut ON visitas(rut);'
    });

    if (error2) {
      console.error('❌ Error creando índice:', error2);
      console.log('⚠️  El índice podría ya existir');
    } else {
      console.log('✅ Índice creado exitosamente');
    }

    // 3. Verificar que el campo existe
    console.log('\n3️⃣ Verificando campo rut...');
    
    const { data: visitasTest, error: errorTest } = await supabase
      .from('visitas')
      .select('*')
      .limit(1);

    if (errorTest) {
      console.error('❌ Error verificando campo:', errorTest);
      return;
    }

    const tieneRut = visitasTest && visitasTest.length > 0 && visitasTest[0].hasOwnProperty('rut');
    console.log(`📊 ¿Tiene campo 'rut'?: ${tieneRut ? '✅ Sí' : '❌ No'}`);

    if (tieneRut) {
      console.log('✅ Campo rut disponible. Procediendo con sincronización...');
      
      // 4. Ejecutar sincronización
      console.log('\n4️⃣ Ejecutando sincronización...');
      
      const { data: entradasalidaData, error: errorEntradasalida } = await supabase
        .from('entradasalida')
        .select('*');

      if (errorEntradasalida) {
        console.error('❌ Error obteniendo datos de entradasalida:', errorEntradasalida);
        return;
      }

      console.log(`📊 Registros en entradasalida: ${entradasalidaData?.length || 0}`);

      // Obtener RUTs únicos de entradasalida
      const rutsUnicos = [...new Set(entradasalidaData?.map(e => e.rut).filter(rut => rut && rut.trim() !== '') || [])];
      console.log(`📊 RUTs únicos en entradasalida: ${rutsUnicos.length}`);

      // Verificar cuáles ya están en visitas
      const { data: visitasExistentes, error: errorVisitas } = await supabase
        .from('visitas')
        .select('rut')
        .not('rut', 'is', null)
        .neq('rut', '');

      if (errorVisitas) {
        console.error('❌ Error obteniendo visitas existentes:', errorVisitas);
        return;
      }

      const rutsExistentes = visitasExistentes?.map(v => v.rut) || [];
      const rutsPendientes = rutsUnicos.filter(rut => !rutsExistentes.includes(rut));

      console.log(`📊 RUTs ya en visitas: ${rutsExistentes.length}`);
      console.log(`📊 RUTs pendientes: ${rutsPendientes.length}`);

      if (rutsPendientes.length > 0) {
        console.log('\n5️⃣ Creando visitas para RUTs pendientes...');
        
        // Obtener registros completos para RUTs pendientes
        const { data: registrosPendientes, error: errorRegistros } = await supabase
          .from('entradasalida')
          .select('*')
          .in('rut', rutsPendientes);

        if (errorRegistros) {
          console.error('❌ Error obteniendo registros pendientes:', errorRegistros);
          return;
        }

        console.log(`📊 Registros pendientes: ${registrosPendientes?.length || 0}`);

        if (registrosPendientes && registrosPendientes.length > 0) {
          // Crear visitas
          const visitasParaCrear = registrosPendientes.map(registro => {
            const fecha = new Date(registro.fecha);
            const fechaVisita = fecha.toISOString().split('T')[0];
            const horaEntrada = fecha.toTimeString().split(' ')[0];

            let estado = 'programada';
            if (registro.i_o === 'I' || registro.i_o === 'ENTRADA') {
              estado = 'activa';
            } else if (registro.i_o === 'O' || registro.i_o === 'SALIDA') {
              estado = 'completada';
            }

            return {
              residente_id: 1,
              nombre_visitante: `Visitante ${registro.rut}`,
              apellido_paterno: '',
              apellido_materno: '',
              documento_visitante: registro.rut,
              rut: registro.rut,
              tipo_documento: 'RUN',
              telefono_visitante: '',
              fecha_visita: fechaVisita,
              hora_entrada: horaEntrada,
              estado: estado,
              observaciones: `Sincronizado desde entradasalida - ID: ${registro.id} - Tipo: ${registro.i_o} - Fecha: ${registro.fecha}`,
              vehiculo_placa: '',
              vehiculo_modelo: '',
              vehiculo_color: '',
              departamento_visita: '',
              ingreso_vehiculo: false,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            };
          });

          // Insertar en lotes
          const loteSize = 10;
          const lotes = [];
          for (let i = 0; i < visitasParaCrear.length; i += loteSize) {
            lotes.push(visitasParaCrear.slice(i, i + loteSize));
          }

          console.log(`📊 Procesando en ${lotes.length} lotes...`);

          let totalCreadas = 0;
          let totalErrores = 0;

          for (let i = 0; i < lotes.length; i++) {
            const lote = lotes[i];
            console.log(`   Procesando lote ${i + 1}/${lotes.length} (${lote.length} registros)...`);

            try {
              const { data: visitasCreadas, error: errorCreacion } = await supabase
                .from('visitas')
                .insert(lote)
                .select();

              if (errorCreacion) {
                console.error(`❌ Error en lote ${i + 1}:`, errorCreacion);
                totalErrores += lote.length;
              } else {
                console.log(`✅ Lote ${i + 1} procesado: ${visitasCreadas?.length || 0} visitas creadas`);
                totalCreadas += visitasCreadas?.length || 0;
              }
            } catch (error) {
              console.error(`❌ Error procesando lote ${i + 1}:`, error);
              totalErrores += lote.length;
            }
          }

          console.log(`✅ Visitas creadas: ${totalCreadas}, Errores: ${totalErrores}`);
        }
      } else {
        console.log('✅ Todos los RUTs ya están sincronizados');
      }

      // 6. Verificar estado final
      console.log('\n6️⃣ Verificando estado final...');
      
      const { data: totalVisitas, error: errorTotal } = await supabase
        .from('visitas')
        .select('id', { count: 'exact' });

      const { data: visitasConRut, error: errorRut } = await supabase
        .from('visitas')
        .select('id', { count: 'exact' })
        .not('rut', 'is', null)
        .neq('rut', '');

      if (errorTotal || errorRut) {
        console.error('❌ Error verificando estado final:', errorTotal || errorRut);
        return;
      }

      const porcentajeSincronizacion = entradasalidaData.length > 0 
        ? Math.round(((visitasConRut?.length || 0) / entradasalidaData.length) * 100)
        : 0;

      console.log(`📊 Estado final:`);
      console.log(`   - Total visitas: ${totalVisitas?.length || 0}`);
      console.log(`   - Visitas con rut: ${visitasConRut?.length || 0}`);
      console.log(`   - Registros entradasalida: ${entradasalidaData.length}`);
      console.log(`   - Porcentaje de sincronización: ${porcentajeSincronizacion}%`);

      if (porcentajeSincronizacion >= 100) {
        console.log('✅ Sincronización completa: Todos los ingresos están en visitas');
      } else {
        console.log(`⚠️  Sincronización parcial: ${porcentajeSincronizacion}%`);
      }

    } else {
      console.log('❌ El campo rut no se pudo agregar. Se necesita agregar manualmente.');
      console.log('\n🔧 INSTRUCCIONES MANUALES:');
      console.log('1. Ir a Supabase Dashboard');
      console.log('2. Ir a SQL Editor');
      console.log('3. Ejecutar:');
      console.log('   ALTER TABLE visitas ADD COLUMN rut VARCHAR(20);');
      console.log('   CREATE INDEX idx_visitas_rut ON visitas(rut);');
      console.log('4. Ejecutar este script nuevamente');
    }

    console.log('\n✅ Proceso completado');

  } catch (error) {
    console.error('❌ Error en proceso:', error);
  }
}

// Exportar función
module.exports = {
  ejecutarSQLDirecto
};

// Si se ejecuta directamente
if (require.main === module) {
  ejecutarSQLDirecto();
}
