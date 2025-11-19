/**
 * Servicio de Sincronización Automática
 * Sincroniza automáticamente entradasalida -> visitas
 */

import { supabaseAdmin } from '@/app/lib/supabase';
import { dashboardService } from '@/app/services/dashboard.service';
import { getLocalDateString, getLocalTimeString } from '@/app/utils/date.utils';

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

      const supabase = supabaseAdmin;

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
          const fechaVisita = getLocalDateString(fechaRegistro);
          // Asegurar formato HH:MM:SS (con segundos)
          const horaEntrada = getLocalTimeString(fechaRegistro);

          // 🚀 NUEVO: Buscar si el RUT pertenece a un residente
          const { data: residente, error: errorResidente } = await supabase
            .from('residentes')
            .select('id, nombre, apellido_paterno, apellido_materno, telefono')
            .eq('documento', registro.rut.trim())
            .eq('estado', 'activo')
            .limit(1)
            .single();

          let nombreVisitante: string;
          let residenteId: number;
          let telefonoVisitante: string;
          let observaciones: string;

          if (residente && !errorResidente) {
            // Es un residente, usar su información
            nombreVisitante = `${residente.nombre} ${residente.apellido_paterno}${residente.apellido_materno ? ' ' + residente.apellido_materno : ''}`;
            residenteId = residente.id;
            telefonoVisitante = residente.telefono || '';
            observaciones = `Residente - Sincronizado automáticamente desde entradasalida - ID: ${registro.id} - Tipo: ${registro.i_o} - Fecha original: ${registro.fecha}`;
          } else {
            // No es residente, usar valores por defecto
            nombreVisitante = 'Visitante';
            residenteId = 1; // ID temporal para visitantes
            telefonoVisitante = '';
            observaciones = `Sincronizado automáticamente desde entradasalida - ID: ${registro.id} - Tipo: ${registro.i_o} - Fecha original: ${registro.fecha}`;
          }

          // 🚀 LÓGICA CORREGIDA: Actualizar visita activa si existe, crear nueva solo si no existe
          const esEntrada = registro.i_o === 'ENTRADA' || registro.i_o === 'I';
          const esSalida = registro.i_o === 'SALIDA' || registro.i_o === 'O';

          if (esEntrada) {
            // CASO 1: Es una ENTRADA
            // Buscar si ya existe una visita activa para este RUT en la misma fecha
            const { data: visitaActiva, error: errorBuscar } = await supabase
              .from('visitas')
              .select('id')
              .eq('documento_visitante', registro.rut.trim())
              .eq('fecha_visita', fechaVisita)
              .eq('estado', 'activa')
              .limit(1)
              .single();

            if (errorBuscar && errorBuscar.code !== 'PGRST116') {
              // Error real (no es "no encontrado")
              console.error(`   ❌ Error buscando visita activa para RUT ${registro.rut}:`, errorBuscar);
              this.stats.errores++;
              continue;
            }

            if (visitaActiva) {
              // Ya existe una visita activa, no crear duplicado
              console.log(`   ℹ️ Visita activa ya existe para RUT ${registro.rut}, omitiendo creación`);
              continue;
            }

            // No existe visita activa, crear una nueva
            const { error: errorInsert } = await supabase
              .from('visitas')
              .insert({
                residente_id: residenteId,
                nombre_visitante: nombreVisitante,
                documento_visitante: registro.rut,
                tipo_documento: 'RUN',
                telefono_visitante: telefonoVisitante,
                fecha_visita: fechaVisita,
                hora_entrada: horaEntrada,
                estado: 'activa',
                observaciones: observaciones,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
              });

            if (errorInsert) {
              console.error(`   ❌ Error creando visita para RUT ${registro.rut}:`, errorInsert);
              this.stats.errores++;
            } else {
              const tipoPersona = residente && !errorResidente ? 'Residente' : 'Visitante';
              console.log(`   ✅ Nueva visita creada para ${tipoPersona} ${nombreVisitante} (RUT: ${registro.rut}, ENTRADA)`);
              visitasCreadas++;
            }

          } else if (esSalida) {
            // CASO 2: Es una SALIDA
            // Primero verificar si este registro de entradasalida ya fue procesado
            // Buscar visitas que tengan este ID en las observaciones
            const { data: visitaExistente } = await supabase
              .from('visitas')
              .select('id, hora_salida, estado')
              .ilike('observaciones', `%ID: ${registro.id}%`)
              .limit(1)
              .maybeSingle();

            if (visitaExistente) {
              // Este registro ya fue procesado, omitir
              console.log(`   ℹ️ Registro de entradasalida ${registro.id} ya fue procesado (visita ${visitaExistente.id}), omitiendo`);
              continue;
            }

            // Buscar si existe una visita completada para este RUT en la misma fecha con hora de salida similar
            // Esto detecta casos donde la salida se registró desde la interfaz
            const horaSalidaRegistro = horaEntrada; // La hora del registro es la hora de salida
            const { data: visitaCompletada } = await supabase
              .from('visitas')
              .select('id, hora_entrada, hora_salida, estado')
              .eq('documento_visitante', registro.rut.trim())
              .eq('fecha_visita', fechaVisita)
              .eq('estado', 'completada')
              .not('hora_salida', 'is', null)
              .order('created_at', { ascending: false })
              .limit(1)
              .maybeSingle();

            // Si hay una visita completada con salida, verificar si la hora coincide (margen de 2 minutos)
            if (visitaCompletada && visitaCompletada.hora_salida) {
              const horaSalidaExistente = visitaCompletada.hora_salida;
              // Comparar horas (formato HH:MM:SS)
              const [h1, m1] = horaSalidaRegistro.split(':').map(Number);
              const [h2, m2] = horaSalidaExistente.split(':').map(Number);
              const minutosRegistro = h1 * 60 + m1;
              const minutosExistente = h2 * 60 + m2;
              const diferenciaMinutos = Math.abs(minutosRegistro - minutosExistente);

              if (diferenciaMinutos <= 2) {
                // La salida ya está registrada (probablemente desde la interfaz), omitir
                console.log(`   ℹ️ Salida ya registrada para RUT ${registro.rut} en visita ${visitaCompletada.id} (diferencia: ${diferenciaMinutos} min), omitiendo`);
                continue;
              }
            }

            // Buscar si existe una visita activa para este RUT en la misma fecha
            const { data: visitaActiva, error: errorBuscar } = await supabase
              .from('visitas')
              .select('id, hora_entrada, hora_salida, estado, observaciones')
              .eq('documento_visitante', registro.rut.trim())
              .eq('fecha_visita', fechaVisita)
              .eq('estado', 'activa')
              .is('hora_salida', null) // Asegurar que no tenga salida ya registrada
              .order('created_at', { ascending: false })
              .limit(1)
              .maybeSingle();

            if (errorBuscar) {
              // Error real
              console.error(`   ❌ Error buscando visita activa para RUT ${registro.rut}:`, errorBuscar);
              this.stats.errores++;
              continue;
            }

            if (visitaActiva && !visitaActiva.hora_salida) {
              // Existe visita activa sin salida, ACTUALIZARLA en vez de crear nueva
              const observacionesActualizadas = (visitaActiva.observaciones || '') + ' | ' + observaciones;
              const { error: errorUpdate } = await supabase
                .from('visitas')
                .update({
                  hora_salida: horaEntrada, // La hora del registro es la hora de salida
                  estado: 'completada',
                  observaciones: observacionesActualizadas,
                  updated_at: new Date().toISOString()
                })
                .eq('id', visitaActiva.id);

              if (errorUpdate) {
                console.error(`   ❌ Error actualizando visita ${visitaActiva.id} para RUT ${registro.rut}:`, errorUpdate);
                this.stats.errores++;
              } else {
                const tipoPersona = residente && !errorResidente ? 'Residente' : 'Visitante';
                console.log(`   ✅ Visita actualizada (salida registrada) para ${tipoPersona} ${nombreVisitante} (RUT: ${registro.rut}, SALIDA)`);
                visitasActualizadas++;
              }
            } else {
              // No existe visita activa, crear una visita completada directamente
              const { error: errorInsert } = await supabase
                .from('visitas')
                .insert({
                  residente_id: residenteId,
                  nombre_visitante: nombreVisitante,
                  documento_visitante: registro.rut,
                  tipo_documento: 'RUN',
                  telefono_visitante: telefonoVisitante,
                  fecha_visita: fechaVisita,
                  hora_entrada: null, // No hay entrada previa
                  hora_salida: horaEntrada, // La hora del registro es la hora de salida
                  estado: 'completada',
                  observaciones: observaciones + ' - Salida registrada sin entrada previa',
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString()
                });

              if (errorInsert) {
                console.error(`   ❌ Error creando visita completada para RUT ${registro.rut}:`, errorInsert);
                this.stats.errores++;
              } else {
                const tipoPersona = residente && !errorResidente ? 'Residente' : 'Visitante';
                console.log(`   ✅ Nueva visita completada creada (sin entrada previa) para ${tipoPersona} ${nombreVisitante} (RUT: ${registro.rut}, SALIDA)`);
                visitasCreadas++;
              }
            }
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
