'use client';
import { Search as SearchIcon, Email as EmailIcon, Home as HomeIcon, CheckCircle as CheckCircleIcon, Apartment as ApartmentIcon, Phone as PhoneIcon, Edit as EditIcon, Delete as DeleteIcon, Refresh as RefreshIcon, Sync as SyncIcon, FirstPage as FirstPageIcon, LastPage as LastPageIcon, ChevronLeft as ChevronLeftIcon, ChevronRight as ChevronRightIcon } from '@mui/icons-material';
import { Box, Button, Card, Chip, IconButton, InputAdornment, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography, Avatar, Tooltip, Dialog, DialogTitle, DialogContent, DialogActions, FormControl, InputLabel, Select, MenuItem, Pagination } from '@mui/material';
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
  const [loading, setLoading] = useState(false); // 🚀 OPTIMIZACIÓN: Iniciar en false
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 500); // 🚀 Optimización: Debounce
  const [showForm, setShowForm] = useState(false);
  const [selectedResidente, setSelectedResidente] = useState<Residente | null>(null);
  const [initialLoad, setInitialLoad] = useState(false); // 🚀 OPTIMIZACIÓN: Control de carga inicial
  const [syncing, setSyncing] = useState(false); // Estado para sincronización
  
  // Estados de paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalResidentes, setTotalResidentes] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  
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
  const loadResidentes = useCallback(async (page = currentPage, limit = rowsPerPage) => {
    if (!token) return;

    try {
      setLoading(true);
      console.log('🔍 Cargando residentes...', { token: !!token, search: debouncedSearch, page, limit });
      
      const response = await residentesService.getAll(token, page, limit, debouncedSearch);

      console.log('📊 Respuesta de residentes:', response);
      if (response.success && response.data) {
        console.log('✅ Datos de residentes recibidos:', response.data);
        setResidentes(response.data.data || []);
        setTotalResidentes(response.data.total || 0);
        setTotalPages(response.data.totalPages || 0);
      } else {
        console.log('❌ Error en respuesta de residentes:', response.error);
        setResidentes([]); // 🚀 OPTIMIZACIÓN: Asegurar array vacío si no hay datos
        setTotalResidentes(0);
        setTotalPages(0);
      }
    } catch (error) {
      console.error('❌ Error al cargar residentes:', error);
      showToast('Error al cargar residentes', 'error');
      setResidentes([]); // 🚀 OPTIMIZACIÓN: Limpiar datos en caso de error
      setTotalResidentes(0);
      setTotalPages(0);
    } finally {
      setLoading(false);
    }
  }, [token, debouncedSearch, showToast, currentPage, rowsPerPage]);

  // 🚀 OPTIMIZACIÓN: Cargar automáticamente al entrar a la sección
  useEffect(() => {
    if (token) {
      setInitialLoad(true);
      loadResidentes();
    }
  }, [token]);

  // 🚀 OPTIMIZACIÓN: Cargar automáticamente cuando hay búsqueda (solo si cambió)
  useEffect(() => {
    if (initialLoad && debouncedSearch !== '') {
      loadResidentes(1, rowsPerPage); // Reset a página 1 en búsquedas
    }
  }, [debouncedSearch]);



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

  const handleSync = async () => {
    if (!token) return;

    try {
      setSyncing(true);
      console.log('🔄 Iniciando sincronización desde entradasalida...');
      
      const response = await residentesService.syncFromEntradasalida(token);
      
      if (response.success) {
        console.log('✅ Sincronización exitosa:', response.data);
        showToast(
          `Sincronización completada exitosamente`, 
          'success'
        );
        await loadResidentes(); // Recargar la lista
      } else {
        console.log('❌ Error en sincronización:', response.error);
        showToast('Error en la sincronización: ' + response.error, 'error');
      }
    } catch (error) {
      console.error('❌ Error al sincronizar:', error);
      showToast('Error al sincronizar residentes', 'error');
    } finally {
      setSyncing(false);
    }
  };

  // Funciones para manejar paginación
  const handleChangePage = (_event: unknown, newPage: number) => {
    setCurrentPage(newPage + 1); // Material-UI usa índice base 0, nosotros base 1
    loadResidentes(newPage + 1, rowsPerPage);
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newRowsPerPage = parseInt(event.target.value, 10);
    setRowsPerPage(newRowsPerPage);
    setCurrentPage(1); // Reset a la primera página
    loadResidentes(1, newRowsPerPage);
  };

  const handleFirstPage = () => {
    setCurrentPage(1);
    loadResidentes(1, rowsPerPage);
  };

  const handleLastPage = () => {
    setCurrentPage(totalPages);
    loadResidentes(totalPages, rowsPerPage);
  };

  const handlePreviousPage = () => {
    if (currentPage > 1) {
      const newPage = currentPage - 1;
      setCurrentPage(newPage);
      loadResidentes(newPage, rowsPerPage);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      const newPage = currentPage + 1;
      setCurrentPage(newPage);
      loadResidentes(newPage, rowsPerPage);
    }
  };

  // 🚀 Optimización: useMemo para stats
  const stats = useMemo(() => ({
    total: totalResidentes, // Usar el total real de la base de datos
    activos: residentes.filter(r => r.estado === 'activo').length,
    propietarios: residentes.filter(r => r.tipo_residente === 'propietario').length,
    arrendatarios: residentes.filter(r => r.tipo_residente === 'arrendatario').length,
  }), [residentes, totalResidentes]);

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
                Total de Residentes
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
              <HomeIcon sx={{ fontSize: { xs: 24, sm: 32 }, color: 'primary.main' }} />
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
              <HomeIcon sx={{ fontSize: { xs: 24, sm: 32 }, color: 'info.main' }} />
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
                Arrendatarios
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
                {stats.arrendatarios}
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
              <ApartmentIcon sx={{ fontSize: { xs: 24, sm: 32 }, color: 'warning.main' }} />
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
          <Tooltip title="Sincronizar desde entradasalida">
            <IconButton
              onClick={handleSync}
              disabled={syncing || loading}
              sx={{ 
                bgcolor: 'success.main',
                color: 'white',
                '&:hover': {
                  bgcolor: 'success.dark',
                },
                '&:disabled': {
                  bgcolor: 'action.disabled',
                  color: 'action.disabled',
                }
              }}
            >
              <SyncIcon sx={{ 
                animation: syncing ? 'spin 1s linear infinite' : 'none',
                '@keyframes spin': {
                  '0%': { transform: 'rotate(0deg)' },
                  '100%': { transform: 'rotate(360deg)' }
                }
              }} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Actualizar lista">
            <IconButton
              onClick={() => loadResidentes()}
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
            {residentes.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 8 }}>
                  <Typography color="text.secondary">
                    No se encontraron residentes
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              residentes.map((residente) => (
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
                             residente.tipo_residente === 'invitado' ? 'Invitado' : 
                             residente.tipo_residente || 'Residente'}
                      size="small"
                      color={residente.tipo_residente === 'propietario' ? 'primary' : 
                             residente.tipo_residente === 'arrendatario' ? 'secondary' : 
                             residente.tipo_residente === 'invitado' ? 'warning' : 'default'}
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={residente.estado === 'activo' ? 'Activo' : 'Inactivo'}
                      size="small"
                      color={residente.estado === 'activo' ? 'success' : 'default'}
                      sx={{ 
                        minWidth: 'fit-content',
                        '& .MuiChip-label': {
                          whiteSpace: 'nowrap',
                          overflow: 'visible'
                        }
                      }}
                    />
                  </TableCell>
                  <TableCell align="center">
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
              Mostrando {((currentPage - 1) * rowsPerPage) + 1} - {Math.min(currentPage * rowsPerPage, totalResidentes)} de {totalResidentes} residentes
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
                <MenuItem value="invitado">Invitado</MenuItem>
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
                <MenuItem value="suspendido">Suspendido</MenuItem>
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
