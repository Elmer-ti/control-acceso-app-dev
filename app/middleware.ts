/**
 * Middleware de Next.js
 * Protección de rutas, autenticación y rate limiting
 */

import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/app/lib/auth';
import { apiRateLimiter, getClientIp, checkRateLimit, getRateLimitHeaders } from '@/app/lib/ratelimit';
// Rutas que no requieren autenticación
const publicPaths = [
  '/login', 
  '/register',
  '/forgot-password',
  '/reset-password',
  '/api/auth/login', 
  '/api/auth/register',
  '/api/auth/forgot-password',
  '/api/auth/reset-password'
];

// Rutas que requieren autenticación
const protectedPaths = [
  '/dashboard',
  '/usuarios',
  '/visitas',
  '/residentes',
  '/bitacora',
  '/api/users',
  '/api/visitas',
  '/api/visitas-externas',
  '/api/access',
  '/api/residentes',
  '/api/bitacora',
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Manejar preflight requests CORS
  if (pathname.startsWith('/api/') && request.method === 'OPTIONS') {
    const response = new Response(null, { status: 200 });
    response.headers.set('Access-Control-Allow-Origin', '*');
    response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
    response.headers.set('Access-Control-Allow-Credentials', 'true');
    return response;
  }

  // 🛡️ RATE LIMITING: Aplicar a todas las rutas API (excepto auth que tiene su propio límite)
  if (pathname.startsWith('/api/') && !pathname.startsWith('/api/auth/')) {
    const ip = getClientIp(request);
    const rateLimit = await checkRateLimit(apiRateLimiter, ip);

    if (!rateLimit.success) {
      const response = NextResponse.json(
        {
          success: false,
          error: 'Rate limit exceeded',
          message: 'Demasiadas peticiones. Intenta de nuevo más tarde.',
          retryAfter: rateLimit.retryAfter,
        },
        {
          status: 429,
          headers: {
            ...getRateLimitHeaders(rateLimit),
            'Retry-After': (rateLimit.retryAfter || 60).toString(),
          },
        }
      );
      return response;
    }
  }

  // Si es una ruta pública, permitir acceso
  const isPublic = publicPaths.some((path) => pathname.startsWith(path));
  if (isPublic) {
    return NextResponse.next();
  }

  // Si es una ruta protegida, verificar autenticación
  const isProtected = protectedPaths.some((path) => pathname.startsWith(path));
  
  if (isProtected) {
    // Intentar obtener token de cookies o del header Authorization
    let token = request.cookies.get('token')?.value;
    
    // Si no hay token en cookies, buscar en header Authorization
    if (!token) {
      const authHeader = request.headers.get('authorization');
      if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.substring(7);
      }
    }

    // Si no hay token, redirigir a login (solo para rutas de página, no API)
    if (!token) {
      if (!pathname.startsWith('/api')) {
        const loginUrl = new URL('/login', request.url);
        loginUrl.searchParams.set('redirect', pathname);
        return NextResponse.redirect(loginUrl);
      }

      // Para rutas API, retornar 401
      return NextResponse.json(
        { success: false, error: 'No autenticado', message: 'Token de autenticación requerido' },
        { status: 401 }
      );
    }

    // Verificar que el token sea válido
    const decoded = verifyToken(token);
    if (!decoded) {
      // Token inválido o expirado
      if (!pathname.startsWith('/api')) {
        const response = NextResponse.redirect(new URL('/login', request.url));
        response.cookies.delete('token'); // Limpiar cookie inválida
        return response;
      }

      // Para rutas API, retornar 401
      const response = NextResponse.json(
        { success: false, error: 'Token inválido', message: 'Token expirado o inválido' },
        { status: 401 }
      );
      response.cookies.delete('token');
      return response;
    }

    // Token válido, agregar información del usuario al request
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-user-id', decoded.userId.toString());
    requestHeaders.set('x-user-rol', decoded.rol_id.toString());
    requestHeaders.set('x-user-perfil', decoded.perfil_id.toString());

    const response = NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });

    // Agregar headers CORS a la respuesta si es una ruta API
    if (pathname.startsWith('/api/')) {
      response.headers.set('Access-Control-Allow-Origin', '*');
      response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
      response.headers.set('Access-Control-Allow-Credentials', 'true');
    }

    return response;
  }

  // Para otras rutas, permitir acceso
  return NextResponse.next();
}

// Configurar en qué rutas se debe ejecutar el middleware
export const config = {
  matcher: [
    /*
     * Ejecutar en todas las rutas excepto:
     * - _next/static (archivos estáticos)
     * - _next/image (optimización de imágenes)
     * - favicon.ico (favicon)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|public).*)',
  ],
};
