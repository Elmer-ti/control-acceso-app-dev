'use client';

import { Box, Typography, Container } from '@mui/material';
import NotificationsIcon from '@mui/icons-material/Notifications';

export default function NotificacionesPage() {
  return (
    <Container maxWidth="sm" sx={{ py: 3 }}>
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '60vh',
          textAlign: 'center',
        }}
      >
        <NotificationsIcon sx={{ fontSize: 80, color: 'primary.main', mb: 2 }} />
        <Typography variant="h4" gutterBottom>
          Notificaciones
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Revisa tus alertas y avisos
        </Typography>
      </Box>
    </Container>
  );
}

