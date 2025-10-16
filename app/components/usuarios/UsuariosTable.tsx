'use client';

import React, { useState, useEffect, useCallback, useMemo, memo } from 'react';
import { useAuth } from '@/app/context/AuthContext';
import { useToast } from '@/app/components/common/Toast';
import { useDebounce } from '@/app/lib/hooks/useDebounce';
import { useRealtimeSync } from '@/app/lib/hooks/useRealtimeSync';
import { useErrorHandler } from '@/app/lib/hooks/useErrorHandler';
import { supabaseUsersService, SupabaseUser, UserFilters } from '@/app/services/supabase-users.service';
import SyncStatus from '@/app/components/common/SyncStatus';
import TableSkeleton from '@/app/components/common/TableSkeleton';
import LoadDataButton from '@/app/components/common/LoadDataButton';
import { 
  Box, 
  Button, 
  Card, 
  Chip, 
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
  Dialog, 
  DialogTitle, 
  DialogContent, 
  DialogActions, 
  FormControl, 
  InputLabel, 
  Select, 
  MenuItem,
  Pagination,
  Alert,
  Snackbar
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
  Refresh as RefreshIcon,
  Sync as SyncIcon
} from '@mui/icons-material';

interface UsuariosTableProps {
  onEditUser: (user: SupabaseUser) => void;
  onCreateUser: () => void;
  onDeleteUser: (id: number) => void;
  onStatusChange: (id: number, status: string) => void;
}

