'use client';

import Navbar from '@/app/components/layout/Navbar';
import Sidebar from '@/app/components/layout/Sidebar';
import ProtectedRoute from '@/app/components/auth/ProtectedRoute';
import { Box, Toolbar } from '@mui/material';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <Box sx={{ display: 'flex', minHeight: '100vh' }}>
        <Sidebar />
        <Box
          component="main"
          sx={{
            flexGrow: 1,
            bgcolor: 'background.default',
            p: 3,
          }}
        >
          <Navbar />
          <Toolbar />
          <Box sx={{ mt: 3 }}>
            {children}
          </Box>
        </Box>
      </Box>
    </ProtectedRoute>
  );
}

