'use client';

import React, { useState, useEffect, useCallback, useMemo, memo } from 'react';
import { useAuth } from '@/app/context/AuthContext';
import { useToast } from '@/app/components/common/Toast';
import { useDebounce } from '@/app/lib/hooks/useDebounce';
import { usuariosService, Usuario } from '@/app/services/usuarios.service';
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
} from '@mui/material';
import {
  People as PeopleIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  Block as BlockIcon,
  Search as SearchIcon,
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  ToggleOn as ToggleOnIcon,
  ToggleOff as ToggleOffIcon,
} from '@mui/icons-material';

function UsuariosPage() {
  const { token } = useAuth();
  const { showToast } = useToast();
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [loading, setLoading] = useState(false); // 🚀 OPTIMIZACIÓN: Iniciar en false
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 500); // 🚀 Optimización: Debounce
  const [showForm, setShowForm] = useState(false);
  const [selectedUsuario, setSelectedUsuario] = useState<Usuario | null>(null);
  const [initialLoad, setInitialLoad] = useState(false); // 🚀 OPTIMIZACIÓN: Control de carga inicial
  
  // Form data
  const [formData, setFormData] = useState({
    nombre: '',
    apellido: '',
    email: '',
    username: '',
    password: '',
    confirmPassword: '',
    rol_id: 2,
    perfil_id: 2,
    telefono: '',
    direccion: '',
  });

  // 🚀 OPTIMIZACIÓN: Lazy loading - solo cargar cuando se necesite
  useEffect(() => {
    if (token && !initialLoad) {
      setInitialLoad(true);
      loadUsuarios();
    }
  }, [token, initialLoad]);

  // 🚀 OPTIMIZACIÓN: Cargar solo cuando hay búsqueda
  useEffect(() => {
    if (initialLoad && debouncedSearch !== '') {
      loadUsuarios();
    }
  }, [debouncedSearch]);

  // 🚀 OPTIMIZACIÓN: useCallback para evitar re-creación
  const loadUsuarios = useCallback(async () => {
    if (!token) return;

    try {
      setLoading(true);
      // 🚀 OPTIMIZACIÓN: Cargar solo 10 registros inicialmente
      const response = await usuariosService.getAll(token, 1, 10, debouncedSearch);

      if (response.success && response.data?.data) {
        setUsuarios(response.data.data);
      } else {
        setUsuarios([]); // 🚀 OPTIMIZACIÓN: Asegurar array vacío si no hay datos
      }
    } catch (error) {
      console.error('Error al cargar usuarios:', error);
      showToast('Error al cargar usuarios', 'error');
      setUsuarios([]); // 🚀 OPTIMIZACIÓN: Limpiar datos en caso de error
    } finally {
      setLoading(false);
    }
  }, [token, debouncedSearch, showToast]);

  const handleCreate = () => {
    setSelectedUsuario(null);
    setFormData({
      nombre: '',
      apellido: '',
      email: '',
      username: '',
      password: '',
      confirmPassword: '',
      rol_id: 2,
      perfil_id: 2,
      telefono: '',
      direccion: '',
    });
    setShowForm(true);
  };

  const handleEdit = (usuario: Usuario) => {
    setSelectedUsuario(usuario);
    setFormData({
      nombre: usuario.nombre,
      apellido: usuario.apellido,
      email: usuario.email,
      username: usuario.username,
      password: '',
      confirmPassword: '',
      rol_id: usuario.rol_id,
      perfil_id: usuario.perfil_id,
      telefono: (usuario as any).telefono || '',
      direccion: (usuario as any).direccion || '',
    });
    setShowForm(true);
  };

  const handleSubmit = async () => {
    if (!token) return;

    // Validaciones
    if (!formData.nombre || !formData.apellido || !formData.email || !formData.username) {
      showToast('Por favor completa todos los campos obligatorios', 'error');
      return;
    }

    if (!selectedUsuario && !formData.password) {
      showToast('La contraseña es obligatoria para nuevos usuarios', 'error');
      return;
    }

    if (!selectedUsuario && formData.password !== formData.confirmPassword) {
      showToast('Las contraseñas no coinciden', 'error');
      return;
    }

    try {
      let response;
      if (selectedUsuario?.id) {
        // Actualizar - no enviar password si está vacío
        const dataToSend = formData.password 
          ? formData 
          : { ...formData, password: undefined };
        response = await usuariosService.update(selectedUsuario.id, dataToSend, token);
      } else {
        // Crear
        response = await usuariosService.create(formData as any, token);
      }

      if (response.success) {
        setShowForm(false);
        setSelectedUsuario(null);
        loadUsuarios();
        showToast(selectedUsuario ? 'Usuario actualizado exitosamente' : 'Usuario creado exitosamente', 'success');
      } else {
        showToast('Error: ' + response.error, 'error');
      }
    } catch (error) {
      console.error('Error al guardar usuario:', error);
      showToast('Error al guardar el usuario', 'error');
    }
  };

  const handleDelete = async (id: number) => {
    if (!token) return;

    if (confirm('¿Estás seguro de que deseas eliminar este usuario?')) {
      try {
        const response = await usuariosService.delete(id, token);

        if (response.success) {
          loadUsuarios();
          showToast('Usuario eliminado exitosamente', 'success');
        } else {
          showToast('Error: ' + response.error, 'error');
        }
      } catch (error) {
        console.error('Error al eliminar usuario:', error);
        showToast('Error al eliminar el usuario', 'error');
      }
    }
  };

  const handleChangeStatus = async (id: number, activo: boolean) => {
    if (!token) return;

    try {
      const response = await usuariosService.changeStatus(id, activo, token);

      if (response.success) {
        loadUsuarios();
        showToast(`Usuario ${activo ? 'activado' : 'desactivado'} exitosamente`, 'success');
      } else {
        showToast('Error: ' + response.error, 'error');
      }
    } catch (error) {
      console.error('Error al cambiar estado:', error);
      showToast('Error al cambiar el estado', 'error');
    }
  };

  // 🚀 OPTIMIZACIÓN: Memoizar stats para evitar recálculos
  const stats = useMemo(() => ({
    total: usuarios.length,
    activos: usuarios.filter(u => u.activo).length,
    inactivos: usuarios.filter(u => !u.activo).length,
    bloqueados: 0, // TODO: implementar lógica de bloqueados
  }), [usuarios]);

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
                {stats.inactivos}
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
                {stats.bloqueados}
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
            placeholder="Buscar usuarios..."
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
            NUEVO USUARIO
          </Button>
        </Box>
      </Paper>

      {/* Table */}
      {/* 🚀 OPTIMIZACIÓN: Mostrar botón de carga si no hay datos iniciales */}
      {!initialLoad ? (
        <LoadDataButton
          onLoad={loadUsuarios}
          loading={loading}
          hasData={usuarios.length > 0}
          dataCount={usuarios.length}
          title="Cargar Usuarios"
        />
      ) : loading ? (
        <TableSkeleton rows={8} columns={6} showHeader={true} />
      ) : (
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
              <TableCell>Perfil</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell>Último Acceso</TableCell>
              <TableCell align="center">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
              {usuarios.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 8 }}>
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
                      label={usuario.perfil?.nombre || usuario.rol?.nombre || 'Sin perfil'}
                      size="small"
                      color="primary"
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={usuario.activo ? 'Activo' : 'Inactivo'}
                      size="small"
                      color={usuario.activo ? 'success' : 'default'}
                    />
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption" color="text.secondary">
                      {usuario.updated_at ? new Date(usuario.updated_at).toLocaleDateString() : '-'}
                    </Typography>
                  </TableCell>
                  <TableCell align="center">
                    <Tooltip title="Editar">
                      <IconButton size="small" color="primary" onClick={() => handleEdit(usuario)}>
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title={usuario.activo ? 'Desactivar' : 'Activar'}>
                      <IconButton 
                        size="small" 
                        color={usuario.activo ? 'warning' : 'success'}
                        onClick={() => handleChangeStatus(usuario.id!, !usuario.activo)}
                      >
                        {usuario.activo ? <ToggleOffIcon fontSize="small" /> : <ToggleOnIcon fontSize="small" />}
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Eliminar">
                      <IconButton 
                        size="small" 
                        color="error"
                        onClick={() => handleDelete(usuario.id!)}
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

      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
        <Typography variant="body2" color="text.secondary">
          Filas por página: 5 &nbsp;&nbsp; 1-1 de {stats.total}
        </Typography>
      </Box>

      {/* Form Modal */}
      <Dialog open={showForm} onClose={() => setShowForm(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          {selectedUsuario ? 'Editar Usuario' : 'Nuevo Usuario'}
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
              value={formData.nombre}
              onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
              required
            />
            <TextField
              fullWidth
              label="Email *"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
            />
            <FormControl fullWidth>
              <InputLabel>Rol *</InputLabel>
              <Select
                value={formData.rol_id}
                onChange={(e) => setFormData({ ...formData, rol_id: Number(e.target.value) })}
                label="Rol *"
                required
              >
                <MenuItem value={1}>Super Admin</MenuItem>
                <MenuItem value={2}>Administrador</MenuItem>
                <MenuItem value={3}>Usuario</MenuItem>
                <MenuItem value={4}>Guardia</MenuItem>
              </Select>
            </FormControl>
            <TextField
              fullWidth
              label={selectedUsuario ? 'Nueva Contraseña (opcional)' : 'Contraseña *'}
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required={!selectedUsuario}
              helperText={selectedUsuario ? 'Dejar en blanco para mantener la actual' : ''}
            />
            <TextField
              fullWidth
              label="Teléfono"
              value={formData.telefono}
              onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
            />
            
            {/* Columna derecha */}
            <TextField
              fullWidth
              label="Apellidos *"
              value={formData.apellido}
              onChange={(e) => setFormData({ ...formData, apellido: e.target.value })}
              required
            />
            <TextField
              fullWidth
              label="Nombre de usuario *"
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              required
            />
            <FormControl fullWidth>
              <InputLabel>Perfil *</InputLabel>
              <Select
                value={formData.perfil_id}
                onChange={(e) => setFormData({ ...formData, perfil_id: Number(e.target.value) })}
                label="Perfil *"
                required
              >
                <MenuItem value={1}>Root</MenuItem>
                <MenuItem value={2}>Admin</MenuItem>
                <MenuItem value={3}>Usuario Estándar</MenuItem>
                <MenuItem value={4}>Guardia</MenuItem>
              </Select>
            </FormControl>
            {!selectedUsuario && (
              <TextField
                fullWidth
                label="Confirmar contraseña *"
                type="password"
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                required
              />
            )}
            <TextField
              fullWidth
              label="Dirección"
              value={formData.direccion}
              onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowForm(false)}>CANCELAR</Button>
          <Button onClick={handleSubmit} variant="contained">
            {selectedUsuario ? 'ACTUALIZAR' : 'CREAR'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

// 🚀 OPTIMIZACIÓN: Memoizar componente para evitar re-renders innecesarios
export default memo(UsuariosPage);
