'use client';
import { Search as SearchIcon, Book as BookIcon, CheckCircle as CheckCircleIcon, Login as LoginIcon, Cancel as CancelIcon, Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon, Refresh as RefreshIcon } from '@mui/icons-material';
import { Box, Button, Card, Chip, IconButton, InputAdornment, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography, Tooltip, Dialog, DialogTitle, DialogContent, DialogActions, FormControl, InputLabel, Select, MenuItem, Checkbox, FormControlLabel } from '@mui/material';
import { useState, useEffect, useCallback, useMemo, memo } from 'react';

import { useAuth } from '@/app/context/AuthContext';
import { useToast } from '@/app/components/common/Toast';
import { useDebounce } from '@/app/lib/hooks/useDebounce';
import { visitasService, Visita } from '@/app/services/visitas.service';
import TableSkeleton from '@/app/components/common/TableSkeleton';

function VisitasPage() {
  const { token } = useAuth();
  const { showToast } = useToast();
  const [visitas, setVisitas] = useState<Visita[]>([]);
  const [loading, setLoading] = useState(false); // 🚀 OPTIMIZACIÓN: Iniciar en false
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 500); // 🚀 Optimización: Debounce
  const [showForm, setShowForm] = useState(false);
  const [selectedVisita, setSelectedVisita] = useState<Visita | null>(null);
  
  // Form data
  const [formData, setFormData] = useState({
    nombre_visitante: '',
    apellido_paterno: '',
    apellido_materno: '',
    documento_visitante: '',
    tipo_documento: 'RUN',
    departamento_visita: '',
    ingreso_vehiculo: false,
    estado: 'programada',
    observaciones: '',
  });

  // 🚀 OPTIMIZACIÓN: useCallback para evitar re-creación
  const loadVisitas = useCallback(async () => {
    if (!token) return;

    try {
      setLoading(true);
      // 🚀 OPTIMIZACIÓN: Cargar solo 10 registros inicialmente
      const response = await visitasService.getAll(token, 1, 10, debouncedSearch);
      
      console.log('🔍 Respuesta de visitas:', response);

      if (response.success && response.data) {
        console.log('✅ Datos de visitas:', response.data);
        console.log('🔍 Primera visita (si existe):', response.data[0]);
        setVisitas(Array.isArray(response.data) ? response.data : []);
      } else {
        console.log('❌ No hay datos o error en respuesta');
        setVisitas([]); // 🚀 OPTIMIZACIÓN: Asegurar array vacío si no hay datos
      }
    } catch (error) {
      console.error('Error al cargar visitas:', error);
      showToast('Error al cargar visitas', 'error');
      setVisitas([]); // 🚀 OPTIMIZACIÓN: Limpiar datos en caso de error
    } finally {
      setLoading(false);
    }
  }, [token, debouncedSearch, showToast]);

  // 🚀 OPTIMIZACIÓN: Carga automática al montar el componente
  useEffect(() => {
    if (token) {
      loadVisitas();
    }
  }, [token, loadVisitas]);

  // 🚀 OPTIMIZACIÓN: Cargar automáticamente cuando hay búsqueda
  useEffect(() => {
    if (token) {
      loadVisitas();
    }
  }, [debouncedSearch, loadVisitas]);

  const handleCreate = () => {
    setSelectedVisita(null);
    setFormData({
      nombre_visitante: '',
      apellido_paterno: '',
      apellido_materno: '',
      documento_visitante: '',
      tipo_documento: 'RUN',
      departamento_visita: '',
      ingreso_vehiculo: false,
      estado: 'programada',
      observaciones: '',
    });
    setShowForm(true);
  };

  const handleEdit = (visita: Visita) => {
    setSelectedVisita(visita);
    setFormData({
      nombre_visitante: visita.nombre_visitante || '',
      apellido_paterno: (visita as any).apellido_paterno || '',
      apellido_materno: (visita as any).apellido_materno || '',
      documento_visitante: visita.documento_visitante || '',
      tipo_documento: visita.tipo_documento || 'RUN',
      departamento_visita: (visita as any).departamento_visita || '',
      ingreso_vehiculo: (visita as any).ingreso_vehiculo || false,
      estado: visita.estado || 'programada',
      observaciones: visita.observaciones || '',
    });
    setShowForm(true);
  };

  const handleSubmit = async () => {
    if (!token) return;

    // Validaciones
    if (!formData.nombre_visitante || !formData.documento_visitante || !formData.departamento_visita) {
      showToast('Por favor completa todos los campos obligatorios', 'error');
      return;
    }

    try {
      // Mapear los datos del formulario a la estructura de Visita
      const visitaData: Visita = {
        residente_id: 1, // TODO: Implementar lógica para asignar residente
        nombre_visitante: formData.nombre_visitante,
        apellido_paterno: formData.apellido_paterno,
        apellido_materno: formData.apellido_materno,
        documento_visitante: formData.documento_visitante,
        tipo_documento: formData.tipo_documento,
        fecha_visita: new Date().toISOString().split('T')[0],
        estado: formData.estado as "programada" | "cancelada" | "activa" | "completada",
        observaciones: formData.observaciones,
        departamento_visita: formData.departamento_visita,
        ingreso_vehiculo: formData.ingreso_vehiculo,
      };

      console.log('🔍 Datos del formulario:', formData);
      console.log('🔍 Datos mapeados para la API:', visitaData);

      let response;
      if (selectedVisita?.id) {
        response = await visitasService.update(selectedVisita.id, visitaData, token);
      } else {
        response = await visitasService.create(visitaData, token);
      }

      if (response.success) {
        setShowForm(false);
        setSelectedVisita(null);
        showToast(selectedVisita ? 'Visita actualizada exitosamente' : 'Visita creada exitosamente', 'success');
      } else {
        showToast('Error: ' + response.error, 'error');
      }
    } catch (error) {
      console.error('Error al guardar visita:', error);
      showToast('Error al guardar la visita', 'error');
    }
  };

  const handleDelete = async (id: number) => {
    if (!token) return;

    if (confirm('¿Estás seguro de que deseas cancelar esta visita?')) {
      try {
        const response = await visitasService.delete(id, token);

        if (response.success) {
          loadVisitas();
          showToast('Visita cancelada exitosamente', 'success');
        } else {
          showToast('Error: ' + response.error, 'error');
        }
      } catch (error) {
        console.error('Error al cancelar visita:', error);
        showToast('Error al cancelar la visita', 'error');
      }
    }
  };

  // 🚀 Optimización: useMemo para stats
  const stats = useMemo(() => ({
    total: visitas.length,
    activas: visitas.filter(v => v.estado === 'activa').length,
    completadas: visitas.filter(v => v.estado === 'completada').length,
    canceladas: visitas.filter(v => v.estado === 'cancelada').length,
  }), [visitas]);

  return (
    <Box sx={{ px: { xs: 0, sm: 1 }, py: { xs: 0.5, sm: 1 } }}>

          {/* Stats Cards */}
      <Box sx={{ 
        display: 'grid', 
        gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' }, 
        gap: { xs: 1.5, sm: 2 }, 
        mb: { xs: 2, sm: 2.5 } 
      }}>
        <Card sx={{ p: { xs: 2, sm: 3 } }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Box>
              <Typography 
                variant="body2" 
                color="text.secondary" 
                sx={{ 
                  mb: 1,
                  fontSize: { xs: '0.75rem', sm: '0.875rem' }
                }}
              >
                Total de Visitas
              </Typography>
              <Typography 
                variant="h4" 
                sx={{ 
                  fontWeight: 'bold', 
                  mb: 0.5,
                  fontSize: { xs: '1.5rem', sm: '2rem', lg: '2.125rem' }
                }}
              >
                {stats.total}
              </Typography>
            </Box>
            <Box sx={{ 
              width: { xs: 48, sm: 56 }, 
              height: { xs: 48, sm: 56 }, 
              borderRadius: 2, 
              bgcolor: 'rgba(25, 118, 210, 0.1)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center' 
            }}>
              <BookIcon sx={{ fontSize: { xs: 24, sm: 32 }, color: 'primary.main' }} />
            </Box>
          </Box>
        </Card>

        <Card sx={{ p: { xs: 2, sm: 3 } }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Box>
              <Typography 
                variant="body2" 
                color="text.secondary" 
                sx={{ 
                  mb: 1,
                  fontSize: { xs: '0.75rem', sm: '0.875rem' }
                }}
              >
                Visitas Activas
              </Typography>
              <Typography 
                variant="h4" 
                sx={{ 
                  fontWeight: 'bold', 
                  mb: 0.5, 
                  color: 'success.main',
                  fontSize: { xs: '1.5rem', sm: '2rem', lg: '2.125rem' }
                }}
              >
                {stats.activas}
              </Typography>
            </Box>
            <Box sx={{ 
              width: { xs: 48, sm: 56 }, 
              height: { xs: 48, sm: 56 }, 
              borderRadius: 2, 
              bgcolor: 'rgba(76, 175, 80, 0.1)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center' 
            }}>
              <CheckCircleIcon sx={{ fontSize: { xs: 24, sm: 32 }, color: 'success.main' }} />
            </Box>
          </Box>
        </Card>

        <Card sx={{ p: { xs: 2, sm: 3 } }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Box>
              <Typography 
                variant="body2" 
                color="text.secondary" 
                sx={{ 
                  mb: 1,
                  fontSize: { xs: '0.75rem', sm: '0.875rem' }
                }}
              >
                Visitas Completadas
              </Typography>
              <Typography 
                variant="h4" 
                sx={{ 
                  fontWeight: 'bold', 
                  mb: 0.5, 
                  color: 'warning.main',
                  fontSize: { xs: '1.5rem', sm: '2rem', lg: '2.125rem' }
                }}
              >
                {stats.completadas}
              </Typography>
            </Box>
            <Box sx={{ 
              width: { xs: 48, sm: 56 }, 
              height: { xs: 48, sm: 56 }, 
              borderRadius: 2, 
              bgcolor: 'rgba(255, 152, 0, 0.1)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center' 
            }}>
              <LoginIcon sx={{ fontSize: { xs: 24, sm: 32 }, color: 'warning.main' }} />
            </Box>
          </Box>
        </Card>

        <Card sx={{ p: { xs: 2, sm: 3 } }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Box>
              <Typography 
                variant="body2" 
                color="text.secondary" 
                sx={{ 
                  mb: 1,
                  fontSize: { xs: '0.75rem', sm: '0.875rem' }
                }}
              >
                Visitas Canceladas
              </Typography>
              <Typography 
                variant="h4" 
                sx={{ 
                  fontWeight: 'bold', 
                  mb: 0.5, 
                  color: 'error.main',
                  fontSize: { xs: '1.5rem', sm: '2rem', lg: '2.125rem' }
                }}
              >
                {stats.canceladas}
              </Typography>
            </Box>
            <Box sx={{ 
              width: { xs: 48, sm: 56 }, 
              height: { xs: 48, sm: 56 }, 
              borderRadius: 2, 
              bgcolor: 'rgba(244, 67, 54, 0.1)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center' 
            }}>
              <CancelIcon sx={{ fontSize: { xs: 24, sm: 32 }, color: 'error.main' }} />
            </Box>
          </Box>
        </Card>
      </Box>

      {/* Search and Actions */}
      <Paper sx={{ p: { xs: 1.5, sm: 2 }, mb: { xs: 1.5, sm: 2 } }}>
        <Box sx={{ 
          display: 'flex', 
          gap: { xs: 1, sm: 2 }, 
          flexWrap: 'wrap', 
          alignItems: 'center',
          flexDirection: { xs: 'column', sm: 'row' }
        }}>
          <TextField
            placeholder="Buscar por nombre, documento o departamento..."
            variant="outlined"
            size="small"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ 
              flexGrow: 1, 
              minWidth: { xs: '100%', sm: 300 },
              width: { xs: '100%', sm: 'auto' }
            }}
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
            sx={{ 
              whiteSpace: 'nowrap',
              width: { xs: '100%', sm: 'auto' },
              minWidth: { xs: '100%', sm: 'auto' }
            }}
          >
            NUEVA VISITA
          </Button>
          <Tooltip title="Actualizar lista">
            <IconButton
              onClick={loadVisitas}
              disabled={loading}
              sx={{ 
                bgcolor: 'primary.main',
                color: 'white',
                '&:hover': {
                  bgcolor: 'primary.dark',
                },
                '&:disabled': {
                  bgcolor: 'action.disabled',
                  color: 'action.disabled',
                }
              }}
            >
              <RefreshIcon sx={{ 
                animation: loading ? 'spin 1s linear infinite' : 'none',
                '@keyframes spin': {
                  '0%': { transform: 'rotate(0deg)' },
                  '100%': { transform: 'rotate(360deg)' }
                }
              }} />
            </IconButton>
          </Tooltip>
        </Box>
      </Paper>

      {/* Table */}
      {loading ? (
        <TableSkeleton rows={8} columns={8} showHeader={true} />
      ) : (
      <TableContainer 
        component={Paper}
        sx={{ 
          overflowX: 'auto',
          '& .MuiTable-root': {
            minWidth: { xs: 800, sm: 'auto' }
          }
        }}
      >
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Nombre Completo</TableCell>
              <TableCell>Tipo y Número de Documento</TableCell>
              <TableCell>Departamento</TableCell>
              <TableCell>Vehículo</TableCell>
              <TableCell>Fecha Visita</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell>Observaciones</TableCell>
              <TableCell align="center">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {visitas.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} align="center" sx={{ py: 8 }}>
                  <Typography color="text.secondary" sx={{ mb: 1 }}>
                    No se encontraron visitas
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Intenta ajustar los filtros o crear una nueva visita
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              visitas.map((visita) => (
                <TableRow key={visita.id} hover>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                      {visita.nombre_visitante}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {visita.apellido_paterno} {visita.apellido_materno || ''}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{visita.tipo_documento}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {visita.documento_visitante}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">
                      {visita.departamento_visita || '-'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    {visita.ingreso_vehiculo ? (
                      <Typography variant="body2" color="success.main">
                        Sí
                      </Typography>
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        No
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{visita.fecha_visita}</Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={visita.estado}
                      size="small"
                      color={
                        visita.estado === 'activa' ? 'success' :
                        visita.estado === 'completada' ? 'default' :
                        visita.estado === 'cancelada' ? 'error' : 'info'
                      }
                    />
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption" color="text.secondary">
                      {visita.observaciones || '-'}
                    </Typography>
                  </TableCell>
                  <TableCell align="center">
                    <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
                      <Tooltip title="Editar">
                        <IconButton size="small" color="primary" onClick={() => handleEdit(visita)}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Cancelar">
                        <IconButton 
                          size="small" 
                          color="error"
                          onClick={() => handleDelete(visita.id!)}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
      )}

      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
        <Typography variant="body2" color="text.secondary">
          Filas por página: 10 &nbsp;&nbsp; 0-0 de {stats.total}
        </Typography>
      </Box>

      {/* Form Modal */}
      <Dialog open={showForm} onClose={() => setShowForm(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ 
          bgcolor: 'primary.main', 
          color: 'white', 
          fontWeight: 'bold',
          fontSize: { xs: '1rem', sm: '1.2rem' },
          p: { xs: 2, sm: 3 }
        }}>
          {selectedVisita ? 'Editar Visita' : 'Nueva Visita'}
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{ 
            display: 'grid', 
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' }, 
            gap: { xs: 1.5, sm: 2 }, 
            pt: 2 
          }}>
            {/* Columna izquierda */}
            <TextField
              fullWidth
              label="Nombre *"
              value={formData.nombre_visitante}
              onChange={(e) => setFormData({ ...formData, nombre_visitante: e.target.value })}
              required
            />
            <TextField
              fullWidth
              label="Apellido Paterno"
              value={formData.apellido_paterno || ''}
              onChange={(e) => setFormData({ ...formData, apellido_paterno: e.target.value })}
            />
            <FormControl fullWidth>
              <InputLabel>Tipo de Documento *</InputLabel>
              <Select
                value={formData.tipo_documento}
                onChange={(e) => setFormData({ ...formData, tipo_documento: e.target.value })}
                label="Tipo de Documento *"
                required
              >
                <MenuItem value="RUN">RUN</MenuItem>
                <MenuItem value="DNI">DNI</MenuItem>
                <MenuItem value="Pasaporte">Pasaporte</MenuItem>
                <MenuItem value="Otro">Otro</MenuItem>
              </Select>
            </FormControl>
            
            {/* Columna derecha */}
            <TextField
              fullWidth
              label="Apellido Materno"
              value={formData.apellido_materno || ''}
              onChange={(e) => setFormData({ ...formData, apellido_materno: e.target.value })}
            />
            <TextField
              fullWidth
              label="Documento de Identidad *"
              value={formData.documento_visitante}
              onChange={(e) => setFormData({ ...formData, documento_visitante: e.target.value })}
              required
            />
            <TextField
              fullWidth
              label="Departamento que visita *"
              value={formData.departamento_visita || ''}
              onChange={(e) => setFormData({ ...formData, departamento_visita: e.target.value })}
              required
            />
          </Box>

          {/* Checkbox para vehículo */}
          <Box sx={{ 
            mt: { xs: 1.5, sm: 2 }, 
            mb: { xs: 1.5, sm: 2 } 
          }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={formData.ingreso_vehiculo || false}
                  onChange={(e) => setFormData({ ...formData, ingreso_vehiculo: e.target.checked })}
                />
              }
              label="Ingreso con vehículo"
            />
          </Box>

          {/* Campo de estado */}
          <FormControl fullWidth sx={{ mb: { xs: 1.5, sm: 2 } }}>
            <InputLabel>Estado *</InputLabel>
            <Select
              value={formData.estado}
              onChange={(e) => setFormData({ ...formData, estado: e.target.value })}
              label="Estado *"
            >
              <MenuItem value="programada">Programada</MenuItem>
              <MenuItem value="activa">Activa</MenuItem>
              <MenuItem value="completada">Completada</MenuItem>
              <MenuItem value="cancelada">Cancelada</MenuItem>
            </Select>
          </FormControl>

          {/* Campo de observaciones */}
          <TextField
            fullWidth
            label="Observaciones"
            value={formData.observaciones}
            onChange={(e) => setFormData({ ...formData, observaciones: e.target.value })}
            multiline
            rows={4}
            sx={{ mt: { xs: 1.5, sm: 2 } }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowForm(false)}>CANCELAR</Button>
          <Button onClick={handleSubmit} variant="contained">
            {selectedVisita ? 'ACTUALIZAR' : 'REGISTRAR VISITA'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

// 🚀 OPTIMIZACIÓN: Memoizar componente para evitar re-renders innecesarios
export default memo(VisitasPage);
