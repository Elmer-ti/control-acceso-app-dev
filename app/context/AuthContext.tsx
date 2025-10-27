'use client';
import { useState, createContext, useContext, useEffect, useCallback, useMemo, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/app/lib/api-client';
interface User {
  id: number;
  username: string;
  nombre: string;
  apellido: string;
  email: string;
  rol_id: number;
  perfil_id: number;
  rol?: {
    nombre: string;
  };
  perfil?: {
    nombre: string;
  };
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<{ success: boolean; message?: string }>;
  register: (userData: RegisterData) => Promise<{ success: boolean; message?: string }>;
  forgotPassword: (identifier: string) => Promise<{ success: boolean; message?: string }>;
  resetPassword: (token: string, newPassword: string) => Promise<{ success: boolean; message?: string }>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
}

interface RegisterData {
  nombre: string;
  apellido: string;
  email: string;
  username: string;
  password: string;
  telefono?: string;
  direccion?: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // Verificar autenticación al cargar
  useEffect(() => {
    const verifyAuth = async () => {
      const storedToken = localStorage.getItem('token');
      
      if (!storedToken) {
        console.log('🔐 No hay token almacenado, usuario no autenticado');
        setLoading(false);
        return;
      }

      // Si ya estamos en la página de login, no verificar autenticación
      if (typeof window !== 'undefined' && window.location.pathname.includes('/login')) {
        console.log('🔐 Ya en página de login, saltando verificación');
        setLoading(false);
        return;
      }

      try {
        console.log('🔐 Verificando token de autenticación...');
        const response = await apiClient.get('/api/auth/verify', storedToken);
        
        if (response.success && response.data?.user) {
          console.log('✅ Token válido, usuario autenticado:', response.data.user.username);
          setUser(response.data.user);
          setToken(storedToken);
        } else {
          // Token inválido o respuesta no exitosa, limpiar silenciosamente
          console.log('⚠️ Token inválido o expirado, limpiando datos de autenticación');
          localStorage.removeItem('token');
          setToken(null);
          setUser(null);
        }
      } catch (error) {
        // Error 401 es normal cuando el token está expirado, no es un error crítico
        if (error && typeof error === 'object' && 'status' in error && error.status === 401) {
          console.log('⚠️ Token expirado, limpiando datos de autenticación');
        } else {
          console.error('❌ Error inesperado al verificar autenticación:', error);
        }
        
        // Limpiar datos de autenticación en caso de cualquier error
        localStorage.removeItem('token');
        setToken(null);
        setUser(null);
        
        // Solo redirigir si no estamos en login y es un error de red (no 401)
        if (typeof window !== 'undefined' && 
            !window.location.pathname.includes('/login') &&
            error && typeof error === 'object' && 'status' in error && error.status !== 401) {
          console.log('🔄 Error de red, redirigiendo a login...');
          window.location.href = '/login';
        }
      } finally {
        setLoading(false);
      }
    };

    verifyAuth();
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    try {
      const response = await apiClient.post('/api/auth/login', { username, password });
      
      if (response.success && response.data?.token && response.data?.user) {
        const { token: newToken, user: userData } = response.data;
        
        // Guardar en localStorage
        localStorage.setItem('token', newToken);
        
        // Actualizar estado
        setToken(newToken);
        setUser(userData);
        
        return { success: true };
      } else {
        return {
          success: false,
          message: response.error || 'Error al iniciar sesión',
        };
      }
    } catch (error) {
      console.error('Error en login:', error);
      console.error('Error details:', error);
      return {
        success: false,
        message: 'Error de conexión con el servidor. Verifica tu conexión a internet.',
      };
    }
  }, []);

  const register = useCallback(async (userData: RegisterData) => {
    try {
      const response = await apiClient.post('/api/auth/register', userData);
      
      if (response.success && response.data) {
        return {
          success: true,
          message: response.message || 'Usuario registrado exitosamente',
        };
      } else {
        return {
          success: false,
          message: response.message || response.error || 'Error al registrar usuario',
        };
      }
    } catch (error: any) {
      console.error('Error en registro:', error);
      return {
        success: false,
        message: error?.message || 'Error de conexión con el servidor. Verifica tu conexión a internet.',
      };
    }
  }, []);

  const forgotPassword = useCallback(async (identifier: string) => {
    try {
      // Determinar si es email o username
      const isEmail = identifier.includes('@');
      const body = isEmail ? { email: identifier } : { username: identifier };
      
      const response = await apiClient.post('/api/auth/forgot-password', body);
      
      return {
        success: response.success || false,
        message: response.message || 'Error al procesar la solicitud',
      };
    } catch (error: any) {
      console.error('Error en forgotPassword:', error);
      return {
        success: false,
        message: 'Error de conexión con el servidor. Verifica tu conexión a internet.',
      };
    }
  }, []);

  const resetPassword = useCallback(async (token: string, newPassword: string) => {
    try {
      const response = await apiClient.post('/api/auth/reset-password', { token, newPassword });
      
      return {
        success: response.success || false,
        message: response.message || 'Error al resetear la contraseña',
      };
    } catch (error: any) {
      console.error('Error en resetPassword:', error);
      return {
        success: false,
        message: error?.message || 'Error de conexión con el servidor. Verifica tu conexión a internet.',
      };
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      // 🚀 Limpiar estado INMEDIATAMENTE antes de hacer la llamada
      setToken(null);
      setUser(null);
      localStorage.removeItem('token');
      
      // Intentar notificar al servidor (opcional, no bloquear si falla)
      if (token) {
        await apiClient.post('/api/auth/logout', {}, token).catch(() => {
          // Ignorar errores de logout en el servidor
        });
      }
    } catch (error) {
      console.error('Error en logout:', error);
    } finally {
      // Asegurar que todo esté limpio
      localStorage.removeItem('token');
      setToken(null);
      setUser(null);
      
      // Redirigir después de un pequeño delay para asegurar que el estado se actualizó
      setTimeout(() => {
        router.push('/login');
      }, 100);
    }
  }, [token, router]);

  // 🚀 OPTIMIZACIÓN: Memoizar el valor del contexto para evitar re-renders innecesarios
  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      login,
      register,
      forgotPassword,
      resetPassword,
      logout,
      isAuthenticated: !!user && !!token,
    }),
    [user, token, loading, login, register, forgotPassword, resetPassword, logout]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth debe ser usado dentro de un AuthProvider');
  }
  return context;
}

