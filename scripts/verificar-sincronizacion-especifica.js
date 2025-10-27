/**
 * Script para verificar sincronización específica
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración directa
const supabaseUrl = 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function verificarSincronizacionEspecifica() {
  console.log('🔍 Verificando sincronización específica...\n');

  try {
    // 1. Obtener registros recientes de entradasalida (IDs 41-55)
    console.log('1️⃣ Obteniendo registros recientes de entradasalida...');
    
    const { data: entradasalidaRecientes, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('*')
      .gte('id', 41)
      .lte('id', 55)
      .order('id', { ascending: true });

    if (errorEntradasalida) {
      console.error('❌ Error obteniendo datos de entradasalida:', errorEntradasalida);
      return;
    }

    console.log(`📊 Registros recientes en entradasalida (IDs 41-55): ${entradasalidaRecientes?.length || 0}`);
    
    if (entradasalidaRecientes && entradasalidaRecientes.length > 0) {
      console.log('📋 Registros encontrados:');
      entradasalidaRecientes.forEach(registro => {
        console.log(`   - ID: ${registro.id}, RUT: ${registro.rut}, Fecha: ${registro.fecha}, Tipo: ${registro.i_o}`);
      });
    }

    // 2. Obtener visitas existentes
    console.log('\n2️⃣ Obteniendo visitas existentes...');
    
    const { data: visitasExistentes, error: errorVisitas } = await supabase
      .from('visitas')
      .select('*')
      .order('id', { ascending: false })
      .limit(20);

    if (errorVisitas) {
      console.error('❌ Error obteniendo visitas existentes:', errorVisitas);
      return;
    }

    console.log(`📊 Últimas 20 visitas existentes: ${visitasExistentes?.length || 0}`);
    
    if (visitasExistentes && visitasExistentes.length > 0) {
      console.log('📋 Últimas visitas:');
      visitasExistentes.slice(0, 10).forEach(visita => {
        console.log(`   - ID: ${visita.id}, RUT: ${visita.documento_visitante}, Estado: ${visita.estado}, Observaciones: ${visita.observaciones?.substring(0, 50)}...`);
      });
    }

    // 3. Verificar si los RUTs de entradasalida están en visitas
    console.log('\n3️⃣ Verificando sincronización de RUTs...');
    
    if (entradasalidaRecientes && entradasalidaRecientes.length > 0) {
      const rutsEntradasalida = entradasalidaRecientes.map(r => r.rut);
      const rutsVisitas = visitasExistentes?.map(v => v.documento_visitante) || [];
      
      console.log(`📊 RUTs en entradasalida recientes: ${rutsEntradasalida.length}`);
      console.log(`📊 RUTs en visitas: ${rutsVisitas.length}`);
      
      const rutsNoSincronizados = rutsEntradasalida.filter(rut => !rutsVisitas.includes(rut));
      
      if (rutsNoSincronizados.length > 0) {
        console.log(`❌ RUTs no sincronizados: ${rutsNoSincronizados.length}`);
        console.log('📋 RUTs pendientes:');
        rutsNoSincronizados.forEach(rut => {
          console.log(`   - ${rut}`);
        });
        
        // 4. Sincronizar RUTs pendientes
        console.log('\n4️⃣ Sincronizando RUTs pendientes...');
        
        let visitasCreadas = 0;
        let errores = 0;
        
        for (const rut of rutsNoSincronizados) {
          // Encontrar el registro de entradasalida correspondiente
          const registroEntradasalida = entradasalidaRecientes.find(r => r.rut === rut);
          
          if (registroEntradasalida) {
            try {
              const fechaParseada = new Date(registroEntradasalida.fecha);
              const fechaVisita = fechaParseada.toISOString().split('T')[0];
              const horaEntrada = fechaParseada.toTimeString().split(' ')[0].substring(0, 5);
              
              const estadoVisita = registroEntradasalida.i_o === 'ENTRADA' ? 'activa' : 'completada';
              
              const visitaData = {
                residente_id: 1,
                nombre_visitante: 'Visitante',
                documento_visitante: rut,
                tipo_documento: 'RUN',
                telefono_visitante: '',
                fecha_visita: fechaVisita,
                hora_entrada: estadoVisita === 'activa' ? horaEntrada : null,
                hora_salida: estadoVisita === 'completada' ? horaEntrada : null,
                estado: estadoVisita,
                observaciones: `Sincronizado automáticamente desde entradasalida - ID: ${registroEntradasalida.id} - Tipo: ${registroEntradasalida.i_o} - Fecha original: ${registroEntradasalida.fecha}`,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
              };

              const { data: visitaCreada, error: errorCrearVisita } = await supabase
                .from('visitas')
                .insert([visitaData])
                .select();

              if (errorCrearVisita) {
                console.error(`❌ Error creando visita para RUT ${rut}:`, errorCrearVisita);
                errores++;
              } else {
                console.log(`✅ Visita creada para RUT ${rut}: ID ${visitaCreada[0].id}`);
                visitasCreadas++;
              }
            } catch (error) {
              console.error(`❌ Error procesando RUT ${rut}:`, error);
              errores++;
            }
          }
        }
        
        console.log('\n5️⃣ Resumen de sincronización:');
        console.log(`📊 Visitas creadas: ${visitasCreadas}`);
        console.log(`📊 Errores: ${errores}`);
        console.log(`📊 Total procesados: ${rutsNoSincronizados.length}`);
        
        if (visitasCreadas > 0) {
          console.log('\n🎉 ¡Sincronización completada exitosamente!');
          console.log('📋 Las nuevas visitas ya están disponibles en la tabla visitas');
          console.log('🔄 Ahora deberías ver los datos actualizados en el frontend');
        }
      } else {
        console.log('✅ Todos los RUTs están sincronizados');
      }
    }

  } catch (error) {
    console.error('❌ Error general:', error);
  }
}

// Ejecutar verificación
verificarSincronizacionEspecifica().catch(console.error);

