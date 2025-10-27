/**
 * Middleware de Next.js
 * Protección de rutas y autenticación
 */

import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/app/lib/auth';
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

export function middleware(request: NextRequest) {
  // 🚀 LOGS DE IDENTIFICACIÓN DEL MIDDLEWARE ACTUAL
  console.log('🚀 ===========================================');
  console.log('🚀 MIDDLEWARE - CONTROLACCESO V2');
  console.log('🚀 ===========================================');
  console.log('🚀 Ruta: ' + request.nextUrl.pathname);
  console.log('🚀 Fecha: ' + new Date().toLocaleString());
  console.log('🚀 User-Agent: ' + request.headers.get('user-agent'));
  console.log('🚀 ===========================================');

  const { pathname } = request.nextUrl;

  // Manejar CORS para requests de API
  if (pathname.startsWith('/api/')) {
    const response = NextResponse.next();
    response.headers.set('Access-Control-Allow-Origin', '*');
    response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
    response.headers.set('Access-Control-Allow-Credentials', 'true');
    
    // Manejar preflight requests
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 200, headers: response.headers });
    }
    
    return response;
  }

  // Si es una ruta pública, permitir acceso
  if (publicPaths.some((path) => pathname.startsWith(path))) {
    return NextResponse.next();
  }

  // Si es una ruta protegida, verificar autenticación
  if (protectedPaths.some((path) => pathname.startsWith(path))) {
    const token = request.cookies.get('token')?.value;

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

    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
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

