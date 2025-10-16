'use client';

// import { Button, Card, Paper, TextField } from '@mui/material';
import { createTheme } from '@mui/material/styles'; // Comentado: imports no utilizados

// Theme personalizado según las especificaciones de ControlAcceso
const theme = createTheme({
  palette: {
    primary: {
      main: '#1976d2',
      light: '#1565c0',
      dark: '#0d47a1',
    },
    secondary: {
      main: '#dc004e',
    },
    success: {
      main: '#4caf50',
    },
    warning: {
      main: '#ff9800',
    },
    error: {
      main: '#f44336',
    },
    info: {
      main: '#2196f3',
    },
    background: {
      default: '#f5f5f5',
      paper: '#ffffff',
    },
  },
  typography: {
    fontFamily: [
      '-apple-system',
      'BlinkMacSystemFont',
      '"Segoe UI"',
      'Roboto',
      'Oxygen',
      'Ubuntu',
      'Cantarell',
      '"Fira Sans"',
      '"Droid Sans"',
      '"Helvetica Neue"',
      'sans-serif',
    ].join(','),
    h1: {
      fontSize: '2.5rem',
      fontWeight: 700,
    },
    h2: {
      fontSize: '2rem',
      fontWeight: 700,
    },
    h3: {
      fontSize: '1.75rem',
      fontWeight: 700,
    },
    h4: {
      fontSize: '1.5rem',
      fontWeight: 600,
    },
    h5: {
      fontSize: '1.25rem',
      fontWeight: 600,
    },
    h6: {
      fontSize: '1rem',
      fontWeight: 600,
    },
    body1: {
      fontSize: '1rem',
    },
    body2: {
      fontSize: '0.875rem',
    },
    caption: {
      fontSize: '0.75rem',
    },
  },
  shape: {
    borderRadius: 8,
  },
  shadows: [
    'none',
    '0 2px 4px rgba(0,0,0,0.1)',
    '0 2px 8px rgba(0,0,0,0.1)',
    '0 4px 12px rgba(0,0,0,0.15)',
    '0 6px 16px rgba(0,0,0,0.2)',
    '0 8px 24px rgba(0,0,0,0.25)',
    '0 12px 32px rgba(0,0,0,0.3)',
    '0 16px 40px rgba(0,0,0,0.35)',
    '0 20px 48px rgba(0,0,0,0.4)',
    '0 24px 56px rgba(0,0,0,0.45)',
    '0 2px 4px rgba(0,0,0,0.1)',
    '0 2px 8px rgba(0,0,0,0.1)',
    '0 4px 12px rgba(0,0,0,0.15)',
    '0 6px 16px rgba(0,0,0,0.2)',
    '0 8px 24px rgba(0,0,0,0.25)',
    '0 12px 32px rgba(0,0,0,0.3)',
    '0 16px 40px rgba(0,0,0,0.35)',
    '0 20px 48px rgba(0,0,0,0.4)',
    '0 24px 56px rgba(0,0,0,0.45)',
    '0 2px 4px rgba(0,0,0,0.1)',
    '0 2px 8px rgba(0,0,0,0.1)',
    '0 4px 12px rgba(0,0,0,0.15)',
    '0 6px 16px rgba(0,0,0,0.2)',
    '0 8px 24px rgba(0,0,0,0.25)',
    '0 12px 32px rgba(0,0,0,0.3)',
  ],
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          borderRadius: 8,
          fontSize: '0.875rem',
          fontWeight: 400,
        },
        contained: {
          boxShadow: '0 4px 12px rgba(25, 118, 210, 0.3)',
          '&:hover': {
            boxShadow: '0 6px 16px rgba(25, 118, 210, 0.4)',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          transition: 'all 0.3s ease',
          '&:hover': {
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            transform: 'translateY(-2px)',
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: 8,
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 8,
            '&:hover': {
              '& .MuiOutlinedInput-notchedOutline': {
                borderColor: '#1976d2',
              },
            },
          },
        },
      },
    },
  },
});

export default theme;

