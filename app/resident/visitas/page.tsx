'use client';

import { Box, Typography, Container } from '@mui/material';
import EventIcon from '@mui/icons-material/Event';

export default function VisitasPage() {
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
        <EventIcon sx={{ fontSize: 80, color: 'primary.main', mb: 2 }} />
        <Typography variant="h4" gutterBottom>
          Mis Visitas
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Gestiona tus visitas programadas
        </Typography>
      </Box>
    </Container>
  );
}

