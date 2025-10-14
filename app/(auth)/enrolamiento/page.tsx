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
import { ResponsivePageContainer } from '@/app/components/common/ResponsivePageContainer';
import {
  Person as PersonIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  PersonOff as PersonOffIcon,
  Search as SearchIcon,
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
} from '@mui/icons-material';

export default function EnrolamientoPage() {
  // Agregar estilos CSS para la animación
  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      @keyframes pulse {
        0% { opacity: 1; }
        50% { opacity: 0.5; }
        100% { opacity: 1; }
      }
    `;
    document.head.appendChild(style);
    return () => {
      document.head.removeChild(style);
    };
  }, []);
  const { token } = useAuth();
  const [personas, setPersonas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [searchMode, setSearchMode] = useState('cedula'); // 'cedula' o 'manual'
  const [foto, setFoto] = useState<string | null>(null);
  const [lectorActivo, setLectorActivo] = useState(false);
  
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
    setFormData({
      nombre: '',
      apellido: '',
      tipo_documento: 'RUN',
      documento: '',
      email: '',
      telefono: '',
      estado: 'activo',
    });
    setFoto(null);
    setLectorActivo(false);
    setSearchMode('cedula');
    setShowForm(true);
  };

  const handleFotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB
        alert('El archivo es demasiado grande. Máximo 5MB.');
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        setFoto(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const toggleLector = () => {
    setLectorActivo(!lectorActivo);
  };

  const handleEdit = (persona: any) => {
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
    <Box sx={{ width: '100%', p: { xs: 1, sm: 1.5 } }}>
      <Box>

      {/* Stats Cards */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' }, gap: { xs: 1.5, sm: 2 }, mb: { xs: 2, sm: 2.5 } }}>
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

      {/* Search and Actions */}
      <Paper sx={{ p: { xs: 1.5, sm: 2 }, mb: { xs: 1.5, sm: 2 } }}>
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
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleCreate}
            sx={{ whiteSpace: 'nowrap' }}
          >
            NUEVA PERSONA
          </Button>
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
      <Dialog open={showForm} onClose={() => setShowForm(false)} maxWidth="lg" fullWidth>
        <DialogTitle sx={{ bgcolor: 'primary.main', color: 'white', textAlign: 'center', py: 2 }}>
          Nueva Persona
        </DialogTitle>
        <DialogContent dividers sx={{ p: 3 }}>
          {/* Instrucciones */}
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3, textAlign: 'center' }}>
            Complete los campos requeridos para registrar la persona
          </Typography>

          {/* Botones de modo */}
          <Box sx={{ display: 'flex', gap: 2, mb: 3, justifyContent: 'center' }}>
            <Button
              variant={searchMode === 'cedula' ? 'contained' : 'outlined'}
              startIcon={<SearchIcon />}
              onClick={() => setSearchMode('cedula')}
              sx={{ minWidth: 200 }}
            >
              BÚSQUEDA POR CÉDULA
            </Button>
            <Button
              variant={searchMode === 'manual' ? 'contained' : 'outlined'}
              startIcon={<EditIcon />}
              onClick={() => setSearchMode('manual')}
              sx={{ minWidth: 200 }}
            >
              INGRESO MANUAL
            </Button>
          </Box>

          {/* Barra de lector activo */}
          {searchMode === 'cedula' && (
            <Box sx={{ 
              bgcolor: lectorActivo ? 'primary.main' : 'grey.200', 
              color: lectorActivo ? 'white' : 'text.secondary',
              p: 2, 
              borderRadius: 1, 
              mb: 3,
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              cursor: 'pointer'
            }} onClick={toggleLector}>
              <Box sx={{ 
                width: 8, 
                height: 8, 
                borderRadius: '50%', 
                bgcolor: lectorActivo ? 'white' : 'grey.400',
                animation: lectorActivo ? 'pulse 2s infinite' : 'none'
              }} />
              <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                Lector activo - Escanee documento para llenar automáticamente nombre y apellido
              </Typography>
            </Box>
          )}

          {/* Contenido principal */}
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 2fr' }, gap: 4 }}>
            {/* Columna izquierda - Foto */}
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <Box sx={{ 
                width: 200, 
                height: 200, 
                borderRadius: '50%', 
                bgcolor: 'grey.200', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                mb: 2,
                overflow: 'hidden'
              }}>
                {foto ? (
                  <img 
                    src={foto} 
                    alt="Foto de perfil" 
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <PersonIcon sx={{ fontSize: 80, color: 'grey.400' }} />
                )}
              </Box>
              <input
                type="file"
                id="foto-input"
                accept="image/jpeg,image/png,image/gif"
                onChange={handleFotoChange}
                style={{ display: 'none' }}
              />
              <Button
                variant="outlined"
                startIcon={<AddIcon />}
                onClick={() => document.getElementById('foto-input')?.click()}
                sx={{ mb: 1 }}
              >
                TOMAR FOTO
              </Button>
              <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center' }}>
                Formatos soportados: JPG, PNG, GIF. Máximo 5MB.
              </Typography>
            </Box>

            {/* Columna derecha - Formulario */}
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' }, gap: 2 }}>
              <TextField
                fullWidth
                label="Nombre *"
                value={formData.nombre}
                onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                required
                helperText={searchMode === 'cedula' ? "Se llena automáticamente con el lector" : ""}
              />
              <TextField
                fullWidth
                label="Apellido *"
                value={formData.apellido}
                onChange={(e) => setFormData({ ...formData, apellido: e.target.value })}
                required
                helperText={searchMode === 'cedula' ? "Se llena automáticamente con el lector" : ""}
              />
              <FormControl fullWidth>
                <InputLabel>Tipo de Documento *</InputLabel>
                <Select
                  value={formData.tipo_documento}
                  onChange={(e) => setFormData({ ...formData, tipo_documento: e.target.value })}
                  label="Tipo de Documento *"
                >
                  <MenuItem value="RUN">RUN</MenuItem>
                  <MenuItem value="DNI">DNI</MenuItem>
                  <MenuItem value="Pasaporte">Pasaporte</MenuItem>
                  <MenuItem value="Otro">Otro</MenuItem>
                </Select>
              </FormControl>
              <TextField
                fullWidth
                label="Número de Documento *"
                value={formData.documento}
                onChange={(e) => setFormData({ ...formData, documento: e.target.value })}
                required
                helperText={searchMode === 'cedula' ? "Se llena automáticamente con el lector" : ""}
              />
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3, gap: 2 }}>
          <Button 
            onClick={() => setShowForm(false)} 
            variant="outlined"
            sx={{ minWidth: 120 }}
          >
            CANCELAR
          </Button>
          <Button 
            onClick={handleSubmit} 
            variant="contained"
            disabled={!formData.nombre || !formData.apellido || !formData.documento}
            sx={{ minWidth: 120 }}
          >
            REGISTRAR
          </Button>
        </DialogActions>
      </Dialog>
      </Box>
    </Box>
  );
}
