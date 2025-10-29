'use client';

import React, { useState, useEffect, useCallback, useMemo, memo } from 'react';
import { 
  Box, 
  Typography, 
  Button, 
  Card, 
  Paper, 
  TextField, 
  Table, 
  TableBody, 
  TableCell, 
  TableContainer, 
  TableHead, 
  TableRow, 
  IconButton, 
  Tooltip, 
  Chip, 
  Avatar, 
  InputAdornment, 
  Pagination,
  Switch
} from '@mui/material';
import { 
  Search as SearchIcon, 
  People as PeopleIcon, 
  CheckCircle as CheckCircleIcon, 
  Cancel as CancelIcon, 
  Add as AddIcon, 
  Edit as EditIcon, 
  Delete as DeleteIcon
} from '@mui/icons-material';
import { useAuth } from '@/app/context/AuthContext';
import { useDebounce } from '@/app/lib/hooks/useDebounce';
import { useErrorHandler } from '@/app/lib/hooks/useErrorHandler';
import { useRealtimeUsuarios } from '@/app/hooks/useRealtimeUsuarios';
import { supabaseUsersService, SupabaseUser, UserFilters } from '@/app/services/supabase-users.service';
import TableSkeleton from '@/app/components/common/TableSkeleton';
import LoadDataButton from '@/app/components/common/LoadDataButton';

interface UsuariosTableProps {
  onEditUser: (user: SupabaseUser) => void;
  onCreateUser: () => void;
  onDeleteUser: (user: SupabaseUser) => void;
  onStatusChange: (id: number, status: string) => void;
  refreshTrigger?: number;
}

