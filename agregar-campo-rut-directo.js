/**
 * Script para agregar campo rut directamente usando la API de Supabase
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración directa
const supabaseUrl = 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function agregarCampoRutDirecto() {
  console.log('🔧 Agregando campo rut directamente...\n');

  try {
    // 1. Verificar estado actual
    console.log('1️⃣ Verificando estado actual...');
    
    const { data: entradasalidaData, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('*');

    const { data: visitasData, error: errorVisitas } = await supabase
      .from('visitas')
      .select('*')
      .limit(1);

    if (errorEntradasalida || errorVisitas) {
      console.error('❌ Error verificando datos:', errorEntradasalida || errorVisitas);
      return;
    }

    console.log(`📊 Registros en entradasalida: ${entradasalidaData?.length || 0}`);
    console.log(`📊 Registros en visitas: ${visitasData?.length || 0}`);

    // 2. Verificar si el campo rut existe
    const tieneRut = visitasData && visitasData.length > 0 && visitasData[0].hasOwnProperty('rut');
    console.log(`📊 ¿Tiene campo 'rut'?: ${tieneRut ? '✅ Sí' : '❌ No'}`);

    if (tieneRut) {
      console.log('✅ El campo "rut" ya existe. Procediendo con la sincronización...');
    } else {
      console.log('⚠️  El campo "rut" no existe. Se necesita agregarlo manualmente.');
      console.log('\n🔧 INSTRUCCIONES:');
      console.log('1. Ir a Supabase Dashboard');
      console.log('2. Ir a SQL Editor');
      console.log('3. Ejecutar el siguiente SQL:');
      console.log('');
      console.log('   ALTER TABLE visitas ADD COLUMN rut VARCHAR(20);');
      console.log('   CREATE INDEX idx_visitas_rut ON visitas(rut);');
      console.log('');
      console.log('4. Ejecutar este script nuevamente');
      return;
    }

    // 3. Migrar datos existentes si es necesario
    console.log('\n2️⃣ Verificando migración de datos...');
    
    const { data: visitasParaMigrar, error: errorMigrar } = await supabase
      .from('visitas')
      .select('id, documento_visitante, rut')
      .not('documento_visitante', 'is', null)
      .neq('documento_visitante', '')
      .or('rut.is.null,rut.eq.');

    if (errorMigrar) {
      console.error('❌ Error obteniendo visitas para migrar:', errorMigrar);
      return;
    }

    console.log(`📊 Visitas que necesitan migración: ${visitasParaMigrar?.length || 0}`);

    if (visitasParaMigrar && visitasParaMigrar.length > 0) {
      console.log('🔄 Migrando datos de documento_visitante a rut...');
      
      let migradas = 0;
      let errores = 0;

      for (const visita of visitasParaMigrar) {
        try {
          const { error: errorUpdate } = await supabase
            .from('visitas')
            .update({ rut: visita.documento_visitante })
            .eq('id', visita.id);

          if (errorUpdate) {
            console.error(`❌ Error migrando visita ${visita.id}:`, errorUpdate);
            errores++;
          } else {
            migradas++;
          }
        } catch (error) {
          console.error(`❌ Error migrando visita ${visita.id}:`, error);
          errores++;
        }
      }

      console.log(`✅ Migración completada: ${migradas} migradas, ${errores} errores`);
    }

    // 4. Sincronizar todos los ingresos de entradasalida
    console.log('\n3️⃣ Sincronizando todos los ingresos de entradasalida...');
    
    const { data: rutsEntradasalida, error: errorRuts } = await supabase
      .from('entradasalida')
      .select('rut')
      .not('rut', 'is', null)
      .neq('rut', '');

    const { data: rutsVisitas, error: errorRutsVisitas } = await supabase
      .from('visitas')
      .select('rut')
      .not('rut', 'is', null)
      .neq('rut', '');

    if (errorRuts || errorRutsVisitas) {
      console.error('❌ Error obteniendo RUTs:', errorRuts || errorRutsVisitas);
      return;
    }

    const rutsUnicosEntradasalida = [...new Set(rutsEntradasalida?.map(e => e.rut) || [])];
    const rutsUnicosVisitas = [...new Set(rutsVisitas?.map(v => v.rut) || [])];
    
    const rutsPendientes = rutsUnicosEntradasalida.filter(rut => 
      !rutsUnicosVisitas.includes(rut)
    );

    console.log(`📊 RUTs únicos en entradasalida: ${rutsUnicosEntradasalida.length}`);
    console.log(`📊 RUTs únicos en visitas: ${rutsUnicosVisitas.length}`);
    console.log(`📊 RUTs pendientes de sincronización: ${rutsPendientes.length}`);

    if (rutsPendientes.length > 0) {
      console.log('\n4️⃣ Creando visitas para RUTs pendientes...');
      
      // Obtener datos completos de entradasalida para RUTs pendientes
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
        // Crear visitas para registros pendientes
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
            rut: registro.rut, // Campo rut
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

        // Insertar visitas en lotes
        const loteSize = 10;
        const lotes = [];
        for (let i = 0; i < visitasParaCrear.length; i += loteSize) {
          lotes.push(visitasParaCrear.slice(i, i + loteSize));
        }

        console.log(`📊 Procesando en ${lotes.length} lotes de máximo ${loteSize} registros...`);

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

    // 5. Verificar estado final
    console.log('\n5️⃣ Verificando estado final...');
    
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

    console.log('\n✅ Proceso completado');

  } catch (error) {
    console.error('❌ Error en proceso:', error);
  }
}

// Exportar función
module.exports = {
  agregarCampoRutDirecto
};

// Si se ejecuta directamente
if (require.main === module) {
  agregarCampoRutDirecto();
}
