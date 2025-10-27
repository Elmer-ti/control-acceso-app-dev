'use client';

import React, { useState, useCallback, memo } from 'react';
import { Box, Alert } from '@mui/material';
import { useAuth } from '@/app/context/AuthContext';
import { useToast } from '@/app/components/common/Toast';
import { supabaseUsersService, SupabaseUser } from '@/app/services/supabase-users.service';
import UsuariosTable from '@/app/components/usuarios/UsuariosTable';
import UsuarioForm from '@/app/components/usuarios/UsuarioForm';
import ConfirmationModal from '@/app/components/common/ConfirmationModal';

function UsuariosPage() {
  const { token, user } = useAuth();
  const { showToast } = useToast();
  
  // Estados del formulario
  const [showForm, setShowForm] = useState(false);
  const [selectedUser, setSelectedUser] = useState<SupabaseUser | null>(null);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  
  // Estados del modal de confirmación
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [userToDelete, setUserToDelete] = useState<SupabaseUser | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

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

  const handleDeleteUser = useCallback((user: SupabaseUser) => {
    if (!token) {
      showToast('No hay sesión activa', 'error');
      return;
    }

    setUserToDelete(user);
    setShowDeleteModal(true);
  }, [token, showToast]);

  const confirmDeleteUser = useCallback(async () => {
    if (!token || !userToDelete) {
      return;
    }

    setIsDeleting(true);
    
    try {
      const response = await supabaseUsersService.deleteUser(userToDelete.id, user?.id);
      
      if (response.success) {
        showToast('Usuario eliminado exitosamente', 'success');
        setRefreshTrigger(prev => prev + 1);
        setShowDeleteModal(false);
        setUserToDelete(null);
      } else {
        showToast(response.error || 'Error al eliminar usuario', 'error');
      }
    } catch (error) {
      console.error('Error eliminando usuario:', error);
      showToast('Error al eliminar usuario', 'error');
    } finally {
      setIsDeleting(false);
    }
  }, [token, userToDelete, user?.id, showToast]);

  const cancelDeleteUser = useCallback(() => {
    setShowDeleteModal(false);
    setUserToDelete(null);
    setIsDeleting(false);
  }, []);

  const handleStatusChange = useCallback(async (id: number, status: string) => {
    console.log('handleStatusChange llamado:', { id, status, token: !!token, userId: user?.id });
    
    if (!token) {
      showToast('No hay sesión activa', 'error');
      return;
    }

    try {
      console.log('Llamando a changeUserStatus...');
      const response = await supabaseUsersService.changeUserStatus(
        id, 
        status as 'activo' | 'inactivo',
        user?.id
      );
      
      console.log('Respuesta de changeUserStatus:', response);
      
      if (response.success) {
        showToast(`Usuario ${status} exitosamente`, 'success');
        // No necesitamos refreshTrigger porque ya se actualizó optimistamente
        // setRefreshTrigger(prev => prev + 1);
      } else {
        console.error('Error en changeUserStatus:', response.error);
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
    setRefreshTrigger(prev => prev + 1);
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
        refreshTrigger={refreshTrigger}
      />

      <UsuarioForm
        open={showForm}
        onClose={handleFormClose}
        onSave={handleFormSave}
        user={selectedUser}
        mode={formMode}
      />

      <ConfirmationModal
        open={showDeleteModal}
        onClose={cancelDeleteUser}
        onConfirm={confirmDeleteUser}
        title="Eliminar Usuario"
        message="¿Estás seguro de que deseas eliminar este usuario?"
        confirmText="Eliminar"
        cancelText="Cancelar"
        type="error"
        loading={isDeleting}
        userInfo={userToDelete ? {
          nombre: userToDelete.nombre,
          apellido: userToDelete.apellido,
          email: userToDelete.email,
          username: userToDelete.username
        } : undefined}
      />
    </Box>
  );
}

export default memo(UsuariosPage);