function UsuariosTable({ onEditUser, onCreateUser, onDeleteUser, onStatusChange }: UsuariosTableProps) {
  const { token, user } = useAuth();
  const { showToast } = useToast();
  const { handleApiError, handleNetworkError } = useErrorHandler();
  
  // Estados principales
  const [usuarios, setUsuarios] = useState<SupabaseUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [initialLoad, setInitialLoad] = useState(false);
  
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
  const [perfiles, setPerfiles] = useState<any[]>([]);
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
  
  // Cargar datos iniciales
  useEffect(() => {
    if (token && !initialLoad) {
      setInitialLoad(true);
      loadInitialData();
    }
  }, [token, initialLoad]);
  
  // Recargar cuando cambien los filtros
  useEffect(() => {
    if (initialLoad) {
      loadUsers();
    }
  }, [debouncedSearch, rolFilter, estadoFilter, page]);
  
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
        setPerfiles(perfilesResponse.data || []);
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
  
  const loadUsers = useCallback(async () => {
    if (!token) return;
    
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
  
  const handleRefresh = () => {
    loadUsers();
    showToast('Datos actualizados', 'info');
  };
  
  const handlePageChange = (event: React.ChangeEvent<unknown>, value: number) => {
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
                Total de Usuarios
              </Typography>
              <Typography 
                variant="h4" 
                sx={{ 
                  fontWeight: 'bold', 
                  mb: 0.5,
                  fontSize: { xs: '1.5rem', sm: '2rem', lg: '2.125rem' }
                }}
              >
                {memoizedStats.total}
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
              <PeopleIcon sx={{ fontSize: { xs: 24, sm: 32 }, color: 'primary.main' }} />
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
                Usuarios Activos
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
                {memoizedStats.activos}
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
                Usuarios Inactivos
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
                {memoizedStats.inactivos}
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
              <CancelIcon sx={{ fontSize: { xs: 24, sm: 32 }, color: 'warning.main' }} />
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
                Usuarios Bloqueados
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
                {memoizedStats.bloqueados}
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
              <BlockIcon sx={{ fontSize: { xs: 24, sm: 32 }, color: 'error.main' }} />
            </Box>
          </Box>
        </Card>
      </Box>

      {/* Filtros y Acciones */}
      <Paper sx={{ p: { xs: 1.5, sm: 2 }, mb: { xs: 1.5, sm: 2 } }}>
        <Box sx={{ 
          display: 'flex', 
          gap: { xs: 1, sm: 2 }, 
          flexWrap: 'wrap', 
          alignItems: 'center',
          flexDirection: { xs: 'column', sm: 'row' },
          mb: 2
        }}>
          <TextField
            placeholder="Buscar usuarios..."
            variant="outlined"
            size="small"
            value={search}
            onChange={handleSearchChange}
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
          
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel>Rol</InputLabel>
            <Select
              value={rolFilter}
              onChange={handleRolFilterChange}
              label="Rol"
            >
              <MenuItem value="">Todos</MenuItem>
              {roles.map((rol) => (
                <MenuItem key={rol.id} value={rol.id}>
                  {rol.nombre}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          
          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel>Estado</InputLabel>
            <Select
              value={estadoFilter}
              onChange={handleEstadoFilterChange}
              label="Estado"
            >
              <MenuItem value="">Todos</MenuItem>
              <MenuItem value="activo">Activo</MenuItem>
              <MenuItem value="inactivo">Inactivo</MenuItem>
              <MenuItem value="bloqueado">Bloqueado</MenuItem>
              <MenuItem value="pendiente">Pendiente</MenuItem>
            </Select>
          </FormControl>
          
          <Button
            variant="outlined"
            onClick={clearFilters}
            size="small"
          >
            Limpiar
          </Button>
        </Box>
        
        <Box sx={{ 
          display: 'flex', 
          gap: 1, 
          alignItems: 'center',
          flexWrap: 'wrap'
        }}>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={onCreateUser}
            sx={{ whiteSpace: 'nowrap' }}
          >
            NUEVO USUARIO
          </Button>
          
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={handleRefresh}
            disabled={loading}
            size="small"
          >
            Actualizar
          </Button>
          
          <SyncStatus
            connected={realtimeSync.connected}
            error={realtimeSync.error}
            lastSync={realtimeSync.lastSync}
            onReconnect={realtimeSync.reconnect}
            showDetails={false}
          />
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
            sx={{ 
              overflowX: 'auto',
              '& .MuiTable-root': {
                minWidth: { xs: 600, sm: 'auto' }
              }
            }}
          >
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Usuario</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Rol</TableCell>
                  <TableCell>Perfil</TableCell>
                  <TableCell>Estado</TableCell>
                  <TableCell>Último Acceso</TableCell>
                  <TableCell align="center">Acciones</TableCell>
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
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <Avatar sx={{ bgcolor: 'primary.main' }}>
                            {usuario.nombre.charAt(0)}{usuario.apellido.charAt(0)}
                          </Avatar>
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                              {usuario.nombre} {usuario.apellido}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              @{usuario.username}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">{usuario.email}</Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={usuario.roles?.nombre || 'Sin rol'}
                          size="small"
                          color="primary"
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={usuario.perfiles?.nombre || 'Sin perfil'}
                          size="small"
                          color="secondary"
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={usuario.estado}
                          size="small"
                          color={
                            usuario.estado === 'activo' ? 'success' :
                            usuario.estado === 'inactivo' ? 'default' :
                            usuario.estado === 'bloqueado' ? 'error' : 'warning'
                          }
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="caption" color="text.secondary">
                          {usuario.ultimo_acceso ? 
                            new Date(usuario.ultimo_acceso).toLocaleDateString() : 
                            '-'
                          }
                        </Typography>
                      </TableCell>
                      <TableCell align="center">
                        <Tooltip title="Editar">
                          <IconButton 
                            size="small" 
                            color="primary" 
                            onClick={() => onEditUser(usuario)}
                          >
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title={usuario.estado === 'activo' ? 'Desactivar' : 'Activar'}>
                          <IconButton 
                            size="small" 
                            color={usuario.estado === 'activo' ? 'warning' : 'success'}
                            onClick={() => onStatusChange(usuario.id, 
                              usuario.estado === 'activo' ? 'inactivo' : 'activo'
                            )}
                          >
                            {usuario.estado === 'activo' ? 
                              <ToggleOffIcon fontSize="small" /> : 
                              <ToggleOnIcon fontSize="small" />
                            }
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Eliminar">
                          <IconButton 
                            size="small" 
                            color="error"
                            onClick={() => onDeleteUser(usuario.id)}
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
