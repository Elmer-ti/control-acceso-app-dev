/**
 * Funciones de Autenticación
 * Sistema personalizado con bcryptjs + JWT (migrado desde Express)
 */

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// 🔒 SEGURIDAD: JWT_SECRET es OBLIGATORIO (no fallback)
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error(
    '🚨 CRITICAL: JWT_SECRET is required. Set it in your environment variables.\n' +
    'Generate a secure secret with: openssl rand -base64 32'
  );
}

// 🔧 Fix: Limpiar JWT_EXPIRES_IN de espacios y validar formato
const JWT_EXPIRES_IN = (process.env.JWT_EXPIRES_IN || '24h').trim();

// =====================================================
// FUNCIONES DE HASH DE CONTRASEÑAS
// =====================================================

/**
 * Hashea una contraseña usando bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 10;
  return await bcrypt.hash(password, saltRounds);
}

/**
 * Compara una contraseña en texto plano con su hash
 */
export async function comparePasswords(
  plainPassword: string,
  hashedPassword: string
): Promise<boolean> {
  return await bcrypt.compare(plainPassword, hashedPassword);
}

// =====================================================
// FUNCIONES DE JWT
// =====================================================

export interface JWTPayload {
  userId: number;
  username: string;
  email: string;
  rol_id: number;
  perfil_id: number;
}

/**
 * Genera un token JWT para un usuario
 */
export function generateToken(payload: JWTPayload): string {
  try {
    // 🔧 Fix: Validar y limpiar expiresIn
    const expiresIn = JWT_EXPIRES_IN.trim();
    
    // Validar que sea un formato válido (número o string tipo "24h", "7d", etc.)
    if (!expiresIn || expiresIn === '') {
      console.warn('JWT_EXPIRES_IN vacío, usando 24h por defecto');
      return jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' }) as string;
    }
    
    return jwt.sign(payload, JWT_SECRET, { expiresIn } as jwt.SignOptions) as string;
  } catch (error) {
    console.error('❌ Error generando token:', error);
    // Fallback: usar 24h si hay error
    console.log('⚠️ Usando expiresIn por defecto: 24h');
    return jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' }) as string;
  }
}

/**
 * Verifica y decodifica un token JWT
 */
export function verifyToken(token: string): JWTPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET as jwt.Secret) as JWTPayload;
    return decoded;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      console.log('⚠️ Token expirado, redirigiendo a login');
      return null;
    } else if (error instanceof jwt.JsonWebTokenError) {
      console.log('⚠️ Token inválido, redirigiendo a login');
      return null;
    } else {
      console.error('❌ Error verificando token:', error);
      return null;
    }
  }
}

/**
 * Extrae el token del header Authorization
 */
export function extractTokenFromHeader(authHeader: string | null): string | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.substring(7); // Remover "Bearer "
}

// =====================================================
// VALIDACIONES
// =====================================================

/**
 * Valida formato de email
 */
export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Valida fortaleza de contraseña
 * Requisitos: mínimo 8 caracteres, al menos una mayúscula, una minúscula y un número
 */
export function validatePassword(password: string): {
  isValid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (password.length < 8) {
    errors.push('La contraseña debe tener al menos 8 caracteres');
  }

  if (!/[A-Z]/.test(password)) {
    errors.push('La contraseña debe tener al menos una letra mayúscula');
  }

  if (!/[a-z]/.test(password)) {
    errors.push('La contraseña debe tener al menos una letra minúscula');
  }

  if (!/[0-9]/.test(password)) {
    errors.push('La contraseña debe tener al menos un número');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Valida username
 * Requisitos: 3-50 caracteres, solo alfanuméricos y guiones bajos
 */
export function validateUsername(username: string): {
  isValid: boolean;
  error: string | null;
} {
  if (username.length < 3) {
    return { isValid: false, error: 'El username debe tener al menos 3 caracteres' };
  }

  if (username.length > 50) {
    return { isValid: false, error: 'El username no puede tener más de 50 caracteres' };
  }

  if (!/^[a-zA-Z0-9_]+$/.test(username)) {
    return {
      isValid: false,
      error: 'El username solo puede contener letras, números y guiones bajos',
    };
  }

  return { isValid: true, error: null };
}

// =====================================================
// UTILIDADES DE SESIÓN
// =====================================================

/**
 * Genera un token de sesión único
 */
export function generateSessionToken(): string {
  try {
    const expiresIn = JWT_EXPIRES_IN.trim() || '24h';
    return jwt.sign(
      { sessionId: Math.random().toString(36).substring(7) },
      JWT_SECRET,
      { expiresIn } as jwt.SignOptions
    ) as string;
  } catch (error) {
    console.error('❌ Error generando session token:', error);
    return jwt.sign(
      { sessionId: Math.random().toString(36).substring(7) },
      JWT_SECRET,
      { expiresIn: '24h' }
    ) as string;
  }
}

/**
 * Calcula la fecha de expiración de una sesión
 */
export function getSessionExpiration(hoursFromNow: number = 24): Date {
  const now = new Date();
  now.setHours(now.getHours() + hoursFromNow);
  return now;
}

/**
 * Verifica si una sesión está expirada
 */
export function isSessionExpired(expiresAt: string | Date): boolean {
  const expirationDate = typeof expiresAt === 'string' ? new Date(expiresAt) : expiresAt;
  return expirationDate < new Date();
}

