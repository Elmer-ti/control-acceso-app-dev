import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./components/common/Toast";
import SupabaseErrorBoundary from "./components/common/SupabaseErrorBoundary";
import { AppRouterCacheProvider } from '@mui/material-nextjs/v15-appRouter';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import theme from './lib/theme';
// import './lib/sync-initializer'; // Inicializar servicio de sincronización automática - Movido a middleware

export const metadata: Metadata = {
  title: "AccessHub - Sistema de Gestión de Accesos",
  description: "AccessHub es un sistema integral de gestión de accesos desarrollado con Next.js 15 + Supabase",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body>
        <AppRouterCacheProvider>
          <ThemeProvider theme={theme}>
            <CssBaseline />
            <SupabaseErrorBoundary>
              <ToastProvider>
                <AuthProvider>
                  {children}
                </AuthProvider>
              </ToastProvider>
            </SupabaseErrorBoundary>
          </ThemeProvider>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