function UsuariosTable({ onEditUser, onCreateUser, onDeleteUser, onStatusChange, refreshTrigger }: UsuariosTableProps) {
  const { token } = useAuth();
  const { handleApiError } = useErrorHandler();
  
  
  // Estados principales
  const [usuarios, setUsuarios] = useState<SupabaseUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [initialLoad, setInitialLoad] = useState(false);
  const [isOptimisticUpdate, setIsOptimisticUpdate] = useState(false);
  const initialLoadCompleteRef = React.useRef(false);
  
  // Estados de filtros y paginación
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);
  
  // Estados de datos auxiliares
  const [stats, setStats] = useState({
    total: 0,
    activos: 0,
    inactivos: 0
  });
  
  // Debounce para búsqueda
  const debouncedSearch = useDebounce(search, 500);
  
  const loadUsers = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true);
      
      const filters: UserFilters = {
        search: debouncedSearch,
        page,
        limit,
        sortBy: 'created_at',
        sortOrder: 'desc'
      };
      
      const response = await supabaseUsersService.getUsers(filters);
      
      if (response.success && response.data) {
        setUsuarios(response.data.data);
        setTotal(response.data.total);
        setTotalPages(response.data.totalPages);
      } else {
        setUsuarios([]);
        handleApiError(response.error, 'cargar usuarios');
      }
    } catch (error) {
      handleApiError(error, 'cargar usuarios');
      setUsuarios([]);
    } finally {
      setLoading(false);
    }
  }, [token, debouncedSearch, page, limit, handleApiError]);
  
  const loadStats = useCallback(async () => {
    if (!token) return;
    
    try {
      const statsResponse = await supabaseUsersService.getUserStatusStats();
      if (statsResponse.success && statsResponse.data) {
        setStats(statsResponse.data);
      }
    } catch (error) {
      console.error('Error cargando estadísticas:', error);
    }
  }, [token]);

  // Callbacks estables para evitar re-renders
  const handleNewUser = useCallback((_newUser: SupabaseUser) => {
    // Solo recargar si no hay un refreshTrigger activo (evitar doble recarga)
    // El refreshTrigger ya maneja la recarga completa
    if (!refreshTrigger || refreshTrigger === 0) {
      loadUsers();
      loadStats();
    }
  }, [loadUsers, loadStats, refreshTrigger]);

  const handleUserUpdate = useCallback((updatedUser: SupabaseUser) => {
    // Solo actualizar si no hay una actualización optimista en curso
    if (!isOptimisticUpdate) {
      // Actualizar usuario en la lista local
      setUsuarios(prevUsuarios => 
        prevUsuarios.map(u => 
          u.id === updatedUser.id ? { ...u, ...updatedUser } : u
        )
      );
      // Recargar estadísticas
      loadStats();
    }
  }, [loadStats, isOptimisticUpdate]);

  const handleUserDelete = useCallback((deletedUserId: number) => {
    // Remover usuario de la lista local
    setUsuarios(prevUsuarios => 
      prevUsuarios.filter(u => u.id !== deletedUserId)
    );
    // Recargar estadísticas
    loadStats();
  }, [loadStats]);

  // Hook de tiempo real para usuarios
  useRealtimeUsuarios({
    token: token || '',
    onNewUser: handleNewUser,
    onUserUpdate: handleUserUpdate,
    onUserDelete: handleUserDelete
  });

  const loadInitialData = async () => {
    try {
      setLoading(true);
      
      // Cargar estadísticas y usuarios
      await Promise.all([
        loadStats(),
        loadUsers()
      ]);
      
      // Marcar que la carga inicial está completa
      initialLoadCompleteRef.current = true;
      
    } catch (error) {
      handleApiError(error, 'cargar datos iniciales');
    } finally {
      setLoading(false);
    }
  };

  // Cargar datos iniciales
  useEffect(() => {
    if (token && !initialLoad) {
      setInitialLoad(true);
      loadInitialData();
    }
  }, [token, initialLoad]);
  
  // Recargar cuando cambien los filtros (después de la carga inicial)
  useEffect(() => {
    // Solo recargar si la carga inicial está completa y no hay actualización optimista
    if (initialLoadCompleteRef.current && !isOptimisticUpdate && token && initialLoad) {
      loadUsers();
    }
    // No incluir loadUsers en dependencias para evitar recargas múltiples
    // loadUsers ya está memoizado con sus propias dependencias
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, page, initialLoad, isOptimisticUpdate, token]);

  // Recargar cuando cambie el refreshTrigger
  useEffect(() => {
    if (refreshTrigger && refreshTrigger > 0 && token) {
      // Cargar tanto usuarios como estadísticas para actualizar las cards
      loadUsers();
      loadStats();
    }
    // No incluir loadUsers y loadStats en dependencias para evitar recargas múltiples
    // Estas funciones ya están memoizadas con sus propias dependencias
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshTrigger, token]);
  
  const handlePageChange = (_event: React.ChangeEvent<unknown>, value: number) => {
    setPage(value);
  };
  
  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(event.target.value);
    setPage(1); // Reset a primera página
  };
  
  // Memoizar estadísticas para evitar recálculos
  const memoizedStats = useMemo(() => stats, [stats]);
  
  return (
    <Box sx={{ px: { xs: 0, sm: 1 }, py: { xs: 0.5, sm: 1 } }}>

      {/* Stats Cards - Responsive Grid */}
      <Box sx={{ 
        display: 'grid', 
        gridTemplateColumns: { 
          xs: '1fr', 
          sm: 'repeat(2, 1fr)', 
          md: 'repeat(3, 1fr)' 
        }, 
        gap: { xs: 1, sm: 1.5, md: 2 }, 
        mb: { xs: 1.5, sm: 2 },
        px: { xs: 0.5, sm: 0 },
      }}>
        {/* Total de Usuarios */}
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
                Total de Usuarios
              </Typography>
              <Typography 
                variant="h4" 
                sx={{ 
                  fontWeight: 'bold',
                  fontSize: { xs: '1.5rem', sm: '2rem' }
                }}
              >
                {memoizedStats.total.toLocaleString()}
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
              <PeopleIcon sx={{ fontSize: 24, color: 'primary.main' }} />
            </Box>
          </Box>
        </Card>

        {/* Usuarios Activos */}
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
                Usuarios Activos
              </Typography>
              <Typography 
                variant="h4" 
                sx={{ 
                  fontWeight: 'bold', 
                  mb: 0.5, 
                  color: 'success.main',
                  fontSize: { xs: '1.25rem', sm: '1.5rem', md: '2rem', lg: '2.125rem' },
                  lineHeight: 1.2
                }}
              >
                {memoizedStats.activos.toLocaleString()}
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

        {/* Usuarios Inactivos */}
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
                Usuarios Inactivos
              </Typography>
              <Typography 
                variant="h4" 
                sx={{ 
                  fontWeight: 'bold', 
                  mb: 0.5, 
                  color: 'warning.main',
                  fontSize: { xs: '1.25rem', sm: '1.5rem', md: '2rem', lg: '2.125rem' },
                  lineHeight: 1.2
                }}
              >
                {memoizedStats.inactivos.toLocaleString()}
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
              <CancelIcon sx={{ fontSize: 24, color: 'warning.main' }} />
            </Box>
          </Box>
        </Card>

      </Box>

      {/* Filtros y Acciones - Responsive */}
      <Paper sx={{ 
        p: { xs: 1.5, sm: 2 }, 
        mb: { xs: 1.5, sm: 2 },
        borderRadius: { xs: 1, sm: 1.5 },
        boxShadow: { xs: '0 2px 8px rgba(0,0,0,0.1)', sm: '0 4px 12px rgba(0,0,0,0.15)' },
        mx: { xs: 0.5, sm: 0 }
      }}>
        {/* Barra de búsqueda y filtros */}
        <Box sx={{ 
          display: 'flex', 
          gap: { xs: 1, sm: 1.5, md: 2 }, 
          flexWrap: 'wrap', 
          alignItems: { xs: 'stretch', sm: 'center' },
          flexDirection: { xs: 'column', sm: 'row' },
          mb: { xs: 2, sm: 2 }
        }}>
          {/* Campo de búsqueda */}
          <TextField
            placeholder="Buscar usuarios..."
            variant="outlined"
            size="small"
            value={search}
            onChange={handleSearchChange}
            sx={{ 
              flexGrow: 1, 
              minWidth: { xs: '100%', sm: 280, md: 320 },
              width: { xs: '100%', sm: 'auto' },
              // 📱 OPTIMIZACIONES MOBILE
              '& .MuiOutlinedInput-root': {
                fontSize: { xs: '0.875rem', sm: '0.875rem' }
              }
            }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />
                </InputAdornment>
              ),
            }}
          />
          
          <Button
            variant="contained"
            startIcon={<AddIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />}
            onClick={onCreateUser}
            sx={{ 
              whiteSpace: 'nowrap',
              minWidth: 'fit-content',
              fontSize: { xs: '0.875rem', sm: '0.875rem' },
              height: { xs: 44, sm: 40 },
              fontWeight: { xs: 600, sm: 500 }
            }}
          >
            Nuevo Usuario
          </Button>
        </Box>
      </Paper>

      {/* Tabla */}
      {!initialLoad ? (
        <LoadDataButton
          onLoad={loadUsers}
          loading={loading}
          hasData={usuarios.length > 0}
          dataCount={usuarios.length}
          title="Cargar Usuarios"
        />
      ) : loading ? (
        <TableSkeleton rows={8} columns={6} showHeader={true} />
      ) : (
        <>
          <TableContainer 
            component={Paper}
            data-testid="usuarios-table"
            sx={{ 
              // 📱 SCROLL SOLO EN MOBILE, AJUSTE AUTOMÁTICO EN DESKTOP
              overflowX: { xs: 'auto', sm: 'visible' },
              overflowY: 'visible',
              // 📱 OPTIMIZACIONES MOBILE
              touchAction: { xs: 'pan-x', sm: 'auto' },
              WebkitOverflowScrolling: { xs: 'touch', sm: 'auto' },
              mx: { xs: 0.5, sm: 0 },
              '& .MuiTable-root': {
                minWidth: { xs: 800, sm: '100%' }, // Ancho mínimo solo en mobile
                width: '100%',
                tableLayout: { xs: 'auto', sm: 'fixed' } // Layout fijo en desktop
              },
              // Scrollbar solo en mobile
              '&::-webkit-scrollbar': {
                height: { xs: 8, sm: 0 },
                width: { xs: 8, sm: 0 }
              },
              '&::-webkit-scrollbar-track': {
                backgroundColor: { xs: 'rgba(0,0,0,0.05)', sm: 'transparent' },
                borderRadius: 4,
              },
              '&::-webkit-scrollbar-thumb': {
                backgroundColor: { xs: 'rgba(0,0,0,0.2)', sm: 'transparent' },
                borderRadius: 4,
                '&:hover': {
                  backgroundColor: { xs: 'rgba(0,0,0,0.4)', sm: 'transparent' },
                },
              },
              // Indicador visual solo en mobile
              position: 'relative',
              '&::after': {
                content: '""',
                position: 'absolute',
                top: 0,
                right: 0,
                bottom: 0,
                width: 20,
                background: 'linear-gradient(to left, rgba(255,255,255,0.8), transparent)',
                pointerEvents: 'none',
                display: { xs: 'block', sm: 'none' }
              }
            }}
          >
            <Table>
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
                  <TableCell sx={{ minWidth: { xs: 180, sm: 'auto' }, width: { xs: 'auto', sm: '30%' } }}>
                    Usuario
                  </TableCell>
                  <TableCell sx={{ minWidth: { xs: 150, sm: 'auto' }, width: { xs: 'auto', sm: '25%' } }}>
                    Email
                  </TableCell>
                  <TableCell sx={{ minWidth: { xs: 120, sm: 'auto' }, width: { xs: 'auto', sm: '15%' } }}>
                    Perfil
                  </TableCell>
                  <TableCell sx={{ minWidth: { xs: 100, sm: 'auto' }, width: { xs: 'auto', sm: '10%' } }}>
                    Estado
                  </TableCell>
                  <TableCell sx={{ minWidth: { xs: 120, sm: 'auto' }, width: { xs: 'auto', sm: '9%' } }}>
                    Último Acceso
                  </TableCell>
                  <TableCell align="center" sx={{ minWidth: { xs: 160, sm: 'auto' }, width: { xs: 'auto', sm: '14%' } }}>
                    Acciones
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {usuarios.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 8 }}>
                      <Typography color="text.secondary">
                        No se encontraron usuarios
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  usuarios.map((usuario) => (
                    <TableRow key={usuario.id} hover>
                    <TableCell sx={{ 
                      minWidth: { xs: 180, sm: 'auto' },
                      width: { xs: 'auto', sm: '30%' },
                      py: { xs: 1, sm: 1.5 }
                    }}>
                        <Box sx={{ 
                          display: 'flex', 
                          alignItems: { xs: 'flex-start', sm: 'center' },
                          gap: { xs: 1, sm: 2 },
                          flexDirection: { xs: 'column', sm: 'row' }
                        }}>
                          <Avatar sx={{ 
                            bgcolor: 'primary.main',
                            width: { xs: 32, sm: 40 },
                            height: { xs: 32, sm: 40 },
                            fontSize: { xs: '0.75rem', sm: '0.875rem' }
                          }}>
                            {usuario.nombre.charAt(0)}{usuario.apellido.charAt(0)}
                          </Avatar>
                          <Box sx={{ minWidth: 0, flex: 1 }}>
                            <Typography 
                              variant="body2" 
                              sx={{ 
                                fontWeight: 'medium',
                                fontSize: { xs: '0.75rem', sm: '0.875rem' },
                                lineHeight: 1.2,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap'
                              }}
                            >
                              {usuario.nombre} {usuario.apellido}
                            </Typography>
                            <Typography 
                              variant="caption" 
                              color="text.secondary"
                              sx={{ 
                                fontSize: { xs: '0.65rem', sm: '0.75rem' },
                                display: { xs: 'none', sm: 'block' }
                              }}
                            >
                              @{usuario.username}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                    <TableCell sx={{ 
                      minWidth: { xs: 150, sm: 'auto' },
                      width: { xs: 'auto', sm: '25%' },
                      py: { xs: 1, sm: 1.5 }
                    }}>
                        <Typography 
                          variant="body2"
                          sx={{ 
                            fontSize: { xs: '0.75rem', sm: '0.875rem' },
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            maxWidth: { xs: 120, sm: 'none' }
                          }}
                        >
                          {usuario.email}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ 
                        minWidth: { xs: 120, sm: 'auto' },
                        width: { xs: 'auto', sm: '15%' },
                        py: { xs: 1, sm: 1.5 }
                      }}>
                        <Chip
                          label={usuario.roles?.nombre || 'Sin perfil'}
                          size="small"
                          color="secondary"
                          variant="outlined"
                          sx={{ 
                            fontSize: { xs: '0.65rem', sm: '0.75rem' },
                            height: { xs: 20, sm: 24 }
                          }}
                        />
                      </TableCell>
                      <TableCell sx={{ 
                        minWidth: { xs: 100, sm: 'auto' },
                        width: { xs: 'auto', sm: '10%' },
                        py: { xs: 1, sm: 1.5 }
                      }}>
                        <Box sx={{ 
                          display: 'flex', 
                          alignItems: 'center', 
                          justifyContent: 'center',
                          gap: 1
                        }}>
                          <Switch
                            checked={usuario.estado === 'activo'}
                            onChange={async () => {
                              const nuevoEstado = usuario.estado === 'activo' ? 'inactivo' : 'activo';
                              
                              // Marcar como actualización optimista para evitar conflictos con tiempo real
                              setIsOptimisticUpdate(true);
                              
                              // Actualización optimista: cambiar el estado inmediatamente en la UI
                              setUsuarios(prevUsuarios => 
                                prevUsuarios.map(u => 
                                  u.id === usuario.id 
                                    ? { ...u, estado: nuevoEstado as 'activo' | 'inactivo' }
                                    : u
                                )
                              );
                              
                              // Actualizar estadísticas inmediatamente
                              setStats(prevStats => {
                                const newStats = { ...prevStats };
                                if (usuario.estado === 'activo') {
                                  newStats.activos--;
                                  newStats.inactivos++;
                                } else {
                                  newStats.activos++;
                                  newStats.inactivos--;
                                }
                                return newStats;
                              });
                              
                              // Llamar al servicio en segundo plano
                              try {
                                await onStatusChange(usuario.id, nuevoEstado);
                                // Resetear flag después de éxito con un pequeño delay
                                setTimeout(() => setIsOptimisticUpdate(false), 1000);
                              } catch (error) {
                                // Revertir la actualización optimista si falla
                                console.error('Error en el servicio, revirtiendo cambio:', error);
                                setUsuarios(prevUsuarios => 
                                  prevUsuarios.map(u => 
                                    u.id === usuario.id 
                                      ? { ...u, estado: usuario.estado }
                                      : u
                                  )
                                );
                                
                                // Revertir estadísticas
                                setStats(prevStats => {
                                  const newStats = { ...prevStats };
                                  if (usuario.estado === 'activo') {
                                    newStats.activos++;
                                    newStats.inactivos--;
                                  } else {
                                    newStats.activos--;
                                    newStats.inactivos++;
                                  }
                                  return newStats;
                                });
                                // Resetear flag después de revertir
                                setIsOptimisticUpdate(false);
                              }
                            }}
                            color="success"
                            size="small"
                            sx={{
                              '& .MuiSwitch-thumb': {
                                backgroundColor: usuario.estado === 'activo' ? '#4caf50' : '#f5f5f5',
                                boxShadow: usuario.estado === 'activo' ? '0 2px 4px rgba(76, 175, 80, 0.3)' : '0 2px 4px rgba(0, 0, 0, 0.1)',
                              },
                              '& .MuiSwitch-track': {
                                backgroundColor: usuario.estado === 'activo' ? 'rgba(76, 175, 80, 0.3)' : 'rgba(0, 0, 0, 0.1)',
                                opacity: 1,
                              },
                              '&:hover .MuiSwitch-thumb': {
                                backgroundColor: usuario.estado === 'activo' ? '#45a049' : '#e0e0e0',
                              },
                              '&:hover .MuiSwitch-track': {
                                backgroundColor: usuario.estado === 'activo' ? 'rgba(76, 175, 80, 0.4)' : 'rgba(0, 0, 0, 0.15)',
                              },
                            }}
                          />
                          <Typography 
                            variant="caption" 
                            sx={{ 
                              fontSize: { xs: '0.65rem', sm: '0.75rem' },
                              color: usuario.estado === 'activo' ? 'success.main' : 'text.secondary',
                              fontWeight: usuario.estado === 'activo' ? 600 : 400,
                              minWidth: { xs: 40, sm: 50 },
                              textAlign: 'center'
                            }}
                          >
                            {usuario.estado === 'activo' ? 'Activo' : 'Inactivo'}
                          </Typography>
                        </Box>
                      </TableCell>
                    <TableCell sx={{ 
                      minWidth: { xs: 120, sm: 'auto' },
                      width: { xs: 'auto', sm: '9%' },
                      py: { xs: 1, sm: 1.5 }
                    }}>
                        <Typography 
                          variant="caption" 
                          color="text.secondary"
                          sx={{ 
                            fontSize: { xs: '0.65rem', sm: '0.75rem' }
                          }}
                        >
                          {usuario.ultimo_acceso ? 
                            new Date(usuario.ultimo_acceso).toLocaleDateString() : 
                            '-'
                          }
                        </Typography>
                      </TableCell>
                    <TableCell 
                      align="center"
                      sx={{ 
                        minWidth: { xs: 160, sm: 'auto' },
                        width: { xs: 'auto', sm: '14%' },
                        py: { xs: 1, sm: 1.5 }
                      }}
                    >
                        <Box sx={{ 
                          display: 'flex', 
                          gap: { xs: 1, sm: 2 },
                          justifyContent: 'center',
                          alignItems: 'center',
                          flexWrap: { xs: 'wrap', sm: 'nowrap' }
                        }}>
                          <Tooltip title="Editar">
                            <IconButton 
                              size="small" 
                              color="primary" 
                              onClick={() => onEditUser(usuario)}
                              sx={{ 
                                width: { xs: 28, sm: 32 },
                                height: { xs: 28, sm: 32 },
                                minWidth: { xs: 28, sm: 32 },
                                minHeight: { xs: 28, sm: 32 }
                              }}
                            >
                              <EditIcon sx={{ fontSize: { xs: 14, sm: 16 } }} />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Eliminar">
                            <IconButton 
                              size="small" 
                              color="error"
                              onClick={() => onDeleteUser(usuario)}
                              sx={{ 
                                width: { xs: 28, sm: 32 },
                                height: { xs: 28, sm: 32 },
                                minWidth: { xs: 28, sm: 32 },
                                minHeight: { xs: 28, sm: 32 }
                              }}
                            >
                              <DeleteIcon sx={{ fontSize: { xs: 14, sm: 16 } }} />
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

          {/* Paginación */}
          {totalPages > 1 && (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
              <Pagination
                count={totalPages}
                page={page}
                onChange={handlePageChange}
                color="primary"
                size="small"
              />
            </Box>
          )}

          {/* Información de paginación */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 2 }}>
            <Typography variant="body2" color="text.secondary">
              Mostrando {usuarios.length} de {total} usuarios
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Página {page} de {totalPages}
            </Typography>
          </Box>
        </>
      )}
    </Box>
  );
}

export default memo(UsuariosTable);
