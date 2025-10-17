'use client';

import React, { useState, useEffect, useCallback, useMemo, memo } from 'react';
import { 
  Box, 
  Typography, 
  Button, 
  Card, 
  Paper, 
  TextField, 
  Select, 
  MenuItem, 
  FormControl, 
  InputLabel, 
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
  useTheme,
  useMediaQuery
} from '@mui/material';
import { 
  Search as SearchIcon, 
  People as PeopleIcon, 
  CheckCircle as CheckCircleIcon, 
  Cancel as CancelIcon, 
  Block as BlockIcon, 
  Add as AddIcon, 
  Edit as EditIcon, 
  ToggleOn as ToggleOnIcon, 
  ToggleOff as ToggleOffIcon, 
  Delete as DeleteIcon, 
  Refresh as RefreshIcon 
} from '@mui/icons-material';
import { useAuth } from '@/app/context/AuthContext';
import { useToast } from '@/app/components/common/Toast';
import { useDebounce } from '@/app/lib/hooks/useDebounce';
import { useRealtimeSync } from '@/app/lib/hooks/useRealtimeSync';
import { useErrorHandler } from '@/app/lib/hooks/useErrorHandler';
import { supabaseUsersService, SupabaseUser, UserFilters } from '@/app/services/supabase-users.service';
import SyncStatus from '@/app/components/common/SyncStatus';
import TableSkeleton from '@/app/components/common/TableSkeleton';
import LoadDataButton from '@/app/components/common/LoadDataButton';

interface UsuariosTableProps {
  onEditUser: (user: SupabaseUser) => void;
  onCreateUser: () => void;
  onDeleteUser: (id: number) => void;
  onStatusChange: (id: number, status: string) => void;
  refreshTrigger?: number;
}

