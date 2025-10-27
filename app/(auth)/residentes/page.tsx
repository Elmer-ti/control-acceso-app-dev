'use client';
import { Search as SearchIcon, Email as EmailIcon, Home as HomeIcon, CheckCircle as CheckCircleIcon, Apartment as ApartmentIcon, Phone as PhoneIcon, Edit as EditIcon, Delete as DeleteIcon, FirstPage as FirstPageIcon, LastPage as LastPageIcon, ChevronLeft as ChevronLeftIcon, ChevronRight as ChevronRightIcon } from '@mui/icons-material';
import { Box, Button, Card, Chip, IconButton, InputAdornment, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography, Avatar, Tooltip, Dialog, DialogTitle, DialogContent, DialogActions, FormControl, InputLabel, Select, MenuItem, Pagination, Switch } from '@mui/material';
import { useState, useEffect, useCallback, useMemo, memo } from 'react';

import { useAuth } from '@/app/context/AuthContext';
import { useToast } from '@/app/components/common/Toast';
import { useDebounce } from '@/app/lib/hooks/useDebounce';
import { residentesService, Residente } from '@/app/services/residentes.service';
import TableSkeleton from '@/app/components/common/TableSkeleton';

function ResidentesPage() {
  const { token } = useAuth();
  const { showToast } = useToast();
  const [residentes, setResidentes] = useState<Residente[]>([]);
  const [allResidentes, setAllResidentes] = useState<Residente[]>([]); // Para las estadísticas
  const [loading, setLoading] = useState(false); // 🚀 OPTIMIZACIÓN: Iniciar en false
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 500); // 🚀 Optimización: Debounce
  const [showForm, setShowForm] = useState(false);
  const [selectedResidente, setSelectedResidente] = useState<Residente | null>(null);
  const [initialLoad, setInitialLoad] = useState(false); // 🚀 OPTIMIZACIÓN: Control de carga inicial
  
  // Estados de paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  
  // Form data
  const [formData, setFormData] = useState({
    nombre: '',
    apellido_paterno: '',
    apellido_materno: '',
    tipo_documento: 'RUN',
    documento: '',
    fecha_nacimiento: '',
    telefono: '',
    email: '',
    direccion_residencia: '',
    numero_residencia: '',
    tipo_residencia: 'Departamento',
    tipo_residente: 'propietario',
    fecha_ingreso: '',
    estado: 'activo',
    observaciones: '',
  });

  // 🚀 OPTIMIZACIÓN: useCallback para evitar re-creación
  const loadResidentes = useCallback(async (searchTerm = '') => {
    if (!token) return;

    try {
      setLoading(true);
      console.log('🔍 Cargando residentes...', { token: !!token, search: searchTerm });
      
      // Cargar todos los datos sin paginación del servidor
      const response = await residentesService.getAll(token, 1, 1000, searchTerm);

      console.log('📊 Respuesta de residentes:', response);
      if (response.success && response.data) {
        console.log('✅ Datos de residentes recibidos:', response.data);
        const data = Array.isArray(response.data.data) ? response.data.data : [];
        setResidentes(data);
        
        // Actualizar allResidentes si no hay búsqueda activa (se cargan todos)
        if (!searchTerm) {
          setAllResidentes(data);
        }
      } else {
        console.log('❌ Error en respuesta de residentes:', response.error);
        setResidentes([]); // 🚀 OPTIMIZACIÓN: Asegurar array vacío si no hay datos
      }
    } catch (error) {
      console.error('❌ Error al cargar residentes:', error);
      showToast('Error al cargar residentes', 'error');
      setResidentes([]); // 🚀 OPTIMIZACIÓN: Limpiar datos en caso de error
    } finally {
      setLoading(false);
    }
  }, [token, showToast]);

  // 🚀 OPTIMIZACIÓN: Cargar automáticamente al entrar a la sección
  useEffect(() => {
    if (token) {
      setInitialLoad(true);
      // Primero cargar todos los residentes para las estadísticas
      loadResidentes('');
    }
  }, [token]);

  // 🚀 OPTIMIZACIÓN: Búsqueda con debounce
  useEffect(() => {
    if (initialLoad && debouncedSearch !== undefined) {
      // Si hay búsqueda, filtrar. Si no, mostrar todos desde allResidentes
      if (debouncedSearch !== '') {
        loadResidentes(debouncedSearch);
      } else {
        // Restaurar todos los residentes cuando se borra la búsqueda
        if (allResidentes.length > 0) {
          setResidentes(allResidentes);
        }
      }
    }
  }, [debouncedSearch, initialLoad, allResidentes.length, loadResidentes]);



  const handleEdit = (residente: Residente) => {
    setSelectedResidente(residente);
    setFormData({
      nombre: residente.nombre,
      apellido_paterno: residente.apellido_paterno,
      apellido_materno: residente.apellido_materno || '',
      tipo_documento: residente.tipo_documento || 'RUN',
      documento: residente.documento,
      fecha_nacimiento: residente.fecha_nacimiento || '',
      telefono: residente.telefono || '',
      email: residente.email || '',
      direccion_residencia: residente.direccion_residencia || '',
      numero_residencia: residente.numero_residencia || '',
      tipo_residencia: residente.tipo_residencia || 'Departamento',
      tipo_residente: residente.tipo_residente || 'propietario',
      fecha_ingreso: residente.fecha_ingreso || '',
      estado: residente.estado || 'activo',
      observaciones: residente.observaciones || '',
    });
    setShowForm(true);
  };

  const handleSubmit = async () => {
    if (!token || !selectedResidente?.id) return;

    console.log('🔍 Actualizando residente...', { formData, selectedResidente: selectedResidente.id });

    // Validaciones
    if (!formData.nombre || !formData.apellido_paterno || 
        !formData.documento || !formData.fecha_nacimiento || !formData.telefono || 
        !formData.email || !formData.direccion_residencia || !formData.numero_residencia || 
        !formData.fecha_ingreso || !formData.observaciones) {
      console.log('❌ Validación fallida - campos faltantes');
      showToast('Por favor completa todos los campos obligatorios', 'error');
      return;
    }

    try {
      setLoading(true); // Mostrar loading durante la operación
      console.log('🔄 Actualizando residente existente...');
      const response = await residentesService.update(selectedResidente.id, formData as any, token);

      console.log('📊 Respuesta del servicio:', response);

      if (response.success) {
        console.log('✅ Residente actualizado exitosamente');
        setShowForm(false);
        setSelectedResidente(null);
        showToast('Residente actualizado exitosamente', 'success');
        await loadResidentes(); // Recargar la lista
      } else {
        console.log('❌ Error en la respuesta:', response.error);
        showToast('Error: ' + response.error, 'error');
      }
    } catch (error) {
      console.error('❌ Error al actualizar residente:', error);
      showToast('Error al actualizar el residente', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!token) return;

    if (confirm('¿Estás seguro de que deseas eliminar este residente?')) {
      try {
        const response = await residentesService.delete(id, token);

        if (response.success) {
          await loadResidentes();
          showToast('Residente eliminado exitosamente', 'success');
        } else {
          showToast('Error: ' + response.error, 'error');
        }
      } catch (error) {
        console.error('Error al eliminar residente:', error);
        showToast('Error al eliminar el residente', 'error');
      }
    }
  };


  // Lógica de paginación local
  const totalResidentes = residentes.length;
  const totalPages = Math.ceil(totalResidentes / rowsPerPage);
  const indexOfFirstRow = (currentPage - 1) * rowsPerPage;
  const indexOfLastRow = Math.min(indexOfFirstRow + rowsPerPage, totalResidentes);
  const currentResidentes = residentes.slice(indexOfFirstRow, indexOfLastRow);

  // Funciones para manejar paginación
  const handleChangePage = (_event: unknown, newPage: number) => {
    setCurrentPage(newPage);
  };

  const handleChangeRowsPerPage = (event: any) => {
    const newRowsPerPage = parseInt(event.target.value, 10);
    setRowsPerPage(newRowsPerPage);
    setCurrentPage(1); // Reset a la primera página
  };

  const handleFirstPage = () => {
    setCurrentPage(1);
  };

  const handleLastPage = () => {
    setCurrentPage(totalPages);
  };

  const handlePreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleStatusChange = async (id: number, estado: 'activo' | 'inactivo') => {
    if (!token) return;

    try {
      // Actualización optimista
      setResidentes(prev => prev.map(residente => 
        residente.id === id ? { ...residente, estado } : residente
      ));

      const response = await residentesService.changeStatus(id, estado, token);
      
      if (response.success) {
        showToast(`Residente ${estado} exitosamente`, 'success');
      } else {
        // Revertir cambio en caso de error
        setResidentes(prev => prev.map(residente => 
          residente.id === id ? { ...residente, estado: estado === 'activo' ? 'inactivo' : 'activo' } : residente
        ));
        showToast(response.error || 'Error al cambiar estado', 'error');
      }
    } catch (error) {
      console.error('Error cambiando estado:', error);
      // Revertir cambio en caso de error
      setResidentes(prev => prev.map(residente => 
        residente.id === id ? { ...residente, estado: estado === 'activo' ? 'inactivo' : 'activo' } : residente
      ));
      showToast('Error al cambiar estado del residente', 'error');
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  // 🚀 Optimización: useMemo para stats
  const stats = useMemo(() => ({
    total: allResidentes.filter(r => r.estado === 'activo').length,
    activos: allResidentes.filter(r => r.estado === 'activo').length,
    propietarios: allResidentes.filter(r => r.tipo_residente === 'propietario' && r.estado === 'activo').length,
    arrendatarios: allResidentes.filter(r => r.tipo_residente === 'arrendatario' && r.estado === 'activo').length,
  }), [allResidentes]);

  return (
    <Box sx={{ 
      px: { xs: 0, sm: 1 }, 
      py: { xs: 0.5, sm: 1 },
      '@keyframes spin': {
        '0%': { transform: 'rotate(0deg)' },
        '100%': { transform: 'rotate(360deg)' }
      }
    }}>

          {/* Stats Cards */}
      <Box sx={{ 
        display: 'grid', 
        gridTemplateColumns: { 
          xs: '1fr', 
          sm: 'repeat(2, 1fr)', 
          md: 'repeat(4, 1fr)' 
        }, 
        gap: { xs: 1, sm: 1.5, md: 2 }, 
        mb: { xs: 1.5, sm: 2 },
        px: { xs: 0.5, sm: 0 },
      }}>
        <Card sx={{ 
          p: { xs: 2, sm: 2.5 },
          borderRadius: { xs: 1.5, sm: 2 },
          boxShadow: 2,
          transition: 'all 0.2s ease',
          '&:hover': {
            boxShadow: 4,
          },
        }}>
          <Box sx={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center',
            gap: 2
          }}>
            <Box sx={{ flex: 1 }}>
              <Typography 
                variant="body2" 
                color="text.secondary" 
                sx={{ 
                  mb: 1,
                  fontSize: { xs: '0.75rem', sm: '0.875rem' }
                }}
              >
                Total de Residentes
              </Typography>
              <Typography 
                variant="h4" 
                sx={{ 
                  fontWeight: 'bold',
                  fontSize: { xs: '1.5rem', sm: '2rem' }
                }}
              >
                {stats.total}
              </Typography>
            </Box>
            <Box sx={{ 
              width: 48, 
              height: 48, 
              borderRadius: 2, 
              bgcolor: 'rgba(25, 118, 210, 0.1)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center'
            }}>
              <HomeIcon sx={{ fontSize: 24, color: 'primary.main' }} />
            </Box>
          </Box>
        </Card>

        <Card sx={{ 
          p: { xs: 2, sm: 2.5 },
          borderRadius: { xs: 1.5, sm: 2 },
          boxShadow: 2,
          transition: 'all 0.2s ease',
          '&:hover': {
            boxShadow: 4,
          },
        }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
            <Box sx={{ flex: 1 }}>
              <Typography 
                variant="body2" 
                color="text.secondary" 
                sx={{ 
                  mb: 1,
                  fontSize: { xs: '0.75rem', sm: '0.875rem' }
                }}
              >
                Residentes Activos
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
                {stats.activos}
              </Typography>
            </Box>
            <Box sx={{ 
              width: 48, 
              height: 48, 
              borderRadius: 2, 
              bgcolor: 'rgba(76, 175, 80, 0.1)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center'
            }}>
              <CheckCircleIcon sx={{ fontSize: 24, color: 'success.main' }} />
            </Box>
          </Box>
        </Card>

        <Card sx={{ 
          p: { xs: 2, sm: 2.5 },
          borderRadius: { xs: 1.5, sm: 2 },
          boxShadow: 2,
          transition: 'all 0.2s ease',
          '&:hover': {
            boxShadow: 4,
          },
        }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
            <Box sx={{ flex: 1 }}>
              <Typography 
                variant="body2" 
                color="text.secondary" 
                sx={{ 
                  mb: 1,
                  fontSize: { xs: '0.75rem', sm: '0.875rem' }
                }}
              >
                Propietarios
              </Typography>
              <Typography 
                variant="h4" 
                sx={{ 
                  fontWeight: 'bold', 
                  mb: 0.5, 
                  color: 'info.main',
                  fontSize: { xs: '1.5rem', sm: '2rem', lg: '2.125rem' }
                }}
              >
                {stats.propietarios}
              </Typography>
            </Box>
            <Box sx={{ 
              width: { xs: 48, sm: 56 }, 
              height: { xs: 48, sm: 56 }, 
              borderRadius: 2, 
              bgcolor: 'rgba(33, 150, 243, 0.1)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center' 
            }}>
              <HomeIcon sx={{ fontSize: 24, color: 'info.main' }} />
            </Box>
          </Box>
        </Card>

        <Card sx={{ 
          p: { xs: 2, sm: 2.5 },
          borderRadius: { xs: 1.5, sm: 2 },
          boxShadow: 2,
          transition: 'all 0.2s ease',
          '&:hover': {
            boxShadow: 4,
          },
        }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
            <Box sx={{ flex: 1 }}>
              <Typography 
                variant="body2" 
                color="text.secondary" 
                sx={{ 
                  mb: 1,
                  fontSize: { xs: '0.75rem', sm: '0.875rem' }
                }}
              >
                Arrendatarios
              </Typography>
              <Typography 
                variant="h4" 
                sx={{ 
                  fontWeight: 'bold',
                  fontSize: { xs: '1.5rem', sm: '2rem' },
                  color: 'warning.main'
                }}
              >
                {stats.arrendatarios}
              </Typography>
            </Box>
            <Box sx={{ 
              width: 48, 
              height: 48, 
              borderRadius: 2, 
              bgcolor: 'rgba(255, 152, 0, 0.1)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center'
            }}>
              <ApartmentIcon sx={{ fontSize: 24, color: 'warning.main' }} />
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
            placeholder="Buscar residentes..."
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
        </Box>
      </Paper>

      {/* Table */}
      {loading ? (
        <TableSkeleton rows={8} columns={7} showHeader={true} />
      ) : (
      <TableContainer 
        component={Paper}
        data-testid="residentes-table"
        sx={{ 
          overflowX: 'auto',
          // 📱 OPTIMIZACIONES MOBILE
          touchAction: 'pan-x', // Permitir scroll horizontal en mobile
          WebkitOverflowScrolling: 'touch', // Scroll suave en iOS
          '& .MuiTable-root': {
            minWidth: { xs: 800, sm: 'auto' }
          },
          // Mejorar scroll en mobile
          '&::-webkit-scrollbar': {
            height: { xs: 6, sm: 8 },
          },
          '&::-webkit-scrollbar-track': {
            backgroundColor: 'rgba(0,0,0,0.1)',
            borderRadius: 3,
          },
          '&::-webkit-scrollbar-thumb': {
            backgroundColor: 'rgba(0,0,0,0.3)',
            borderRadius: 3,
            '&:hover': {
              backgroundColor: 'rgba(0,0,0,0.5)',
            },
          },
        }}
      >
        <Table stickyHeader>
          <TableHead>
            <TableRow sx={{ 
              bgcolor: 'grey.50',
              '& .MuiTableCell-head': {
                bgcolor: 'grey.50',
                fontWeight: 'bold',
                fontSize: '0.875rem',
                color: 'text.primary',
                borderBottom: '2px solid',
                borderBottomColor: 'grey.300',
                py: 2,
                px: 2
              }
            }}>
              <TableCell>Residente</TableCell>
              <TableCell>Documento</TableCell>
              <TableCell>Contacto</TableCell>
              <TableCell>Residencia</TableCell>
              <TableCell>Tipo</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell align="center">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {currentResidentes.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 8 }}>
                  <Typography color="text.secondary">
                    No se encontraron residentes
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              currentResidentes.map((residente) => (
                <TableRow 
                  key={residente.id} 
                  hover
                  sx={{
                    '& .MuiTableCell-root': {
                      py: 2,
                      px: 2,
                      borderBottom: '1px solid',
                      borderBottomColor: 'grey.200'
                    }
                  }}
                >
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Avatar sx={{ bgcolor: 'primary.main' }}>
                        {residente.nombre.charAt(0)}{residente.apellido_paterno.charAt(0)}
                      </Avatar>
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                          {residente.nombre} {residente.apellido_paterno} {residente.apellido_materno || ''}
                        </Typography>
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{residente.tipo_documento}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {residente.documento}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    {(residente as any).telefono && (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
                        <PhoneIcon sx={{ fontSize: 14, color: 'text.secondary' }} />
                        <Typography variant="caption">{(residente as any).telefono}</Typography>
                      </Box>
                    )}
                    {(residente as any).email && (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <EmailIcon sx={{ fontSize: 14, color: 'text.secondary' }} />
                        <Typography variant="caption">{(residente as any).email}</Typography>
                      </Box>
                    )}
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                      {residente.direccion_residencia} {residente.numero_residencia}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={residente.tipo_residente === 'propietario' ? 'Propietario' : 
                             residente.tipo_residente === 'arrendatario' ? 'Arrendatario' : 
                             residente.tipo_residente || 'Residente'}
                      size="small"
                      color={residente.tipo_residente === 'propietario' ? 'primary' : 
                             residente.tipo_residente === 'arrendatario' ? 'secondary' : 'default'}
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={residente.estado === 'activo'}
                      onChange={(e) => handleStatusChange(residente.id!, e.target.checked ? 'activo' : 'inactivo')}
                      color="success"
                      size="small"
                    />
                  </TableCell>
                  <TableCell align="center">
                    <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center', alignItems: 'center' }}>
                      <Tooltip title="Editar">
                        <IconButton size="small" color="primary" onClick={() => handleEdit(residente)}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Eliminar">
                        <IconButton 
                          size="small" 
                          color="error"
                          onClick={() => handleDelete(residente.id!)}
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

      {/* Paginación */}
      <Paper sx={{ mt: 2, p: 2 }}>
        <Box sx={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 2
        }}>
          {/* Información de paginación */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Typography variant="body2" color="text.secondary">
              Mostrando {indexOfFirstRow + 1} - {indexOfLastRow} de {totalResidentes} residentes
            </Typography>
            <FormControl size="small" sx={{ minWidth: 80 }}>
              <InputLabel>Filas</InputLabel>
              <Select
                value={rowsPerPage.toString()}
                onChange={handleChangeRowsPerPage}
                label="Filas"
              >
                <MenuItem value={5}>5</MenuItem>
                <MenuItem value={10}>10</MenuItem>
                <MenuItem value={25}>25</MenuItem>
                <MenuItem value={50}>50</MenuItem>
                <MenuItem value={100}>100</MenuItem>
              </Select>
            </FormControl>
          </Box>

          {/* Controles de paginación */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Tooltip title="Primera página">
              <IconButton
                onClick={handleFirstPage}
                disabled={currentPage === 1 || loading}
                size="small"
              >
                <FirstPageIcon />
              </IconButton>
            </Tooltip>
            
            <Tooltip title="Página anterior">
              <IconButton
                onClick={handlePreviousPage}
                disabled={currentPage === 1 || loading}
                size="small"
              >
                <ChevronLeftIcon />
              </IconButton>
            </Tooltip>

            <Typography variant="body2" sx={{ mx: 2, minWidth: 100, textAlign: 'center' }}>
              Página {currentPage} de {totalPages}
            </Typography>

            <Tooltip title="Página siguiente">
              <IconButton
                onClick={handleNextPage}
                disabled={currentPage === totalPages || loading}
                size="small"
              >
                <ChevronRightIcon />
              </IconButton>
            </Tooltip>
            
            <Tooltip title="Última página">
              <IconButton
                onClick={handleLastPage}
                disabled={currentPage === totalPages || loading}
                size="small"
              >
                <LastPageIcon />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>

        {/* Paginación numérica */}
        {totalPages > 1 && (
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
            <Pagination
              count={totalPages}
              page={currentPage}
              onChange={handleChangePage}
              color="primary"
              size="small"
              showFirstButton
              showLastButton
              disabled={loading}
            />
          </Box>
        )}
      </Paper>

      {/* Form Modal */}
      <Dialog open={showForm} onClose={() => setShowForm(false)} maxWidth="lg" fullWidth>
        <DialogTitle>
          Editar Residente
        </DialogTitle>
        <DialogContent dividers>
          {/* Banner informativo */}
          <Box sx={{ 
            bgcolor: 'info.light', 
            color: 'info.contrastText', 
            p: { xs: 1.5, sm: 2 }, 
            borderRadius: 1, 
            mb: { xs: 2, sm: 3 },
            display: 'flex',
            alignItems: 'center',
            gap: 1
          }}>
            <Typography variant="body2">
              Todos los campos son obligatorios y deben completarse antes de guardar.
            </Typography>
          </Box>

          {/* Información Personal */}
          <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold' }}>
            Información Personal
          </Typography>
          <Box sx={{ 
            display: 'grid', 
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' }, 
            gap: { xs: 1.5, sm: 2 }, 
            mb: { xs: 3, sm: 4 } 
          }}>
            <TextField
              fullWidth
              label="Nombre **"
              value={formData.nombre}
              onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
              required
            />
            <TextField
              fullWidth
              label="Apellido Paterno **"
              value={formData.apellido_paterno}
              onChange={(e) => setFormData({ ...formData, apellido_paterno: e.target.value })}
              required
            />
            <TextField
              fullWidth
              label="Apellido Materno"
              value={formData.apellido_materno}
              onChange={(e) => setFormData({ ...formData, apellido_materno: e.target.value })}
            />
            <FormControl fullWidth>
              <InputLabel>Tipo de Documento **</InputLabel>
              <Select
                value={formData.tipo_documento}
                onChange={(e) => setFormData({ ...formData, tipo_documento: e.target.value })}
                label="Tipo de Documento **"
                required
              >
                <MenuItem value="RUN">RUN</MenuItem>
                <MenuItem value="PASAPORTE">Pasaporte</MenuItem>
                <MenuItem value="DNI">DNI</MenuItem>
              </Select>
            </FormControl>
            <TextField
              fullWidth
              label="Fecha de Nacimiento **"
              type="date"
              value={formData.fecha_nacimiento}
              onChange={(e) => setFormData({ ...formData, fecha_nacimiento: e.target.value })}
              InputLabelProps={{ shrink: true }}
              required
            />
            <TextField
              fullWidth
              label="Número de Documento **"
              value={formData.documento}
              onChange={(e) => setFormData({ ...formData, documento: e.target.value })}
              required
            />
            <TextField
              fullWidth
              label="Email **"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
            />
            <TextField
              fullWidth
              label="Teléfono **"
              value={formData.telefono}
              onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
              required
            />
          </Box>

          {/* Información de Residencia */}
          <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold' }}>
            Información de Residencia
          </Typography>
          <Box sx={{ 
            display: 'grid', 
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' }, 
            gap: { xs: 1.5, sm: 2 } 
          }}>
            <TextField
              fullWidth
              label="Dirección de Residencia **"
              value={formData.direccion_residencia}
              onChange={(e) => setFormData({ ...formData, direccion_residencia: e.target.value })}
              required
            />
            <TextField
              fullWidth
              label="Número de Residencia **"
              value={formData.numero_residencia}
              onChange={(e) => setFormData({ ...formData, numero_residencia: e.target.value })}
              required
            />
            <FormControl fullWidth>
              <InputLabel>Tipo de Residencia **</InputLabel>
              <Select
                value={formData.tipo_residencia}
                onChange={(e) => setFormData({ ...formData, tipo_residencia: e.target.value })}
                label="Tipo de Residencia **"
                required
              >
                <MenuItem value="Departamento">Departamento</MenuItem>
                <MenuItem value="Casa">Casa</MenuItem>
                <MenuItem value="Oficina">Oficina</MenuItem>
                <MenuItem value="Local">Local</MenuItem>
              </Select>
            </FormControl>
            <TextField
              fullWidth
              label="Fecha de Ingreso **"
              type="date"
              value={formData.fecha_ingreso}
              onChange={(e) => setFormData({ ...formData, fecha_ingreso: e.target.value })}
              InputLabelProps={{ shrink: true }}
              required
            />
            <FormControl fullWidth>
              <InputLabel>Tipo de Residente **</InputLabel>
              <Select
                value={formData.tipo_residente}
                onChange={(e) => setFormData({ ...formData, tipo_residente: e.target.value })}
                label="Tipo de Residente **"
                required
              >
                <MenuItem value="propietario">Propietario</MenuItem>
                <MenuItem value="arrendatario">Arrendatario</MenuItem>
              </Select>
            </FormControl>
            <FormControl fullWidth>
              <InputLabel>Estado **</InputLabel>
              <Select
                value={formData.estado}
                onChange={(e) => setFormData({ ...formData, estado: e.target.value })}
                label="Estado **"
                required
              >
                <MenuItem value="activo">Activo</MenuItem>
                <MenuItem value="inactivo">Inactivo</MenuItem>
              </Select>
            </FormControl>
            <TextField
              fullWidth
              label="Observaciones **"
              multiline
              rows={3}
              value={formData.observaciones}
              onChange={(e) => setFormData({ ...formData, observaciones: e.target.value })}
              required
            />
          </Box>

        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowForm(false)} disabled={loading}>
            CANCELAR
          </Button>
          <Button 
            onClick={handleSubmit} 
            variant="contained" 
            disabled={loading}
            startIcon={loading ? <Box sx={{ width: 16, height: 16, border: '2px solid #fff', borderTop: '2px solid transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }} /> : null}
          >
            {loading ? 'ACTUALIZANDO...' : 'ACTUALIZAR'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

// 🚀 OPTIMIZACIÓN: Memoizar componente para evitar re-renders innecesarios
export default memo(ResidentesPage);
