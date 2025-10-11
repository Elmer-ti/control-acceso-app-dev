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
  Avatar,
  Tooltip,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import {
  Person as PersonIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  PersonOff as PersonOffIcon,
  Search as SearchIcon,
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Refresh as RefreshIcon,
  Fingerprint as FingerprintIcon,
} from '@mui/icons-material';

export default function EnrolamientoPage() {
  const { token } = useAuth();
  const [personas, setPersonas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [tipoDocumento, setTipoDocumento] = useState('');
  const [estado, setEstado] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selectedPersona, setSelectedPersona] = useState<any | null>(null);
  
  // Form data
  const [formData, setFormData] = useState({
    nombre: '',
    apellido: '',
    tipo_documento: 'RUN',
    documento: '',
    email: '',
    telefono: '',
    estado: 'activo',
  });

  const stats = {
    total: personas.length,
    activos: personas.filter(p => p.estado === 'activo').length,
    inactivos: personas.filter(p => p.estado === 'inactivo').length,
    suspendidos: personas.filter(p => p.estado === 'suspendido').length,
  };

  useEffect(() => {
    loadPersonas();
  }, [token, search]);

  const loadPersonas = async () => {
    setLoading(false);
    try {
      // Aquí conectarás con tu API de enrolamiento
      // const data = await fetch('/api/enrolamiento');
      setPersonas([]);
    } catch (error) {
      console.error('Error al cargar personas:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setSelectedPersona(null);
    setFormData({
      nombre: '',
      apellido: '',
      tipo_documento: 'RUN',
      documento: '',
      email: '',
      telefono: '',
      estado: 'activo',
    });
    setShowForm(true);
  };

  const handleEdit = (persona: any) => {
    setSelectedPersona(persona);
    setFormData({
      nombre: persona.nombre || '',
      apellido: persona.apellido || '',
      tipo_documento: persona.tipo_documento || 'RUN',
      documento: persona.documento || '',
      email: persona.email || '',
      telefono: persona.telefono || '',
      estado: persona.estado || 'activo',
    });
    setShowForm(true);
  };

  const handleSubmit = async () => {
    if (!formData.nombre || !formData.apellido || !formData.documento) {
      alert('Por favor completa todos los campos obligatorios');
      return;
    }

    try {
      // Aquí integrarás con tu API
      console.log('Guardando persona:', formData);
      setShowForm(false);
      setSelectedPersona(null);
      loadPersonas();
    } catch (error) {
      console.error('Error al guardar persona:', error);
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm('¿Estás seguro de que deseas eliminar esta persona?')) {
      try {
        // Aquí integrarás con tu API
        console.log('Eliminando persona:', id);
        loadPersonas();
      } catch (error) {
        console.error('Error al eliminar persona:', error);
      }
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 4 }}>
        <FingerprintIcon sx={{ fontSize: 40, color: 'primary.main', mr: 2 }} />
        <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
          Enrolamiento de Personas - V2.0
        </Typography>
      </Box>

      {/* Stats Cards */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' }, gap: 3, mb: 4 }}>
        <Card sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Total de Personas
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 0.5 }}>
                {stats.total}
              </Typography>
            </Box>
            <Box sx={{ width: 56, height: 56, borderRadius: 2, bgcolor: 'rgba(25, 118, 210, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <PersonIcon sx={{ fontSize: 32, color: 'primary.main' }} />
            </Box>
          </Box>
        </Card>

        <Card sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Personas Activas
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 0.5, color: 'success.main' }}>
                {stats.activos}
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
                Personas Inactivas
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 0.5, color: 'warning.main' }}>
                {stats.inactivos}
              </Typography>
            </Box>
            <Box sx={{ width: 56, height: 56, borderRadius: 2, bgcolor: 'rgba(255, 152, 0, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <PersonOffIcon sx={{ fontSize: 32, color: 'warning.main' }} />
            </Box>
          </Box>
        </Card>

        <Card sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Personas Suspendidas
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 0.5, color: 'error.main' }}>
                {stats.suspendidos}
              </Typography>
            </Box>
            <Box sx={{ width: 56, height: 56, borderRadius: 2, bgcolor: 'rgba(244, 67, 54, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CancelIcon sx={{ fontSize: 32, color: 'error.main' }} />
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
            placeholder="Buscar personas..."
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
            <InputLabel>Tipo Documento</InputLabel>
            <Select
              value={tipoDocumento}
              onChange={(e) => setTipoDocumento(e.target.value)}
              label="Tipo Documento"
            >
              <MenuItem value="">Todos</MenuItem>
              <MenuItem value="RUN">RUN</MenuItem>
              <MenuItem value="DNI">DNI</MenuItem>
              <MenuItem value="Pasaporte">Pasaporte</MenuItem>
            </Select>
          </FormControl>
          <FormControl size="small" sx={{ minWidth: 200 }}>
            <InputLabel>Estado</InputLabel>
            <Select
              value={estado}
              onChange={(e) => setEstado(e.target.value)}
              label="Estado"
            >
              <MenuItem value="">Todos</MenuItem>
              <MenuItem value="activo">Activo</MenuItem>
              <MenuItem value="inactivo">Inactivo</MenuItem>
              <MenuItem value="suspendido">Suspendido</MenuItem>
            </Select>
          </FormControl>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleCreate}
            sx={{ whiteSpace: 'nowrap' }}
          >
            NUEVA PERSONA
          </Button>
          <IconButton color="primary" onClick={loadPersonas}>
            <RefreshIcon />
          </IconButton>
        </Box>
      </Paper>

      {/* Table */}
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Foto</TableCell>
              <TableCell>Persona</TableCell>
              <TableCell>Documento</TableCell>
              <TableCell>Estado</TableCell>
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
            ) : personas.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} align="center" sx={{ py: 8 }}>
                  <Typography color="text.secondary">
                    No se encontraron personas enroladas
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              personas.map((persona) => (
                <TableRow key={persona.id} hover>
                  <TableCell>
                    <Avatar src={persona.foto_url} alt={persona.nombre}>
                      {persona.nombre?.charAt(0)}
                    </Avatar>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                      {persona.nombre} {persona.apellido}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {persona.email}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{persona.tipo_documento}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {persona.documento}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={persona.estado}
                      size="small"
                      color={
                        persona.estado === 'activo' ? 'success' :
                        persona.estado === 'inactivo' ? 'warning' : 'error'
                      }
                    />
                  </TableCell>
                  <TableCell align="center">
                    <Tooltip title="Editar">
                      <IconButton size="small" color="primary" onClick={() => handleEdit(persona)}>
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Eliminar">
                      <IconButton size="small" color="error" onClick={() => handleDelete(persona.id)}>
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
          Filas por página: 10 &nbsp;&nbsp; 0-0 de 0
        </Typography>
      </Box>

      {/* Form Modal */}
      <Dialog open={showForm} onClose={() => setShowForm(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          {selectedPersona ? 'Editar Persona' : 'Nueva Persona'}
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 2, pt: 2 }}>
            <TextField
              fullWidth
              label="Nombre"
              value={formData.nombre}
              onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
              required
            />
            <TextField
              fullWidth
              label="Apellido"
              value={formData.apellido}
              onChange={(e) => setFormData({ ...formData, apellido: e.target.value })}
              required
            />
            <FormControl fullWidth>
              <InputLabel>Tipo de Documento</InputLabel>
              <Select
                value={formData.tipo_documento}
                onChange={(e) => setFormData({ ...formData, tipo_documento: e.target.value })}
                label="Tipo de Documento"
              >
                <MenuItem value="RUN">RUN</MenuItem>
                <MenuItem value="DNI">DNI</MenuItem>
                <MenuItem value="Pasaporte">Pasaporte</MenuItem>
                <MenuItem value="Otro">Otro</MenuItem>
              </Select>
            </FormControl>
            <TextField
              fullWidth
              label="Número de Documento"
              value={formData.documento}
              onChange={(e) => setFormData({ ...formData, documento: e.target.value })}
              required
            />
            <TextField
              fullWidth
              label="Email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
            <TextField
              fullWidth
              label="Teléfono"
              value={formData.telefono}
              onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
            />
            <FormControl fullWidth>
              <InputLabel>Estado</InputLabel>
              <Select
                value={formData.estado}
                onChange={(e) => setFormData({ ...formData, estado: e.target.value })}
                label="Estado"
              >
                <MenuItem value="activo">Activo</MenuItem>
                <MenuItem value="inactivo">Inactivo</MenuItem>
                <MenuItem value="suspendido">Suspendido</MenuItem>
              </Select>
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowForm(false)}>Cancelar</Button>
          <Button onClick={handleSubmit} variant="contained">
            {selectedPersona ? 'Actualizar' : 'Registrar Persona'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
