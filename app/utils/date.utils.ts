/**
 * Utilidades para manejo de fechas en zona horaria local
 * Sistema de Control de Acceso V2
 * 
 * Estas utilidades aseguran que las fechas se manejen correctamente
 * en la zona horaria local del servidor, evitando desfases UTC
 */

/**
 * Obtiene la fecha en formato YYYY-MM-DD en zona horaria local
 * @param date - Fecha a convertir
 * @returns String en formato YYYY-MM-DD
 */
export const getLocalDateString = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Obtiene la hora en formato HH:MM:SS en zona horaria local
 * @param date - Fecha a convertir
 * @returns String en formato HH:MM:SS
 */
export const getLocalTimeString = (date: Date): string => {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
};

/**
 * Obtiene la fecha y hora actual en zona horaria local
 * @returns Objeto con fecha y hora en formato local
 */
export const getCurrentLocalDateTime = () => {
  const now = new Date();
  return {
    fecha: getLocalDateString(now),
    hora: getLocalTimeString(now)
  };
};

/**
 * Parsea una fecha de entradasalida y la convierte a formato local
 * @param fechaString - Fecha en formato ISO o string
 * @returns Objeto con fecha y hora normalizadas
 */
export const parseEntradasalidaDate = (fechaString: string): { fecha: string; hora: string } => {
  try {
    // Validar que tengamos un string válido
    if (!fechaString || typeof fechaString !== 'string') {
      const now = new Date();
      return {
        fecha: getLocalDateString(now),
        hora: getLocalTimeString(now)
      };
    }

    // CORREGIDO: Extraer fecha y hora directamente del string sin conversión UTC
    // Esto evita que fechas del día X se conviertan al día X+1 por diferencias de zona horaria
    
    // Si el string ya está en formato ISO (YYYY-MM-DDTHH:MM:SS)
    if (fechaString.includes('T')) {
      const [fechaParte, horaParte] = fechaString.split('T');
      const fecha = fechaParte; // YYYY-MM-DD
      // Remover información de zona horaria si existe (+ o - al final)
      const horaLimpia = horaParte.split(/[+-]/)[0].split('.')[0]; // HH:MM:SS
      
      return {
        fecha: fecha,
        hora: horaLimpia
      };
    }
    
    // Si no está en formato ISO, intentar crear objeto Date y usar zona horaria local
    const date = new Date(fechaString);
    
    // Validar que la fecha sea válida
    if (isNaN(date.getTime())) {
      const now = new Date();
      return {
        fecha: getLocalDateString(now),
        hora: getLocalTimeString(now)
      };
    }
    
    // Usar funciones de fecha local en lugar de toISOString()
    const fecha = getLocalDateString(date);
    const hora = getLocalTimeString(date);
    
    return {
      fecha: fecha,
      hora: hora
    };
  } catch (error) {
    const now = new Date();
    return {
      fecha: getLocalDateString(now),
      hora: getLocalTimeString(now)
    };
  }
};

/**
 * Crea un rango de fechas para consultas de "hoy"
 * @returns Objeto con fecha de inicio y fin del día actual
 */
export const getTodayDateRange = () => {
  const hoy = new Date();
  const startDate = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 0, 0, 0, 0);
  const endDate = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + 1, 0, 0, 0, 0);
  
  return {
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
    fechaHoy: getLocalDateString(hoy)
  };
};

/**
 * Valida si una fecha está en el rango de hoy
 * @param fechaString - Fecha a validar
 * @returns true si la fecha es de hoy
 */
export const isToday = (fechaString: string): boolean => {
  const hoy = getLocalDateString(new Date());
  return fechaString === hoy;
};

/**
 * Convierte una fecha ISO a formato local para mostrar
 * @param isoString - Fecha en formato ISO
 * @returns Fecha formateada para mostrar
 */
export const formatDateForDisplay = (isoString: string): string => {
  try {
    const date = new Date(isoString);
    return date.toLocaleDateString('es-ES', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch (error) {
    console.error('❌ Error formateando fecha para mostrar:', isoString, error);
    return 'Fecha inválida';
  }
};

/**
 * Normaliza una fecha de visita para almacenamiento
 * @param fechaInput - Fecha de entrada (puede ser string o Date)
 * @returns Fecha normalizada en formato YYYY-MM-DD
 */
export const normalizeVisitaDate = (fechaInput: string | Date): string => {
  try {
    const date = typeof fechaInput === 'string' ? new Date(fechaInput) : fechaInput;
    
    if (isNaN(date.getTime())) {
      console.warn('⚠️ Fecha inválida en normalizeVisitaDate:', fechaInput);
      return getLocalDateString(new Date());
    }
    
    return getLocalDateString(date);
  } catch (error) {
    console.error('❌ Error normalizando fecha de visita:', fechaInput, error);
    return getLocalDateString(new Date());
  }
};

/**
 * Normaliza una hora de visita para almacenamiento
 * @param horaInput - Hora de entrada (puede ser string o Date)
 * @returns Hora normalizada en formato HH:MM
 */
export const normalizeVisitaTime = (horaInput: string | Date): string => {
  try {
    let date: Date;
    
    if (typeof horaInput === 'string') {
      // Si es string, intentar parsear como hora
      if (horaInput.includes(':')) {
        const [hours, minutes] = horaInput.split(':').map(Number);
        date = new Date();
        date.setHours(hours, minutes, 0, 0);
      } else {
        date = new Date(horaInput);
      }
    } else {
      date = horaInput;
    }
    
    if (isNaN(date.getTime())) {
      console.warn('⚠️ Hora inválida en normalizeVisitaTime:', horaInput);
      return getLocalTimeString(new Date());
    }
    
    return getLocalTimeString(date);
  } catch (error) {
    console.error('❌ Error normalizando hora de visita:', horaInput, error);
    return getLocalTimeString(new Date());
  }
};
