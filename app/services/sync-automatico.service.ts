/**
 * Servicio de Sincronización Automática
 * Sincroniza automáticamente entradasalida -> visitas
 */

import { supabaseAdmin } from '@/app/lib/supabase';
import { dashboardService } from '@/app/services/dashboard.service';

export interface SyncStats {
  totalSyncs: number;
  visitasCreadas: number;
  visitasActualizadas: number;
  errores: number;
  isRunning: boolean;
  lastSync: Date | null;
}

class SyncAutomaticoService {
  private intervalId: NodeJS.Timeout | null = null;
  private isRunning = false;
  private consecutiveEmptySyncs = 0; // 🚀 OPTIMIZACIÓN: Contador de sincronizaciones vacías
  private stats: SyncStats = {
    totalSyncs: 0,
    visitasCreadas: 0,
    visitasActualizadas: 0,
    errores: 0,
    isRunning: false,
    lastSync: null
  };

  async iniciar() {
    if (this.isRunning) {
      console.log('⚠️ El sincronizador ya está ejecutándose');
      return;
    }

    console.log('🚀 Iniciando servicio de sincronización automática...');
    this.isRunning = true;
    this.stats.isRunning = true;

    // Ejecutar sincronización inmediata
    await this.sincronizar();

    // 🚀 OPTIMIZACIÓN: Sincronización adaptativa (más frecuente cuando hay cambios)
    this.intervalId = setInterval(async () => {
      await this.sincronizar();
    }, this.getSyncInterval()); // Intervalo dinámico

    console.log('✅ Servicio de sincronización automática iniciado (cada 30 segundos)');
  }

  async detener() {
    if (!this.isRunning) {
      console.log('⚠️ El sincronizador no está ejecutándose');
      return;
    }

    console.log('🛑 Deteniendo servicio de sincronización automática...');
    this.isRunning = false;
    this.stats.isRunning = false;

    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    console.log('✅ Servicio de sincronización automática detenido');
  }

