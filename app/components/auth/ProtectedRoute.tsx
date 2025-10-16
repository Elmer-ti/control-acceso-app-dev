'use client';
import { useEffect } from 'react';

// import { useRouter } from 'next/navigation'; // Comentado: imports no utilizados
// import { useAuth } from '@/app/context/AuthContext'; // Comentado: imports no utilizados
import PageLoader from '@/app/components/common/PageLoader';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

/**
 * Componente de protección de rutas
 * Verifica autenticación antes de mostrar el contenido
 */
export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  const router = useRouter();
  const { isAuthenticated, loading } = useAuth();

  useEffect(() => {
    // Si terminó de cargar y NO está autenticado, redirigir a login
    if (!loading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, loading, router]);

  // Mostrar loader mientras verifica autenticación
  if (loading) {
    return <PageLoader message="Verificando autenticación..." />;
  }

  // Si no está autenticado, no mostrar nada (está redirigiendo)
  if (!isAuthenticated) {
    return <PageLoader message="Redirigiendo..." />;
  }

  // Usuario autenticado, mostrar contenido
  return <>{children}</>;
}

