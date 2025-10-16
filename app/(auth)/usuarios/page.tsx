'use client';

import React, { useState, useCallback, memo } from 'react';
import { Box, Alert } from '@mui/material';
import { useAuth } from '@/app/context/AuthContext';
import { useToast } from '@/app/components/common/Toast';
import { supabaseUsersService, SupabaseUser } from '@/app/services/supabase-users.service';
import UsuariosTable from '@/app/components/usuarios/UsuariosTable';
import UsuarioForm from '@/app/components/usuarios/UsuarioForm';

function UsuariosPage() {
  const { token, user } = useAuth();
  const { showToast } = useToast();
  
  // Estados del formulario
  const [showForm, setShowForm] = useState(false);
  const [selectedUser, setSelectedUser] = useState<SupabaseUser | null>(null);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  // // const [refreshTrigger, setRefreshTrigger] = useState(0); // Comentado: variable no utilizada // Comentado: variable no utilizada

  // Handlers para la tabla
  const handleCreateUser = useCallback(() => {
    setSelectedUser(null);
    setFormMode('create');
    setShowForm(true);
  }, []);

  const handleEditUser = useCallback((user: SupabaseUser) => {
    setSelectedUser(user);
    setFormMode('edit');
    setShowForm(true);
  }, []);

  const handleDeleteUser = useCallback(async (id: number) => {
    if (!token) {
      showToast('No hay sesión activa', 'error');
      return;
    }

    if (confirm('¿Estás seguro de que deseas eliminar este usuario?')) {
      try {
        const response = await supabaseUsersService.deleteUser(id, user?.id);
        
        if (response.success) {
          showToast('Usuario eliminado exitosamente', 'success');
          // setRefreshTrigger(prev => prev + 1); // Trigger refresh - comentado
        } else {
          showToast(response.error || 'Error al eliminar usuario', 'error');
        }
      } catch (error) {
        console.error('Error eliminando usuario:', error);
        showToast('Error al eliminar usuario', 'error');
      }
    }
  }, [token, user?.id, showToast]);

  const handleStatusChange = useCallback(async (id: number, status: string) => {
    if (!token) {
      showToast('No hay sesión activa', 'error');
      return;
    }

    try {
      const response = await supabaseUsersService.changeUserStatus(
        id, 
        status as 'activo' | 'inactivo' | 'bloqueado' | 'pendiente',
        user?.id
      );
      
      if (response.success) {
        showToast(`Usuario ${status} exitosamente`, 'success');
        // setRefreshTrigger(prev => prev + 1); // Trigger refresh - comentado
      } else {
        showToast(response.error || 'Error al cambiar estado', 'error');
      }
    } catch (error) {
      console.error('Error cambiando estado:', error);
      showToast('Error al cambiar estado del usuario', 'error');
    }
  }, [token, user?.id, showToast]);

  const handleFormSave = useCallback(() => {
    setShowForm(false);
    setSelectedUser(null);
    // setRefreshTrigger(prev => prev + 1); // Trigger refresh - comentado
  }, []);

  const handleFormClose = useCallback(() => {
    setShowForm(false);
    setSelectedUser(null);
  }, []);

  if (!token) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">
          No tienes permisos para acceder a esta página. Por favor inicia sesión.
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ px: { xs: 0, sm: 1 }, py: { xs: 0.5, sm: 1 } }}>
      <UsuariosTable
        onEditUser={handleEditUser}
        onCreateUser={handleCreateUser}
        onDeleteUser={handleDeleteUser}
        onStatusChange={handleStatusChange}
      />

      <UsuarioForm
        open={showForm}
        onClose={handleFormClose}
        onSave={handleFormSave}
        user={selectedUser}
        mode={formMode}
      />
    </Box>
  );
}

export default memo(UsuariosPage);