  private async sincronizar() {
    try {
      console.log(`\n🔄 [${new Date().toLocaleTimeString()}] Ejecutando sincronización automática...`);
      this.stats.totalSyncs++;

      const supabase = supabaseAdmin();

      // 🚀 OPTIMIZACIÓN: Obtener registros de las últimas 6 horas (más amplio para capturar todos)
      const hace6Horas = new Date();
      hace6Horas.setHours(hace6Horas.getHours() - 6);

      const { data: entradasalidaData, error: errorEntradasalida } = await supabase
        .from('entradasalida')
        .select('id, rut, fecha, i_o, created_at')
        .gte('created_at', hace6Horas.toISOString())
        .order('created_at', { ascending: false })
        .limit(50); // 🚀 LIMITAR a 50 registros máximo

      if (errorEntradasalida) {
        console.error('❌ Error obteniendo datos de entradasalida:', errorEntradasalida);
        this.stats.errores++;
        return;
      }

      if (!entradasalidaData || entradasalidaData.length === 0) {
        console.log('   📊 No hay registros nuevos de entradasalida');
        this.consecutiveEmptySyncs++;
        this.stats.lastSync = new Date();
        
        // 🚀 OPTIMIZACIÓN: Ajustar frecuencia si no hay datos
        this.restartInterval();
        return;
      }

      console.log(`   📊 Registros de entradasalida encontrados: ${entradasalidaData.length}`);

      // 🚀 CORRECCIÓN: Obtener TODAS las visitas sincronizadas para verificación completa
      const { data: visitasExistentes, error: errorVisitas } = await supabase
        .from('visitas')
        .select('observaciones')
        .ilike('observaciones', '%entradasalida%');

      if (errorVisitas) {
        console.error('❌ Error obteniendo visitas existentes:', errorVisitas);
        this.stats.errores++;
        return;
      }

      // 🚀 CORRECCIÓN: Identificar registros pendientes de forma más eficiente
      const idsSincronizados = visitasExistentes?.map(v => {
        const match = v.observaciones?.match(/ID: (\d+)/);
        return match ? parseInt(match[1]) : null;
      }).filter(id => id !== null) || [];

      // 🚀 CORRECCIÓN: Usar Set para eliminar duplicados y mejorar rendimiento
      const idsSincronizadosSet = new Set(idsSincronizados);
      
      const registrosPendientes = entradasalidaData.filter(registro => 
        !idsSincronizadosSet.has(registro.id) &&
        registro.rut &&
        registro.rut.trim() !== ''
      );

      console.log(`   📊 IDs ya sincronizados: [${Array.from(idsSincronizadosSet).join(', ')}]`);
      console.log(`   📊 Registros pendientes de sincronización: ${registrosPendientes.length}`);
      
      if (registrosPendientes.length > 0) {
        console.log(`   📋 Registros pendientes: [${registrosPendientes.map(r => r.id).join(', ')}]`);
      }

      if (registrosPendientes.length === 0) {
        console.log('   ✅ Todos los registros ya están sincronizados');
        this.consecutiveEmptySyncs++;
        this.stats.lastSync = new Date();
        
        // 🚀 OPTIMIZACIÓN: Ajustar frecuencia si no hay cambios
        this.restartInterval();
        return;
      }

      // 🚀 OPTIMIZACIÓN: Resetear contador si hay actividad
      this.consecutiveEmptySyncs = 0;

      // 🚀 NUEVA LÓGICA: Crear una visita para cada registro de entradasalida
      let visitasCreadas = 0;
      let visitasActualizadas = 0;

      // Procesar cada registro pendiente
      for (const registro of registrosPendientes) {
        try {
          const fechaRegistro = new Date(registro.fecha);
          const fechaVisita = fechaRegistro.toISOString().split('T')[0];
          const horaEntrada = fechaRegistro.toTimeString().split(' ')[0];

          // 🚀 NUEVA LÓGICA: Siempre crear una nueva visita para cada registro de entradasalida
          // Esto asegura que cada entrada/salida tenga su propia visita
          const { error: errorInsert } = await supabase
            .from('visitas')
            .insert({
              residente_id: 1,
              nombre_visitante: `Visitante ${registro.rut}`,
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
            console.log(`   ✅ Nueva visita creada para RUT ${registro.rut} (${registro.i_o})`);
            visitasCreadas++;
          }
        } catch (error) {
          console.error(`   ❌ Error procesando registro ${registro.id}:`, error);
          this.stats.errores++;
        }
      }

      // 5. Actualizar estadísticas
      this.stats.visitasCreadas += visitasCreadas;
      this.stats.visitasActualizadas += visitasActualizadas;
      this.stats.lastSync = new Date();

      // 🚀 NUEVA FUNCIONALIDAD: Invalidar caché del dashboard si se crearon visitas
      if (visitasCreadas > 0) {
        console.log('🔄 Invalidando caché del dashboard por nuevas visitas creadas');
        dashboardService.invalidateStatsCache();
        
        // También notificar via API para asegurar invalidación
        try {
          await fetch('/api/dashboard/refresh', { method: 'POST' });
          console.log('✅ Caché del dashboard invalidado via API');
        } catch (error) {
          console.log('⚠️ No se pudo invalidar caché via API (normal en servidor)');
        }
      }

      console.log(`   📊 Sincronización completada:`);
      console.log(`      ✅ Visitas creadas: ${visitasCreadas}`);
      console.log(`      ✅ Visitas actualizadas: ${visitasActualizadas}`);
      console.log(`      📈 Total procesadas: ${visitasCreadas + visitasActualizadas}`);

    } catch (error) {
      console.error('❌ Error en sincronización automática:', error);
      this.stats.errores++;
    }
  }

  getStats(): SyncStats {
    return { ...this.stats };
  }

  async forzarSincronizacion() {
    console.log('🔄 Forzando sincronización manual...');
    await this.sincronizar();
  }

  // 🚀 OPTIMIZACIÓN: Intervalo dinámico basado en actividad
  private getSyncInterval(): number {
    if (this.consecutiveEmptySyncs >= 5) {
      // Si no hay cambios en 5 sincronizaciones consecutivas, reducir frecuencia
      return 120000; // 2 minutos
    } else if (this.consecutiveEmptySyncs >= 3) {
      // Si no hay cambios en 3 sincronizaciones consecutivas, reducir frecuencia
      return 60000; // 1 minuto
    } else {
      // Frecuencia normal cuando hay actividad
      return 30000; // 30 segundos
    }
  }

  // 🚀 OPTIMIZACIÓN: Reiniciar intervalo con nueva frecuencia
  private restartInterval() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = setInterval(async () => {
        await this.sincronizar();
      }, this.getSyncInterval());
    }
  }
}

// Instancia singleton del servicio
export const syncAutomaticoService = new SyncAutomaticoService();
