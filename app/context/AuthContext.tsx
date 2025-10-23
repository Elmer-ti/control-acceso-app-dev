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
  logout: () => Promise<void>;
  isAuthenticated: boolean;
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
        setLoading(false);
        return;
      }

      // Si ya estamos en la página de login, no verificar autenticación
      if (typeof window !== 'undefined' && window.location.pathname.includes('/login')) {
        setLoading(false);
        return;
      }

      try {
        const response = await apiClient.get('/api/auth/verify', storedToken);
        
        if (response.success && response.data?.user) {
          setUser(response.data.user);
          setToken(storedToken);
        } else {
          // Token inválido o respuesta no exitosa, limpiar
          console.log('🔐 Token inválido o respuesta no exitosa:', response.message);
          localStorage.removeItem('token');
          setToken(null);
          setUser(null);
        }
      } catch (error) {
        console.error('❌ Error al verificar autenticación:', error);
        
        // Limpiar datos de autenticación en caso de error
        localStorage.removeItem('token');
        setToken(null);
        setUser(null);
        
        // Solo redirigir si no estamos en login y no es un error de red
        if (typeof window !== 'undefined' && 
            !window.location.pathname.includes('/login') &&
            error && typeof error === 'object' && 'status' in error && error.status === 401) {
          console.log('🔄 Error 401, redirigiendo a login...');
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
      logout,
      isAuthenticated: !!user && !!token,
    }),
    [user, token, loading, login, logout]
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

