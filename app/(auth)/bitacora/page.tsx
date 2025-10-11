'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/app/context/AuthContext';
import {
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
  IconButton,
  InputAdornment,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
  Tooltip,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
} from '@mui/material';
import {
  Event as EventIcon,
  CheckCircle as CheckCircleIcon,
  Security as SecurityIcon,
  Warning as WarningIcon,
  Search as SearchIcon,
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Refresh as RefreshIcon,
  CalendarToday as CalendarIcon,
} from '@mui/icons-material';

export default function BitacoraPage() {
  const { token } = useAuth();
  const [eventos, setEventos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [tipoEvento, setTipoEvento] = useState('');
  const [nivel, setNivel] = useState('');

  // Mock data - reemplaza con datos reales de tu API
  const mockEventos = [
    { id: 1, usuario: 'Admin Sistema', accion: 'Usuario accedió a módulo bitácora', perfil: 'Administrador del Sistema', fecha: '11/10/2025, 15:52:49' },
    { id: 2, usuario: 'Admin Sistema', accion: 'Usuario accedió a módulo bitácora', perfil: 'Administrador del Sistema', fecha: '11/10/2025, 15:26:21' },
    { id: 3, usuario: 'Admin Sistema', accion: 'Usuario inició sesión', perfil: 'Administrador del Sistema', fecha: '11/10/2025, 15:24:23' },
    { id: 4, usuario: 'Sistema', accion: 'UPDATE', perfil: 'Sin perfil', fecha: '11/10/2025, 15:24:23' },
    { id: 5, usuario: 'Admin Sistema', accion: 'Usuario inició sesión', perfil: 'Administrador del Sistema', fecha: '11/10/2025, 15:19:45' },
    { id: 6, usuario: 'Sistema', accion: 'UPDATE', perfil: 'Sin perfil', fecha: '11/10/2025, 15:19:45' },
  ];

  const stats = {
    total: 26,
    hoy: 10,
    seguridad: 0,
    incidentes: 0,
  };

  useEffect(() => {
    loadEventos();
  }, [token, search]);

  const loadEventos = async () => {
    setLoading(true);
    try {
      // Aquí conectarás con tu API de bitácora
      // const data = await fetch('/api/bitacora');
      setEventos(mockEventos);
    } catch (error) {
      console.error('Error al cargar eventos:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 4 }}>
        <CalendarIcon sx={{ fontSize: 40, color: 'primary.main', mr: 2 }} />
        <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
          Bitácora de Eventos
        </Typography>
      </Box>

      {/* Stats Cards */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' }, gap: 3, mb: 4 }}>
        <Card sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Total de Eventos
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 0.5 }}>
                {stats.total}
              </Typography>
            </Box>
            <Box sx={{ width: 56, height: 56, borderRadius: 2, bgcolor: 'rgba(25, 118, 210, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <EventIcon sx={{ fontSize: 32, color: 'primary.main' }} />
            </Box>
          </Box>
        </Card>

        <Card sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Eventos Hoy
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 0.5, color: 'success.main' }}>
                {stats.hoy}
              </Typography>
            </Box>
            <Box sx={{ width: 56, height: 56, borderRadius: 2, bgcolor: 'rgba(76, 175, 80, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircleIcon sx={{ fontSize: 32, color: 'success.main' }} />
            </Box>
          </Box>
        </Card>

        <Card sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Eventos de Seguridad
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 0.5, color: 'warning.main' }}>
                {stats.seguridad}
              </Typography>
            </Box>
            <Box sx={{ width: 56, height: 56, borderRadius: 2, bgcolor: 'rgba(255, 152, 0, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <SecurityIcon sx={{ fontSize: 32, color: 'warning.main' }} />
            </Box>
          </Box>
        </Card>

        <Card sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Incidentes
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 0.5, color: 'error.main' }}>
                {stats.incidentes}
              </Typography>
            </Box>
            <Box sx={{ width: 56, height: 56, borderRadius: 2, bgcolor: 'rgba(244, 67, 54, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <WarningIcon sx={{ fontSize: 32, color: 'error.main' }} />
            </Box>
          </Box>
        </Card>
      </Box>

      {/* Filters */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center' }}>
          <SearchIcon sx={{ mr: 1 }} /> Filtros y Búsqueda
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <TextField
            placeholder="Buscar eventos..."
            variant="outlined"
            size="small"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ flexGrow: 1, minWidth: 300 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
            }}
          />
          <FormControl size="small" sx={{ minWidth: 200 }}>
            <InputLabel>Tipo de Evento</InputLabel>
            <Select
              value={tipoEvento}
              onChange={(e) => setTipoEvento(e.target.value)}
              label="Tipo de Evento"
            >
              <MenuItem value="">Todos</MenuItem>
              <MenuItem value="login">Inicio de Sesión</MenuItem>
              <MenuItem value="acceso">Acceso a Módulo</MenuItem>
              <MenuItem value="update">Actualización</MenuItem>
              <MenuItem value="error">Error</MenuItem>
            </Select>
          </FormControl>
          <FormControl size="small" sx={{ minWidth: 200 }}>
            <InputLabel>Nivel</InputLabel>
            <Select
              value={nivel}
              onChange={(e) => setNivel(e.target.value)}
              label="Nivel"
            >
              <MenuItem value="">Todos</MenuItem>
              <MenuItem value="info">Información</MenuItem>
              <MenuItem value="warning">Advertencia</MenuItem>
              <MenuItem value="error">Error</MenuItem>
            </Select>
          </FormControl>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            sx={{ whiteSpace: 'nowrap' }}
          >
            Nuevo Evento
          </Button>
          <IconButton color="primary" onClick={loadEventos}>
            <RefreshIcon />
          </IconButton>
        </Box>
      </Paper>

      {/* Table */}
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Usuario</TableCell>
              <TableCell>Acción</TableCell>
              <TableCell>Perfil</TableCell>
              <TableCell>Fecha y Hora</TableCell>
              <TableCell align="center">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={5} align="center" sx={{ py: 8 }}>
                  <CircularProgress />
                </TableCell>
              </TableRow>
            ) : eventos.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} align="center" sx={{ py: 8 }}>
                  <Typography color="text.secondary">
                    No se encontraron eventos
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              eventos.map((evento) => (
                <TableRow key={evento.id} hover>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                      {evento.usuario}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">
                      {evento.accion}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={evento.perfil}
                      size="small"
                      color={evento.perfil === 'Sin perfil' ? 'default' : 'primary'}
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" color="text.secondary">
                      {evento.fecha}
                    </Typography>
                  </TableCell>
                  <TableCell align="center">
                    <Tooltip title="Editar">
                      <IconButton size="small" color="primary">
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Eliminar">
                      <IconButton size="small" color="error">
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
        <Typography variant="body2" color="text.secondary">
          Mostrando {eventos.length} de {stats.total} eventos
        </Typography>
      </Box>
    </Box>
  );
}