function UsuariosTable({ onEditUser, onCreateUser, onDeleteUser, onStatusChange, refreshTrigger }: UsuariosTableProps) {
  const { token } = useAuth();
  const { showToast } = useToast();
  const { handleApiError } = useErrorHandler();
  
  // 📱 MEDIA QUERIES PARA RESPONSIVIDAD AVANZADA
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.between('sm', 'md'));
  const isDesktop = useMediaQuery(theme.breakpoints.up('lg'));
  
  // Estados principales
  const [usuarios, setUsuarios] = useState<SupabaseUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [initialLoad, setInitialLoad] = useState(false);
  const [isOptimisticUpdate, setIsOptimisticUpdate] = useState(false);
  
  // Estados de filtros y paginación
  const [search, setSearch] = useState('');
  const [rolFilter, setRolFilter] = useState<number | ''>('');
  const [estadoFilter, setEstadoFilter] = useState<string>('');
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);
  
  // Estados de datos auxiliares
  const [roles, setRoles] = useState<any[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    activos: 0,
    inactivos: 0,
    bloqueados: 0
  });
  
  // Debounce para búsqueda
  const debouncedSearch = useDebounce(search, 500);
  
  // Configurar tiempo real
  const realtimeSync = useRealtimeSync({
    enabled: initialLoad,
    onDataChange: (payload) => {
      console.log('Cambio en tiempo real:', payload);
      loadUsers();
      
      if (payload.eventType === 'INSERT') {
        showToast('Nuevo usuario agregado', 'info');
      } else if (payload.eventType === 'UPDATE') {
        showToast('Usuario actualizado', 'info');
      } else if (payload.eventType === 'DELETE') {
        showToast('Usuario eliminado', 'info');
      }
    },
    onConnectionChange: (connected) => {
      if (connected) {
        showToast('Sincronización en tiempo real activada', 'success');
      }
    },
    onError: (error) => {
      handleApiError(error, 'sincronización en tiempo real');
    }
  });
  
  const loadUsers = useCallback(async () => {
    if (!token) return;
    
    console.log('loadUsers ejecutándose...');
    try {
      setLoading(true);
      
      const filters: UserFilters = {
        search: debouncedSearch,
        rol_id: rolFilter || undefined,
        estado: estadoFilter || undefined,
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
        
        // Calcular estadísticas
        const statsData = response.data.data.reduce((acc, user) => {
          acc.total++;
          if (user.estado === 'activo') acc.activos++;
          else if (user.estado === 'inactivo') acc.inactivos++;
          else if (user.estado === 'bloqueado') acc.bloqueados++;
          return acc;
        }, { total: 0, activos: 0, inactivos: 0, bloqueados: 0 });
        
        setStats(statsData);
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
  }, [token, debouncedSearch, rolFilter, estadoFilter, page, limit, handleApiError]);
  
  const loadInitialData = async () => {
    try {
      setLoading(true);
      
      // Cargar roles y perfiles en paralelo
      const [rolesResponse, perfilesResponse] = await Promise.all([
        supabaseUsersService.getRoles(),
        supabaseUsersService.getPerfiles()
      ]);
      
      if (rolesResponse.success) {
        setRoles(rolesResponse.data || []);
      } else {
        handleApiError(rolesResponse.error, 'cargar roles');
      }
      
      if (perfilesResponse.success) {
        // setPerfiles(perfilesResponse.data || []);
      } else {
        handleApiError(perfilesResponse.error, 'cargar perfiles');      
      }
      
      // Cargar usuarios
      await loadUsers();
      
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
  
  // Recargar cuando cambien los filtros
  useEffect(() => {
    if (initialLoad && !isOptimisticUpdate) {
      console.log('useEffect filtros ejecutándose:', { debouncedSearch, rolFilter, estadoFilter, page });
      loadUsers();
    }
  }, [debouncedSearch, rolFilter, estadoFilter, page, isOptimisticUpdate]);

  // Recargar cuando cambie el refreshTrigger (solo para casos no optimistas)
  useEffect(() => {
    if (initialLoad && refreshTrigger && refreshTrigger > 0) {
      console.log('RefreshTrigger detectado, recargando usuarios...');
      loadUsers();
    }
  }, [refreshTrigger, initialLoad]);
  
  const handleRefresh = () => {
    loadUsers();
    showToast('Datos actualizados', 'info');
  };
  
  const handlePageChange = (_event: React.ChangeEvent<unknown>, value: number) => {
    setPage(value);
  };
  
  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(event.target.value);
    setPage(1); // Reset a primera página
  };
  
  const handleRolFilterChange = (event: any) => {
    setRolFilter(event.target.value);
    setPage(1);
  };
  
  const handleEstadoFilterChange = (event: any) => {
    setEstadoFilter(event.target.value);
    setPage(1);
  };
  
  const clearFilters = () => {
    setSearch('');
    setRolFilter('');
    setEstadoFilter('');
    setPage(1);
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
          md: 'repeat(2, 1fr)', 
          lg: 'repeat(4, 1fr)' 
        }, 
        gap: { xs: 1, sm: 1.5, md: 2, lg: 3 }, 
        mb: { xs: 1.5, sm: 2, md: 2.5 },
        // 📱 OPTIMIZACIONES MOBILE AVANZADAS
        px: { xs: 0.5, sm: 0 },
        // Optimizaciones específicas por dispositivo
        ...(isMobile && {
          gap: 0.75,
          mb: 1,
        }),
        ...(isTablet && {
          gap: 1.5,
          mb: 2,
        }),
        ...(isDesktop && {
          gap: 3,
          mb: 2.5,
        }),
      }}>
        {/* Total de Usuarios */}
        <Card sx={{ 
          height: '100%',
          minHeight: { xs: 100, sm: 120, md: 140 },
          borderRadius: { xs: 1, sm: 1.5 },
          boxShadow: { xs: '0 2px 8px rgba(0,0,0,0.1)', sm: '0 4px 12px rgba(0,0,0,0.15)' },
          transition: 'all 0.3s ease',
          cursor: 'pointer',
          p: { xs: 1.5, sm: 2, md: 3 },
          // Optimizaciones para mobile
          ...(isMobile && {
            minHeight: 100,
            height: 'auto',
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(255, 255, 255, 0.8) 100%)',
            backdropFilter: 'blur(16px)',
            border: '1px solid rgba(255, 255, 255, 0.3)',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
          }),
          '&:hover': {
            transform: { xs: 'none', sm: 'translateY(-4px)' },
            boxShadow: { xs: '0 4px 16px rgba(0,0,0,0.15)', sm: '0 8px 24px rgba(0,0,0,0.2)' },
          },
        }}>
          <Box sx={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'flex-start',
            flexDirection: { xs: 'column', sm: 'row' },
            gap: { xs: 1, sm: 0 }
          }}>
            <Box sx={{ flex: 1 }}>
              <Typography 
                variant="body2" 
                color="text.secondary" 
                sx={{ 
                  mb: { xs: 0.5, sm: 1 },
                  fontSize: { xs: '0.7rem', sm: '0.75rem', md: '0.875rem' },
                  fontWeight: { xs: 500, sm: 400 }
                }}
              >
                Total de Usuarios
              </Typography>
              <Typography 
                variant="h4" 
                sx={{ 
                  fontWeight: 'bold', 
                  mb: 0.5,
                  fontSize: { xs: '1.25rem', sm: '1.5rem', md: '2rem', lg: '2.125rem' },
                  lineHeight: 1.2
                }}
              >
                {memoizedStats.total.toLocaleString()}
              </Typography>
            </Box>
            <Box sx={{ 
              width: { xs: 40, sm: 48, md: 56 }, 
              height: { xs: 40, sm: 48, md: 56 }, 
              borderRadius: 2, 
              bgcolor: 'rgba(25, 118, 210, 0.1)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              alignSelf: { xs: 'flex-end', sm: 'auto' }
            }}>
              <PeopleIcon sx={{ fontSize: { xs: 20, sm: 24, md: 32 }, color: 'primary.main' }} />
            </Box>
          </Box>
        </Card>

        {/* Usuarios Activos */}
        <Card sx={{ 
          height: '100%',
          minHeight: { xs: 100, sm: 120, md: 140 },
          borderRadius: { xs: 1, sm: 1.5 },
          boxShadow: { xs: '0 2px 8px rgba(0,0,0,0.1)', sm: '0 4px 12px rgba(0,0,0,0.15)' },
          transition: 'all 0.3s ease',
          cursor: 'pointer',
          p: { xs: 1.5, sm: 2, md: 3 },
          // Optimizaciones para mobile
          ...(isMobile && {
            minHeight: 100,
            height: 'auto',
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(255, 255, 255, 0.8) 100%)',
            backdropFilter: 'blur(16px)',
            border: '1px solid rgba(255, 255, 255, 0.3)',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
          }),
          '&:hover': {
            transform: { xs: 'none', sm: 'translateY(-4px)' },
            boxShadow: { xs: '0 4px 16px rgba(0,0,0,0.15)', sm: '0 8px 24px rgba(0,0,0,0.2)' },
          },
        }}>
          <Box sx={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'flex-start',
            flexDirection: { xs: 'column', sm: 'row' },
            gap: { xs: 1, sm: 0 }
          }}>
            <Box sx={{ flex: 1 }}>
              <Typography 
                variant="body2" 
                color="text.secondary" 
                sx={{ 
                  mb: { xs: 0.5, sm: 1 },
                  fontSize: { xs: '0.7rem', sm: '0.75rem', md: '0.875rem' },
                  fontWeight: { xs: 500, sm: 400 }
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
              width: { xs: 40, sm: 48, md: 56 }, 
              height: { xs: 40, sm: 48, md: 56 }, 
              borderRadius: 2, 
              bgcolor: 'rgba(76, 175, 80, 0.1)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              alignSelf: { xs: 'flex-end', sm: 'auto' }
            }}>
              <CheckCircleIcon sx={{ fontSize: { xs: 20, sm: 24, md: 32 }, color: 'success.main' }} />
            </Box>
          </Box>
        </Card>

        {/* Usuarios Inactivos */}
        <Card sx={{ 
          height: '100%',
          minHeight: { xs: 100, sm: 120, md: 140 },
          borderRadius: { xs: 1, sm: 1.5 },
          boxShadow: { xs: '0 2px 8px rgba(0,0,0,0.1)', sm: '0 4px 12px rgba(0,0,0,0.15)' },
          transition: 'all 0.3s ease',
          cursor: 'pointer',
          p: { xs: 1.5, sm: 2, md: 3 },
          // Optimizaciones para mobile
          ...(isMobile && {
            minHeight: 100,
            height: 'auto',
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(255, 255, 255, 0.8) 100%)',
            backdropFilter: 'blur(16px)',
            border: '1px solid rgba(255, 255, 255, 0.3)',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
          }),
          '&:hover': {
            transform: { xs: 'none', sm: 'translateY(-4px)' },
            boxShadow: { xs: '0 4px 16px rgba(0,0,0,0.15)', sm: '0 8px 24px rgba(0,0,0,0.2)' },
          },
        }}>
          <Box sx={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'flex-start',
            flexDirection: { xs: 'column', sm: 'row' },
            gap: { xs: 1, sm: 0 }
          }}>
            <Box sx={{ flex: 1 }}>
              <Typography 
                variant="body2" 
                color="text.secondary" 
                sx={{ 
                  mb: { xs: 0.5, sm: 1 },
                  fontSize: { xs: '0.7rem', sm: '0.75rem', md: '0.875rem' },
                  fontWeight: { xs: 500, sm: 400 }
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
              width: { xs: 40, sm: 48, md: 56 }, 
              height: { xs: 40, sm: 48, md: 56 }, 
              borderRadius: 2, 
              bgcolor: 'rgba(255, 152, 0, 0.1)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              alignSelf: { xs: 'flex-end', sm: 'auto' }
            }}>
              <CancelIcon sx={{ fontSize: { xs: 20, sm: 24, md: 32 }, color: 'warning.main' }} />
            </Box>
          </Box>
        </Card>

        {/* Usuarios Bloqueados */}
        <Card sx={{ 
          height: '100%',
          minHeight: { xs: 100, sm: 120, md: 140 },
          borderRadius: { xs: 1, sm: 1.5 },
          boxShadow: { xs: '0 2px 8px rgba(0,0,0,0.1)', sm: '0 4px 12px rgba(0,0,0,0.15)' },
          transition: 'all 0.3s ease',
          cursor: 'pointer',
          p: { xs: 1.5, sm: 2, md: 3 },
          // Optimizaciones para mobile
          ...(isMobile && {
            minHeight: 100,
            height: 'auto',
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(255, 255, 255, 0.8) 100%)',
            backdropFilter: 'blur(16px)',
            border: '1px solid rgba(255, 255, 255, 0.3)',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
          }),
          '&:hover': {
            transform: { xs: 'none', sm: 'translateY(-4px)' },
            boxShadow: { xs: '0 4px 16px rgba(0,0,0,0.15)', sm: '0 8px 24px rgba(0,0,0,0.2)' },
          },
        }}>
          <Box sx={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'flex-start',
            flexDirection: { xs: 'column', sm: 'row' },
            gap: { xs: 1, sm: 0 }
          }}>
            <Box sx={{ flex: 1 }}>
              <Typography 
                variant="body2" 
                color="text.secondary" 
                sx={{ 
                  mb: { xs: 0.5, sm: 1 },
                  fontSize: { xs: '0.7rem', sm: '0.75rem', md: '0.875rem' },
                  fontWeight: { xs: 500, sm: 400 }
                }}
              >
                Usuarios Bloqueados
              </Typography>
              <Typography 
                variant="h4" 
                sx={{ 
                  fontWeight: 'bold', 
                  mb: 0.5, 
                  color: 'error.main',
                  fontSize: { xs: '1.25rem', sm: '1.5rem', md: '2rem', lg: '2.125rem' },
                  lineHeight: 1.2
                }}
              >
                {memoizedStats.bloqueados.toLocaleString()}
              </Typography>
            </Box>
            <Box sx={{ 
              width: { xs: 40, sm: 48, md: 56 }, 
              height: { xs: 40, sm: 48, md: 56 }, 
              borderRadius: 2, 
              bgcolor: 'rgba(244, 67, 54, 0.1)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              alignSelf: { xs: 'flex-end', sm: 'auto' }
            }}>
              <BlockIcon sx={{ fontSize: { xs: 20, sm: 24, md: 32 }, color: 'error.main' }} />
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
          
          {/* Filtros en una fila en mobile, separados en desktop */}
          <Box sx={{ 
            display: 'flex', 
            gap: { xs: 1, sm: 1.5, md: 2 },
            flexDirection: { xs: 'row', sm: 'row' },
            flexWrap: 'wrap',
            width: { xs: '100%', sm: 'auto' }
          }}>
            <FormControl 
              size="small" 
              sx={{ 
                minWidth: { xs: 'calc(50% - 4px)', sm: 120, md: 140 },
                flex: { xs: '1 1 calc(50% - 4px)', sm: '0 0 auto' }
              }}
            >
              <InputLabel sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>Rol</InputLabel>
              <Select
                value={rolFilter}
                onChange={handleRolFilterChange}
                label="Rol"
                sx={{ fontSize: { xs: '0.875rem', sm: '0.875rem' } }}
              >
                <MenuItem value="">Todos</MenuItem>
                {roles.map((rol) => (
                  <MenuItem key={rol.id} value={rol.id} sx={{ fontSize: { xs: '0.875rem', sm: '0.875rem' } }}>
                    {rol.nombre}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            
            <FormControl 
              size="small" 
              sx={{ 
                minWidth: { xs: 'calc(50% - 4px)', sm: 120, md: 140 },
                flex: { xs: '1 1 calc(50% - 4px)', sm: '0 0 auto' }
              }}
            >
              <InputLabel sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>Estado</InputLabel>
              <Select
                value={estadoFilter}
                onChange={handleEstadoFilterChange}
                label="Estado"
                sx={{ fontSize: { xs: '0.875rem', sm: '0.875rem' } }}
              >
                <MenuItem value="">Todos</MenuItem>
                <MenuItem value="activo" sx={{ fontSize: { xs: '0.875rem', sm: '0.875rem' } }}>Activo</MenuItem>
                <MenuItem value="inactivo" sx={{ fontSize: { xs: '0.875rem', sm: '0.875rem' } }}>Inactivo</MenuItem>
                <MenuItem value="bloqueado" sx={{ fontSize: { xs: '0.875rem', sm: '0.875rem' } }}>Bloqueado</MenuItem>
                <MenuItem value="pendiente" sx={{ fontSize: { xs: '0.875rem', sm: '0.875rem' } }}>Pendiente</MenuItem>
              </Select>
            </FormControl>
            
            <Button
              variant="outlined"
              onClick={clearFilters}
              size="small"
              sx={{ 
                minWidth: { xs: '100%', sm: 'auto' },
                fontSize: { xs: '0.875rem', sm: '0.875rem' },
                height: { xs: 40, sm: 40 }
              }}
            >
              Limpiar
            </Button>
          </Box>
        </Box>
        
        {/* Botones de acción */}
        <Box sx={{ 
          display: 'flex', 
          gap: { xs: 1, sm: 1.5 }, 
          alignItems: 'center',
          flexWrap: 'wrap',
          flexDirection: { xs: 'column', sm: 'row' },
          // 📱 OPTIMIZACIONES MOBILE
          '& > *': {
            width: { xs: '100%', sm: 'auto' },
            minWidth: { xs: '100%', sm: 'auto' }
          }
        }}>
          <Button
            variant="contained"
            startIcon={<AddIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />}
            onClick={onCreateUser}
            sx={{ 
              whiteSpace: 'nowrap',
              fontSize: { xs: '0.875rem', sm: '0.875rem' },
              height: { xs: 44, sm: 40 },
              fontWeight: { xs: 600, sm: 500 }
            }}
          >
            NUEVO USUARIO
          </Button>
          
          <Button
            variant="outlined"
            startIcon={<RefreshIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />}
            onClick={handleRefresh}
            disabled={loading}
            size="small"
            sx={{ 
              fontSize: { xs: '0.875rem', sm: '0.875rem' },
              height: { xs: 44, sm: 40 }
            }}
          >
            Actualizar
          </Button>
          
          <Box sx={{ 
            display: 'flex', 
            alignItems: 'center',
            width: { xs: '100%', sm: 'auto' },
            justifyContent: { xs: 'center', sm: 'flex-start' }
          }}>
            <SyncStatus
              connected={realtimeSync.connected}
              error={realtimeSync.error}
              lastSync={realtimeSync.lastSync}
              onReconnect={realtimeSync.reconnect}
              showDetails={false}
            />
          </Box>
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
                <TableRow>
                  <TableCell sx={{ 
                    minWidth: { xs: 180, sm: 'auto' },
                    width: { xs: 'auto', sm: '30%' },
                    fontSize: { xs: '0.75rem', sm: '0.875rem' },
                    fontWeight: { xs: 600, sm: 500 }
                  }}>
                    Usuario
                  </TableCell>
                  <TableCell sx={{ 
                    minWidth: { xs: 150, sm: 'auto' },
                    width: { xs: 'auto', sm: '25%' },
                    fontSize: { xs: '0.75rem', sm: '0.875rem' },
                    fontWeight: { xs: 600, sm: 500 }
                  }}>
                    Email
                  </TableCell>
                  <TableCell sx={{ 
                    minWidth: { xs: 100, sm: 'auto' },
                    width: { xs: 'auto', sm: '12%' },
                    fontSize: { xs: '0.75rem', sm: '0.875rem' },
                    fontWeight: { xs: 600, sm: 500 }
                  }}>
                    Rol
                  </TableCell>
                  <TableCell sx={{ 
                    minWidth: { xs: 100, sm: 'auto' },
                    width: { xs: 'auto', sm: '12%' },
                    fontSize: { xs: '0.75rem', sm: '0.875rem' },
                    fontWeight: { xs: 600, sm: 500 }
                  }}>
                    Perfil
                  </TableCell>
                  <TableCell sx={{ 
                    minWidth: { xs: 100, sm: 'auto' },
                    width: { xs: 'auto', sm: '10%' },
                    fontSize: { xs: '0.75rem', sm: '0.875rem' },
                    fontWeight: { xs: 600, sm: 500 }
                  }}>
                    Estado
                  </TableCell>
                  <TableCell sx={{ 
                    minWidth: { xs: 120, sm: 'auto' },
                    width: { xs: 'auto', sm: '9%' },
                    fontSize: { xs: '0.75rem', sm: '0.875rem' },
                    fontWeight: { xs: 600, sm: 500 }
                  }}>
                    Último Acceso
                  </TableCell>
                  <TableCell 
                    align="center"
                    sx={{ 
                      minWidth: { xs: 160, sm: 'auto' },
                      width: { xs: 'auto', sm: '14%' },
                      fontSize: { xs: '0.75rem', sm: '0.875rem' },
                      fontWeight: { xs: 600, sm: 500 }
                    }}
                  >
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
                        minWidth: { xs: 100, sm: 'auto' },
                        width: { xs: 'auto', sm: '12%' },
                        py: { xs: 1, sm: 1.5 }
                      }}>
                        <Chip
                          label={usuario.roles?.nombre || 'Sin rol'}
                          size="small"
                          color="primary"
                          variant="outlined"
                          sx={{ 
                            fontSize: { xs: '0.65rem', sm: '0.75rem' },
                            height: { xs: 20, sm: 24 }
                          }}
                        />
                      </TableCell>
                      <TableCell sx={{ 
                        minWidth: { xs: 100, sm: 'auto' },
                        width: { xs: 'auto', sm: '12%' },
                        py: { xs: 1, sm: 1.5 }
                      }}>
                        <Chip
                          label={usuario.perfiles?.nombre || 'Sin perfil'}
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
                        <Chip
                          label={usuario.estado}
                          size="small"
                          color={
                            usuario.estado === 'activo' ? 'success' :
                            usuario.estado === 'inactivo' ? 'default' :
                            usuario.estado === 'bloqueado' ? 'error' : 'warning'
                          }
                          sx={{ 
                            fontSize: { xs: '0.65rem', sm: '0.75rem' },
                            height: { xs: 20, sm: 24 }
                          }}
                        />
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
                          <Tooltip title={usuario.estado === 'activo' ? 'Desactivar usuario' : 'Activar usuario'}>
                            <IconButton 
                              size="small" 
                              onClick={async () => {
                                console.log('Toggle clickeado para usuario:', usuario.id, 'estado actual:', usuario.estado);
                                const nuevoEstado = usuario.estado === 'activo' ? 'inactivo' : 'activo';
                                console.log('Nuevo estado a aplicar:', nuevoEstado);
                                
                                // Marcar como actualización optimista
                                setIsOptimisticUpdate(true);
                                
                                // Actualización optimista: cambiar el estado inmediatamente en la UI
                                setUsuarios(prevUsuarios => 
                                  prevUsuarios.map(u => 
                                    u.id === usuario.id 
                                      ? { ...u, estado: nuevoEstado as 'activo' | 'inactivo' | 'bloqueado' | 'pendiente' }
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
                                  // Resetear flag después de éxito
                                  setIsOptimisticUpdate(false);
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
                              sx={{
                                color: usuario.estado === 'activo' ? 'success.main' : 'grey.400',
                                backgroundColor: usuario.estado === 'activo' ? 'success.light' : 'grey.100',
                                '&:hover': {
                                  backgroundColor: usuario.estado === 'activo' ? 'success.dark' : 'grey.200',
                                  color: usuario.estado === 'activo' ? 'success.contrastText' : 'grey.600'
                                },
                                transition: 'all 0.2s ease-in-out',
                                borderRadius: '50%',
                                width: { xs: 28, sm: 32 },
                                height: { xs: 28, sm: 32 },
                                minWidth: { xs: 28, sm: 32 },
                                minHeight: { xs: 28, sm: 32 }
                              }}
                            >
                              {usuario.estado === 'activo' ? 
                                <ToggleOnIcon sx={{ fontSize: { xs: 14, sm: 16 } }} /> : 
                                <ToggleOffIcon sx={{ fontSize: { xs: 14, sm: 16 } }} />
                              }
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Eliminar">
                            <IconButton 
                              size="small" 
                              color="error"
                              onClick={() => onDeleteUser(usuario.id)}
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
