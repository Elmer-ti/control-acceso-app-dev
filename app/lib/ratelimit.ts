/**
 * Rate Limiting Configuration
 * Protección contra ataques de fuerza bruta y abuso de APIs
 * 
 * Usando Upstash Redis para rate limiting distribuido
 */

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

// Verificar que las variables de entorno estén configuradas
const UPSTASH_REDIS_REST_URL = process.env.UPSTASH_REDIS_REST_URL;
const UPSTASH_REDIS_REST_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;

// Flag para habilitar/deshabilitar rate limiting
const RATE_LIMIT_ENABLED = process.env.RATE_LIMIT_ENABLED !== 'false';

// Crear cliente Redis solo si las credenciales están disponibles
let redis: Redis | null = null;

if (RATE_LIMIT_ENABLED && UPSTASH_REDIS_REST_URL && UPSTASH_REDIS_REST_TOKEN) {
  try {
    redis = new Redis({
      url: UPSTASH_REDIS_REST_URL,
      token: UPSTASH_REDIS_REST_TOKEN,
    });
  } catch (error) {
    console.warn('⚠️ Rate limiting deshabilitado: Error al conectar con Redis', error);
  }
}

/**
 * Rate limiter para intentos de login
 * Límite: 5 intentos por 10 segundos por IP
 */
export const loginRateLimiter = redis ? new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, "10 s"),
  analytics: true,
  prefix: "ratelimit:login",
}) : null;

/**
 * Rate limiter general para todas las APIs
 * Límite: 100 requests por minuto por IP
 */
export const apiRateLimiter = redis ? new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(100, "1 m"),
  analytics: true,
  prefix: "ratelimit:api",
}) : null;

/**
 * Rate limiter para creación de recursos (POST)
 * Límite: 30 requests por minuto por IP
 */
export const createRateLimiter = redis ? new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(30, "1 m"),
  analytics: true,
  prefix: "ratelimit:create",
}) : null;

/**
 * Rate limiter estricto para operaciones sensibles
 * Límite: 10 requests por minuto por IP
 */
export const strictRateLimiter = redis ? new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(10, "1 m"),
  analytics: true,
  prefix: "ratelimit:strict",
}) : null;

/**
 * Helper para extraer IP del request
 */
export function getClientIp(request: Request): string {
  // Intentar obtener IP de headers de proxy
  const forwarded = request.headers.get('x-forwarded-for');
  const realIp = request.headers.get('x-real-ip');
  const cfConnectingIp = request.headers.get('cf-connecting-ip'); // Cloudflare
  
  if (forwarded) {
    // x-forwarded-for puede contener múltiples IPs, tomar la primera
    return forwarded.split(',')[0].trim();
  }
  
  if (realIp) {
    return realIp.trim();
  }
  
  if (cfConnectingIp) {
    return cfConnectingIp.trim();
  }
  
  // Fallback a IP genérica (útil en desarrollo)
  return 'unknown';
}

/**
 * Helper para verificar rate limit
 * Retorna información sobre el límite y si fue excedido
 */
export async function checkRateLimit(
  rateLimiter: Ratelimit | null,
  identifier: string
): Promise<{
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
  retryAfter?: number;
}> {
  // Si rate limiting está deshabilitado, permitir siempre
  if (!rateLimiter) {
    return {
      success: true,
      limit: Infinity,
      remaining: Infinity,
      reset: Date.now(),
    };
  }

  try {
    const result = await rateLimiter.limit(identifier);
    
    return {
      success: result.success,
      limit: result.limit,
      remaining: result.remaining,
      reset: result.reset,
      retryAfter: result.success ? undefined : Math.ceil((result.reset - Date.now()) / 1000),
    };
  } catch (error) {
    console.error('Error al verificar rate limit:', error);
    
    // En caso de error, permitir el request pero loguear el error
    return {
      success: true,
      limit: 0,
      remaining: 0,
      reset: Date.now(),
    };
  }
}

/**
 * Helper para crear headers de rate limit (RFC 6585)
 */
export function getRateLimitHeaders(rateLimit: {
  limit: number;
  remaining: number;
  reset: number;
}): Record<string, string> {
  return {
    'X-RateLimit-Limit': rateLimit.limit.toString(),
    'X-RateLimit-Remaining': rateLimit.remaining.toString(),
    'X-RateLimit-Reset': rateLimit.reset.toString(),
  };
}

/**
 * Verificar si rate limiting está habilitado
 */
export function isRateLimitEnabled(): boolean {
  return RATE_LIMIT_ENABLED && redis !== null;
}

/**
 * Obtener estado de configuración de rate limiting
 */
export function getRateLimitStatus() {
  return {
    enabled: isRateLimitEnabled(),
    hasRedisUrl: !!UPSTASH_REDIS_REST_URL,
    hasRedisToken: !!UPSTASH_REDIS_REST_TOKEN,
    redisConnected: redis !== null,
  };
}

