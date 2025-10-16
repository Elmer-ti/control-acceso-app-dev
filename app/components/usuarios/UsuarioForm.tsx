'use client';
;
import { Box, Typography, Button, Alert, CircularProgress, Dialog, DialogTitle, DialogContent, DialogActions, Grid, TextField, Select, MenuItem, FormControl, InputLabel, Chip } from '@mui/material';
import { useState, useEffect, useCallback, memo } from 'react';

// import { useAuth } from '@/app/context/AuthContext'; // Comentado: imports no utilizados
// import { useToast } from '@/app/components/common/Toast'; // Comentado: imports no utilizados
// import { supabaseUsersService, SupabaseUser, CreateUserData, UpdateUserData } from '@/app/services/supabase-users.service'; // Comentado: imports no utilizados
;
import {
  Save as SaveIcon,
  Cancel as CancelIcon,
  Person as PersonIcon
} from '@mui/icons-material';

interface UsuarioFormProps {
  open: boolean;
  onClose: () => void;
  onSave: () => void;
  user?: SupabaseUser | null;
  mode: 'create' | 'edit';
}

interface FormData {
  nombre: string;
  apellido: string;
  email: string;
  username: string;
  password: string;
  confirmPassword: string;
  rol_id: number;
  perfil_id: number;
  telefono: string;
  direccion: string;
  estado: 'activo' | 'inactivo' | 'bloqueado' | 'pendiente';
}

interface ValidationErrors {
  nombre?: string;
  apellido?: string;
  email?: string;
  username?: string;
  password?: string;
  confirmPassword?: string;
  rol_id?: string;
  perfil_id?: string;
  general?: string;
}

