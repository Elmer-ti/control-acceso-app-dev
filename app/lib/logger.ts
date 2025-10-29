/**
 * Logger profesional con Pino
 * Reemplaza console.log para producción
 * 
 * USO:
 * import logger from '@/app/lib/logger';
 * 
 * logger.info('Mensaje informativo', { data: 'extra' });
 * logger.error('Error crítico', { error });
 * logger.warn('Advertencia', { userId: 123 });
 * logger.debug('Debug info (solo en desarrollo)');
 */

import pino from 'pino';

// Determinar si estamos en producción
const isProduction = process.env.NODE_ENV === 'production';

// Configuración del logger
const logger = pino({
  // Nivel de log (debug, info, warn, error)
  level: process.env.LOG_LEVEL || (isProduction ? 'info' : 'debug'),
  
  // En desarrollo, usar formateo bonito
  transport: !isProduction ? {
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'HH:MM:ss',
      ignore: 'pid,hostname',
      singleLine: false,
    },
  } : undefined,
  
  // Configuración base
  base: {
    env: process.env.NODE_ENV || 'development',
  },
  
  // Serializers para objetos sensibles
  serializers: {
    error: pino.stdSerializers.err,
    req: (req) => ({
      id: req.id,
      method: req.method,
      url: req.url,
      // NO loguear headers completos (pueden contener tokens)
    }),
    res: (res) => ({
      statusCode: res.statusCode,
    }),
  },
  
  // Timestamp personalizado
  timestamp: pino.stdTimeFunctions.isoTime,
  
  // Redactar información sensible automáticamente
  redact: {
    paths: [
      'password',
      'password_hash',
      'token',
      'access_token',
      'refresh_token',
      'authorization',
      'cookie',
      'jwt',
      '*.password',
      '*.token',
      '*.authorization',
    ],
    remove: true, // Eliminar completamente campos sensibles
  },
});

// Exportar logger con métodos tipados
export default logger;

// Helpers para casos comunes
export const loggers = {
  /**
   * Log de autenticación
   */
  auth: (message: string, data?: Record<string, any>) => {
    logger.info({ module: 'auth', ...data }, message);
  },

  /**
   * Log de API
   */
  api: (message: string, data?: Record<string, any>) => {
    logger.info({ module: 'api', ...data }, message);
  },

  /**
   * Log de base de datos
   */
  db: (message: string, data?: Record<string, any>) => {
    logger.info({ module: 'database', ...data }, message);
  },

  /**
   * Log de seguridad (siempre se registra)
   */
  security: (message: string, data?: Record<string, any>) => {
    logger.warn({ module: 'security', ...data }, `[SECURITY] ${message}`);
  },

  /**
   * Log de performance
   */
  perf: (message: string, duration: number, data?: Record<string, any>) => {
    logger.info({ module: 'performance', duration, ...data }, message);
  },
};

/**
 * Wrapper para medir tiempo de ejecución
 */
export function measureTime<T>(
  operation: string,
  fn: () => T | Promise<T>
): T | Promise<T> {
  const start = Date.now();
  
  try {
    const result = fn();
    
    if (result instanceof Promise) {
      return result.then((data) => {
        const duration = Date.now() - start;
        loggers.perf(operation, duration);
        return data;
      }).catch((error) => {
        const duration = Date.now() - start;
        logger.error({ operation, duration, error }, `${operation} failed`);
        throw error;
      }) as T;
    }
    
    const duration = Date.now() - start;
    loggers.perf(operation, duration);
    return result;
  } catch (error) {
    const duration = Date.now() - start;
    logger.error({ operation, duration, error }, `${operation} failed`);
    throw error;
  }
}

/**
 * Logger para requests HTTP
 */
export function logRequest(
  method: string,
  path: string,
  statusCode: number,
  duration: number,
  extra?: Record<string, any>
) {
  const level = statusCode >= 500 ? 'error' : statusCode >= 400 ? 'warn' : 'info';
  logger[level](
    {
      http: {
        method,
        path,
        statusCode,
        duration,
      },
      ...extra,
    },
    `${method} ${path} ${statusCode} ${duration}ms`
  );
}

/**
 * Logger para errores con contexto
 */
export function logError(error: Error | unknown, context?: Record<string, any>) {
  if (error instanceof Error) {
    logger.error(
      {
        error: {
          name: error.name,
          message: error.message,
          stack: isProduction ? undefined : error.stack,
        },
        ...context,
      },
      error.message
    );
  } else {
    logger.error({ error, ...context }, 'Unknown error occurred');
  }
}

