'use client';

import { Box, Typography, Container } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';

export default function AutorizacionesPage() {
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
        <CheckCircleIcon sx={{ fontSize: 80, color: 'primary.main', mb: 2 }} />
        <Typography variant="h4" gutterBottom>
          Autorizaciones
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Aprueba o rechaza solicitudes de visita
        </Typography>
      </Box>
    </Container>
  );
}

