/**
 * API Route: Logout de Usuario
 * Migrado desde backend/src/controllers/authController.js
 */

// import { NextRequest, NextResponse } from 'next/server'; // Comentado: imports no utilizados
// import { supabaseAdmin } from '@/app/lib/supabase'; // Comentado: imports no utilizados
// import { verifyToken } from '@/app/lib/auth'; // Comentado: imports no utilizados

export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get('token')?.value;

    if (token) {
      const decoded = verifyToken(token);

      if (decoded) {
        // Registrar evento de auditoría
        const supabase = supabaseAdmin();
        await (supabase as any).from('auditoria').insert({
          usuario_id: decoded.userId,
          accion: 'Usuario cerró sesión',
          tabla_afectada: 'usuarios',
          registro_id: decoded.userId,
          ip_address: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || null,
          user_agent: request.headers.get('user-agent') || null,
        });

        console.log('✅ Logout exitoso para usuario ID:', decoded.userId);
      }
    }

    // Crear respuesta y eliminar cookie
    const response = NextResponse.json(
      {
        success: true,
        message: 'Logout exitoso',
      },
      { status: 200 }
    );

    // Eliminar cookie de token
    response.cookies.delete('token');

    return response;
  } catch (error) {
    console.error('❌ Error en logout:', error);

    // Aún así, eliminar la cookie
    const response = NextResponse.json(
      {
        success: true,
        message: 'Logout exitoso',
      },
      { status: 200 }
    );

    response.cookies.delete('token');

    return response;
  }
}

