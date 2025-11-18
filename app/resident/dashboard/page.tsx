'use client';

import { Box, Typography, Container } from '@mui/material';
import HomeIcon from '@mui/icons-material/Home';

export default function ResidentDashboard() {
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
        <HomeIcon sx={{ fontSize: 80, color: 'primary.main', mb: 2 }} />
        <Typography variant="h4" gutterBottom>
          Dashboard
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Bienvenido a tu panel de residente
        </Typography>
      </Box>
    </Container>
  );
}