function UsuarioForm({ open, onClose, onSave, user, mode }: UsuarioFormProps) {
  const { token, user: currentUser } = useAuth();
  const { showToast } = useToast();
  
  // Estados del formulario
  const [formData, setFormData] = useState<FormData>({
    nombre: '',
    apellido: '',
    email: '',
    username: '',
    password: '',
    confirmPassword: '',
    rol_id: 2, // Default: Administrador
    perfil_id: 2, // Default: Admin
    telefono: '',
    direccion: '',
    estado: 'activo'
  });
  
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [roles, setRoles] = useState<any[]>([]);
  const [perfiles, setPerfiles] = useState<any[]>([]);
  
  // Cargar datos cuando se abre el modal
  useEffect(() => {
    if (open) {
      loadAuxiliaryData();
      if (mode === 'edit' && user) {
        populateForm(user);
      } else {
        resetForm();
      }
    }
  }, [open, mode, user]);
  
  const loadAuxiliaryData = async () => {
    try {
      const [rolesResponse, perfilesResponse] = await Promise.all([
        supabaseUsersService.getRoles(),
        supabaseUsersService.getPerfiles()
      ]);
      
      if (rolesResponse.success) {
        setRoles(rolesResponse.data || []);
      }
      
      if (perfilesResponse.success) {
        setPerfiles(perfilesResponse.data || []);
      }
    } catch (error) {
      console.error('Error cargando datos auxiliares:', error);
      showToast('Error al cargar roles y perfiles', 'error');
    }
  };
  
  const populateForm = (userData: SupabaseUser) => {
    setFormData({
      nombre: userData.nombre,
      apellido: userData.apellido,
      email: userData.email,
      username: userData.username,
      password: '',
      confirmPassword: '',
      rol_id: userData.rol_id,
      perfil_id: userData.perfil_id,
      telefono: userData.telefono || '',
      direccion: userData.direccion || '',
      estado: userData.estado
    });
  };
  
  const resetForm = () => {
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
      estado: 'activo'
    });
    setErrors({});
  };
  
  const validateForm = (): boolean => {
    const newErrors: ValidationErrors = {};
    
    // Validaciones básicas
    if (!formData.nombre.trim()) {
      newErrors.nombre = 'El nombre es obligatorio';
    }
    
    if (!formData.apellido.trim()) {
      newErrors.apellido = 'El apellido es obligatorio';
    }
    
    if (!formData.email.trim()) {
      newErrors.email = 'El email es obligatorio';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'El email no tiene un formato válido';
    }
    
    if (!formData.username.trim()) {
      newErrors.username = 'El nombre de usuario es obligatorio';
    } else if (formData.username.length < 3) {
      newErrors.username = 'El nombre de usuario debe tener al menos 3 caracteres';
    }
    
    // Validaciones de contraseña
    if (mode === 'create' && !formData.password) {
      newErrors.password = 'La contraseña es obligatoria';
    } else if (formData.password && formData.password.length < 6) {
      newErrors.password = 'La contraseña debe tener al menos 6 caracteres';
    }
    
    if (mode === 'create' && formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Las contraseñas no coinciden';
    }
    
    if (formData.password && formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Las contraseñas no coinciden';
    }
    
    // Validaciones de selección
    if (!formData.rol_id) {
      newErrors.rol_id = 'Debe seleccionar un rol';
    }
    
    if (!formData.perfil_id) {
      newErrors.perfil_id = 'Debe seleccionar un perfil';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  
  const handleInputChange = (field: keyof FormData, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    
    // Limpiar error del campo cuando el usuario empiece a escribir
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: undefined
      }));
    }
  };
  
  const handleSubmit = async () => {
    if (!token) {
      showToast('No hay sesión activa', 'error');
      return;
    }
    
    if (!validateForm()) {
      showToast('Por favor corrige los errores en el formulario', 'error');
      return;
    }
    
    try {
      setLoading(true);
      setErrors({});
      
      let response;
      
      if (mode === 'create') {
        const createData: CreateUserData = {
          nombre: formData.nombre.trim(),
          apellido: formData.apellido.trim(),
          email: formData.email.trim().toLowerCase(),
          username: formData.username.trim().toLowerCase(),
          password: formData.password,
          rol_id: formData.rol_id,
          perfil_id: formData.perfil_id,
          telefono: formData.telefono.trim() || undefined,
          direccion: formData.direccion.trim() || undefined
        };
        
        response = await supabaseUsersService.createUser(createData, currentUser?.id);
      } else {
        const updateData: UpdateUserData = {
          nombre: formData.nombre.trim(),
          apellido: formData.apellido.trim(),
          email: formData.email.trim().toLowerCase(),
          username: formData.username.trim().toLowerCase(),
          rol_id: formData.rol_id,
          perfil_id: formData.perfil_id,
          telefono: formData.telefono.trim() || undefined,
          direccion: formData.direccion.trim() || undefined,
          estado: formData.estado
        };
        
        // Solo incluir password si se proporciona
        if (formData.password) {
          updateData.password = formData.password;
        }
        
        response = await supabaseUsersService.updateUser(user!.id, updateData, currentUser?.id);
      }
      
      if (response.success) {
        showToast(response.message || 'Usuario guardado exitosamente', 'success');
        onSave();
        onClose();
      } else {
        setErrors({ general: response.error });
        showToast(response.error || 'Error al guardar usuario', 'error');
      }
    } catch (error) {
      console.error('Error guardando usuario:', error);
      setErrors({ general: 'Error interno del servidor' });
      showToast('Error al guardar usuario', 'error');
    } finally {
      setLoading(false);
    }
  };
  
  const handleClose = () => {
    if (!loading) {
      resetForm();
      onClose();
    }
  };
  
  return (
    <Dialog 
      open={open} 
      onClose={handleClose} 
      maxWidth="md" 
      fullWidth
      disableEscapeKeyDown={loading}
    >
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <PersonIcon />
        {mode === 'create' ? 'Nuevo Usuario' : 'Editar Usuario'}
      </DialogTitle>
      
      <DialogContent dividers>
        {errors.general && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {errors.general}
          </Alert>
        )}
        
        <Grid container spacing={2} sx={{ pt: 1 }}>
          {/* Columna izquierda */}
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Nombre *"
              value={formData.nombre}
              onChange={(e) => handleInputChange('nombre', e.target.value)}
              error={!!errors.nombre}
              helperText={errors.nombre}
              disabled={loading}
            />
          </Grid>
          
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Apellido *"
              value={formData.apellido}
              onChange={(e) => handleInputChange('apellido', e.target.value)}
              error={!!errors.apellido}
              helperText={errors.apellido}
              disabled={loading}
            />
          </Grid>
          
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Email *"
              type="email"
              value={formData.email}
              onChange={(e) => handleInputChange('email', e.target.value)}
              error={!!errors.email}
              helperText={errors.email}
              disabled={loading}
            />
          </Grid>
          
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Nombre de usuario *"
              value={formData.username}
              onChange={(e) => handleInputChange('username', e.target.value)}
              error={!!errors.username}
              helperText={errors.username}
              disabled={loading}
            />
          </Grid>
          
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth error={!!errors.rol_id}>
              <InputLabel>Rol *</InputLabel>
              <Select
                value={formData.rol_id}
                onChange={(e) => handleInputChange('rol_id', Number(e.target.value))}
                label="Rol *"
                disabled={loading}
              >
                {roles.map((rol) => (
                  <MenuItem key={rol.id} value={rol.id}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Chip 
                        label={rol.nombre} 
                        size="small" 
                        color="primary" 
                        variant="outlined"
                      />
                      <Typography variant="body2" color="text.secondary">
                        Nivel {rol.nivel_acceso}
                      </Typography>
                    </Box>
                  </MenuItem>
                ))}
              </Select>
              {errors.rol_id && (
                <Typography variant="caption" color="error" sx={{ mt: 0.5, ml: 1.75 }}>
                  {errors.rol_id}
                </Typography>
              )}
            </FormControl>
          </Grid>
          
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth error={!!errors.perfil_id}>
              <InputLabel>Perfil *</InputLabel>
              <Select
                value={formData.perfil_id}
                onChange={(e) => handleInputChange('perfil_id', Number(e.target.value))}
                label="Perfil *"
                disabled={loading}
              >
                {perfiles.map((perfil) => (
                  <MenuItem key={perfil.id} value={perfil.id}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Chip 
                        label={perfil.nombre} 
                        size="small" 
                        color="secondary" 
                        variant="outlined"
                      />
                      <Typography variant="body2" color="text.secondary">
                        Nivel {perfil.nivel_seguridad}
                      </Typography>
                    </Box>
                  </MenuItem>
                ))}
              </Select>
              {errors.perfil_id && (
                <Typography variant="caption" color="error" sx={{ mt: 0.5, ml: 1.75 }}>
                  {errors.perfil_id}
                </Typography>
              )}
            </FormControl>
          </Grid>
          
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label={mode === 'create' ? 'Contraseña *' : 'Nueva contraseña (opcional)'}
              type="password"
              value={formData.password}
              onChange={(e) => handleInputChange('password', e.target.value)}
              error={!!errors.password}
              helperText={errors.password || (mode === 'edit' ? 'Dejar en blanco para mantener la actual' : '')}
              disabled={loading}
            />
          </Grid>
          
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label={mode === 'create' ? 'Confirmar contraseña *' : 'Confirmar nueva contraseña'}
              type="password"
              value={formData.confirmPassword}
              onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
              error={!!errors.confirmPassword}
              helperText={errors.confirmPassword}
              disabled={loading}
              required={mode === 'create'}
            />
          </Grid>
          
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Teléfono"
              value={formData.telefono}
              onChange={(e) => handleInputChange('telefono', e.target.value)}
              disabled={loading}
            />
          </Grid>
          
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth>
              <InputLabel>Estado</InputLabel>
              <Select
                value={formData.estado}
                onChange={(e) => handleInputChange('estado', e.target.value as any)}
                label="Estado"
                disabled={loading}
              >
                <MenuItem value="activo">
                  <Chip label="Activo" color="success" size="small" />
                </MenuItem>
                <MenuItem value="inactivo">
                  <Chip label="Inactivo" color="default" size="small" />
                </MenuItem>
                <MenuItem value="bloqueado">
                  <Chip label="Bloqueado" color="error" size="small" />
                </MenuItem>
                <MenuItem value="pendiente">
                  <Chip label="Pendiente" color="warning" size="small" />
                </MenuItem>
              </Select>
            </FormControl>
          </Grid>
          
          <Grid item xs={12}>
            <TextField
              fullWidth
              label="Dirección"
              multiline
              rows={2}
              value={formData.direccion}
              onChange={(e) => handleInputChange('direccion', e.target.value)}
              disabled={loading}
            />
          </Grid>
        </Grid>
      </DialogContent>
      
      <DialogActions sx={{ p: 2 }}>
        <Button 
          onClick={handleClose} 
          disabled={loading}
          startIcon={<CancelIcon />}
        >
          Cancelar
        </Button>
        <Button 
          onClick={handleSubmit} 
          variant="contained" 
          disabled={loading}
          startIcon={loading ? <CircularProgress size={16} /> : <SaveIcon />}
        >
          {loading ? 'Guardando...' : (mode === 'create' ? 'Crear Usuario' : 'Actualizar Usuario')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default memo(UsuarioForm);

