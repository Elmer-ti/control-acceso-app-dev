// Datos mock para la funcionalidad de residentes
// TODO: Reemplazar con datos reales de la base de datos

export interface Notificacion {
  id: number;
  titulo: string;
  mensaje: string;
  fecha: string;
  leida: boolean;
  tipo: 'visita' | 'entrega' | 'sistema';
}

// Notificaciones mock
const notificacionesMock: Notificacion[] = [
  {
    id: 1,
    titulo: 'Nueva visita programada',
    mensaje: 'Tienes una visita programada para mañana a las 10:00 AM',
    fecha: new Date().toISOString(),
    leida: false,
    tipo: 'visita',
  },
  {
    id: 2,
    titulo: 'Entrega pendiente',
    mensaje: 'Hay una entrega pendiente de aprobación',
    fecha: new Date().toISOString(),
    leida: false,
    tipo: 'entrega',
  },
];

/**
 * Obtiene las notificaciones no leídas
 */
export function getNotificacionesNoLeidas(): Notificacion[] {
  return notificacionesMock.filter(n => !n.leida);
}

/**
 * Obtiene todas las notificaciones
 */
export function getAllNotificaciones(): Notificacion[] {
  return notificacionesMock;
}

/**
 * Marca una notificación como leída
 */
export function marcarNotificacionLeida(id: number): void {
  const notificacion = notificacionesMock.find(n => n.id === id);
  if (notificacion) {
    notificacion.leida = true;
  }
}

