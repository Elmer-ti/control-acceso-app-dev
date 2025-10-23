/**
 * Sistema de Sincronización Automática para ControlAcceso V2
 * Sincroniza automáticamente entradasalida -> visitas cada 30 segundos
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración de Supabase
const supabaseUrl = 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

class SincronizadorAutomatico {
  constructor() {
    this.intervalId = null;
    this.isRunning = false;
    this.lastSync = null;
    this.stats = {
      totalSyncs: 0,
      visitasCreadas: 0,
      visitasActualizadas: 0,
      errores: 0
    };
  }

  async iniciar() {
    if (this.isRunning) {
      console.log('⚠️ El sincronizador ya está ejecutándose');
      return;
    }

    console.log('🚀 Iniciando sistema de sincronización automática...');
    this.isRunning = true;

    // Ejecutar sincronización inmediata
    await this.sincronizar();

    // Programar sincronización cada 30 segundos
    this.intervalId = setInterval(async () => {
      await this.sincronizar();
    }, 30000); // 30 segundos

    console.log('✅ Sistema de sincronización automática iniciado (cada 30 segundos)');
  }

  async detener() {
    if (!this.isRunning) {
      console.log('⚠️ El sincronizador no está ejecutándose');
      return;
    }

    console.log('🛑 Deteniendo sistema de sincronización automática...');
    this.isRunning = false;

    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    console.log('✅ Sistema de sincronización automática detenido');
  }

  async sincronizar() {
    try {
      console.log(`\n🔄 [${new Date().toLocaleTimeString()}] Ejecutando sincronización automática...`);
      this.stats.totalSyncs++;

      // 1. Obtener registros de entradasalida de las últimas 24 horas
      const hace24Horas = new Date();
      hace24Horas.setHours(hace24Horas.getHours() - 24);

      const { data: entradasalidaData, error: errorEntradasalida } = await supabase
        .from('entradasalida')
        .select('*')
        .gte('created_at', hace24Horas.toISOString())
        .order('created_at', { ascending: false });

      if (errorEntradasalida) {
        console.error('❌ Error obteniendo datos de entradasalida:', errorEntradasalida);
        this.stats.errores++;
        return;
      }

      if (!entradasalidaData || entradasalidaData.length === 0) {
        console.log('   📊 No hay registros nuevos de entradasalida');
        return;
      }

      console.log(`   📊 Registros de entradasalida encontrados: ${entradasalidaData.length}`);

      // 2. Obtener visitas ya sincronizadas
      const { data: visitasExistentes, error: errorVisitas } = await supabase
        .from('visitas')
        .select('id, documento_visitante, observaciones')
        .ilike('observaciones', '%entradasalida%');

      if (errorVisitas) {
        console.error('❌ Error obteniendo visitas existentes:', errorVisitas);
        this.stats.errores++;
        return;
      }

      // 3. Identificar registros que necesitan sincronización
      const idsSincronizados = visitasExistentes?.map(v => {
        const match = v.observaciones?.match(/ID: (\d+)/);
        return match ? parseInt(match[1]) : null;
      }).filter(id => id !== null) || [];

      const registrosPendientes = entradasalidaData.filter(registro => 
        !idsSincronizados.includes(registro.id) &&
        registro.rut &&
        registro.rut.trim() !== ''
      );

      console.log(`   📊 Registros pendientes de sincronización: ${registrosPendientes.length}`);

      if (registrosPendientes.length === 0) {
        console.log('   ✅ Todos los registros ya están sincronizados');
        this.lastSync = new Date();
        return;
      }

      // 4. Sincronizar registros pendientes
      let visitasCreadas = 0;
      let visitasActualizadas = 0;

      for (const registro of registrosPendientes) {
        try {
          const fechaRegistro = new Date(registro.fecha);
          const fechaVisita = fechaRegistro.toISOString().split('T')[0];
          const horaEntrada = fechaRegistro.toTimeString().split(' ')[0];

          // Verificar si ya existe una visita para este RUT en la misma fecha
          const { data: visitaExistente, error: errorVisitaExistente } = await supabase
            .from('visitas')
            .select('*')
            .eq('documento_visitante', registro.rut)
            .eq('fecha_visita', fechaVisita)
            .limit(1);

          if (errorVisitaExistente) {
            console.error(`   ❌ Error verificando visita existente para RUT ${registro.rut}:`, errorVisitaExistente);
            continue;
          }

          if (visitaExistente && visitaExistente.length > 0) {
            // Actualizar visita existente
            const { error: errorUpdate } = await supabase
              .from('visitas')
              .update({
                hora_entrada: horaEntrada,
                estado: registro.i_o === 'ENTRADA' ? 'programada' : 'completada',
                observaciones: `Sincronizado automáticamente desde entradasalida - ID: ${registro.id} - Tipo: ${registro.i_o} - Fecha original: ${registro.fecha}`,
                updated_at: new Date().toISOString()
              })
              .eq('id', visitaExistente[0].id);

            if (errorUpdate) {
              console.error(`   ❌ Error actualizando visita para RUT ${registro.rut}:`, errorUpdate);
            } else {
              console.log(`   ✅ Visita actualizada para RUT ${registro.rut}`);
              visitasActualizadas++;
            }
          } else {
            // Crear nueva visita
            const { error: errorInsert } = await supabase
              .from('visitas')
              .insert({
                residente_id: 1,
                nombre_visitante: 'Visitante',
                documento_visitante: registro.rut,
                tipo_documento: 'RUN',
                telefono_visitante: '',
                fecha_visita: fechaVisita,
                hora_entrada: horaEntrada,
                estado: registro.i_o === 'ENTRADA' ? 'programada' : 'completada',
                observaciones: `Sincronizado automáticamente desde entradasalida - ID: ${registro.id} - Tipo: ${registro.i_o} - Fecha original: ${registro.fecha}`,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
              });

            if (errorInsert) {
              console.error(`   ❌ Error creando visita para RUT ${registro.rut}:`, errorInsert);
            } else {
              console.log(`   ✅ Nueva visita creada para RUT ${registro.rut}`);
              visitasCreadas++;
            }
          }
        } catch (error) {
          console.error(`   ❌ Error procesando registro ${registro.id}:`, error.message);
          this.stats.errores++;
        }
      }

      // 5. Actualizar estadísticas
      this.stats.visitasCreadas += visitasCreadas;
      this.stats.visitasActualizadas += visitasActualizadas;
      this.lastSync = new Date();

      console.log(`   📊 Sincronización completada:`);
      console.log(`      ✅ Visitas creadas: ${visitasCreadas}`);
      console.log(`      ✅ Visitas actualizadas: ${visitasActualizadas}`);
      console.log(`      📈 Total procesadas: ${visitasCreadas + visitasActualizadas}`);

    } catch (error) {
      console.error('❌ Error en sincronización automática:', error);
      this.stats.errores++;
    }
  }

  getStats() {
    return {
      ...this.stats,
      isRunning: this.isRunning,
      lastSync: this.lastSync
    };
  }
}

// Crear instancia del sincronizador
const sincronizador = new SincronizadorAutomatico();

// Manejar señales de terminación
process.on('SIGINT', async () => {
  console.log('\n🛑 Recibida señal de terminación...');
  await sincronizador.detener();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n🛑 Recibida señal de terminación...');
  await sincronizador.detener();
  process.exit(0);
});

// Iniciar el sincronizador
async function main() {
  try {
    await sincronizador.iniciar();
    
    // Mostrar estadísticas cada 5 minutos
    setInterval(() => {
      const stats = sincronizador.getStats();
      console.log(`\n📊 Estadísticas del sincronizador:`);
      console.log(`   🔄 Sincronizaciones totales: ${stats.totalSyncs}`);
      console.log(`   ✅ Visitas creadas: ${stats.visitasCreadas}`);
      console.log(`   ✅ Visitas actualizadas: ${stats.visitasActualizadas}`);
      console.log(`   ❌ Errores: ${stats.errores}`);
      console.log(`   🕐 Última sincronización: ${stats.lastSync ? stats.lastSync.toLocaleString() : 'Nunca'}`);
    }, 300000); // 5 minutos

  } catch (error) {
    console.error('❌ Error iniciando sincronizador:', error);
    process.exit(1);
  }
}

// Ejecutar si es el archivo principal
if (require.main === module) {
  main();
}

module.exports = { SincronizadorAutomatico };

