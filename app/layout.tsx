import type { Metadata } from "next";
import "./globals.css";
// import { AuthProvider } from "./context/AuthContext"; // Comentado: imports no utilizados
// import { ToastProvider } from "./components/common/Toast"; // Comentado: imports no utilizados
import SupabaseErrorBoundary from "./components/common/SupabaseErrorBoundary";
// import { AppRouterCacheProvider } from '@mui/material-nextjs/v15-appRouter'; // Comentado: imports no utilizados
// import { ThemeProvider } from '@mui/material/styles'; // Comentado: imports no utilizados
import CssBaseline from '@mui/material/CssBaseline';
import theme from './lib/theme';

export const metadata: Metadata = {
  title: "ControlAcceso V2 - Sistema de Control de Acceso",
  description: "Sistema de Control de Acceso desarrollado con Next.js 15 + Supabase",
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
