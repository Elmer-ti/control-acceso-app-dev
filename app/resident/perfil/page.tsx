'use client';

import { Box, Typography, Container } from '@mui/material';
import PersonIcon from '@mui/icons-material/Person';

export default function PerfilPage() {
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
        <PersonIcon sx={{ fontSize: 80, color: 'primary.main', mb: 2 }} />
        <Typography variant="h4" gutterBottom>
          Mi Perfil
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Gestiona tu información personal
        </Typography>
      </Box>
    </Container>
  );
}

