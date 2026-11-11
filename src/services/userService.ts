import apiClient from '../api/client';
import { ENDPOINTS } from '../api/endpoints';
import { User } from '../types';

export const userService = {
  /**
   * Obtiene los datos del usuario por ID.
   * GET /api/usuarios/:id
   */
  async getUser(id: number | string): Promise<User> {
    const response = await apiClient.get<User>(ENDPOINTS.USUARIOS.BY_ID(id));
    return response.data;
  },

  /**
   * Actualiza el perfil del usuario.
   * PUT /api/usuarios/:id
   */
  async updateProfile(
    id: number | string,
    data: { nombre_completo?: string; avatar_url?: string; zona_horaria?: string }
  ): Promise<User> {
    const response = await apiClient.put<User>(ENDPOINTS.USUARIOS.BY_ID(id), data);
    const updated = response.data;
    try {
      const current = localStorage.getItem('taskflow_user');
      if (current) {
        const parsed = JSON.parse(current);
        if (parsed.usuario_id === id || String(parsed.usuario_id) === String(id)) {
          localStorage.setItem('taskflow_user', JSON.stringify({ ...parsed, ...updated }));
        }
      }
    } catch {
      // fallback
    }
    return updated;
  },

  /**
   * Cambia la contraseña del usuario.
   * PATCH /api/usuarios/:id/password
   */
  async changePassword(
    id: number | string,
    passwords: { password_actual: string; password_nueva: string }
  ): Promise<{ mensaje: string }> {
    const response = await apiClient.patch<{ mensaje: string }>(
      ENDPOINTS.USUARIOS.PASSWORD(id),
      passwords
    );
    return response.data;
  },
};

