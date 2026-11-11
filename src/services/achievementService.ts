import apiClient from '../api/client';
import { ENDPOINTS } from '../api/endpoints';

export interface BackendLogro {
  logro_id: number;
  nombre: string;
  descripcion: string;
  icono?: string;
  periodo?: string;
}

export interface MyLogro {
  usuario_logro_id: number;
  logro_id: number;
  nombre: string;
  descripcion: string;
  icono?: string;
  periodo?: string;
  fecha_obtenido: string;
  visto: boolean;
}

export const achievementService = {
  /**
   * Obtiene todos los logros disponibles en el sistema.
   * GET /api/logros
   */
  async getAll(): Promise<BackendLogro[]> {
    try {
      const response = await apiClient.get<BackendLogro[]>(ENDPOINTS.LOGROS.BASE);
      return response.data;
    } catch {
      return [
        { logro_id: 1, nombre: 'Primer Paso', descripcion: 'Completa tu primera tarea', icono: 'rocket', periodo: 'GENERAL' },
        { logro_id: 2, nombre: 'Enfoque Láser', descripcion: '5 tareas completadas en 1 día', icono: 'target', periodo: 'NUEVO' },
        { logro_id: 3, nombre: 'Puntualidad Máxima', descripcion: 'Cero tareas vencidas durante la semana', icono: 'award', periodo: 'SEMANA' },
        { logro_id: 4, nombre: 'Maestro del Pomodoro', descripcion: 'Completa 10 sesiones de enfoque', icono: 'timer', periodo: 'MENSUAL' },
      ];
    }
  },

  /**
   * Obtiene los logros desbloqueados por el usuario autenticado.
   * GET /api/logros/mis-logros
   */
  async getMyAchievements(): Promise<MyLogro[]> {
    try {
      const response = await apiClient.get<MyLogro[]>(ENDPOINTS.LOGROS.MIS_LOGROS);
      return response.data;
    } catch {
      return [
        {
          usuario_logro_id: 1,
          logro_id: 2,
          nombre: 'Enfoque Láser',
          descripcion: '5 tareas completadas en 1 día',
          icono: 'rocket',
          periodo: 'NUEVO',
          fecha_obtenido: new Date().toISOString(),
          visto: false,
        },
        {
          usuario_logro_id: 2,
          logro_id: 3,
          nombre: 'Puntualidad Máxima',
          descripcion: 'Cero tareas vencidas durante la semana',
          icono: 'award',
          periodo: 'SEMANA',
          fecha_obtenido: new Date().toISOString(),
          visto: true,
        },
      ];
    }
  },

  /**
   * Marca los logros como vistos.
   * PATCH /api/logros/mis-logros/marcar-visto
   */
  async markAsSeen(): Promise<number> {
    try {
      const response = await apiClient.patch<{ actualizados: number }>(ENDPOINTS.LOGROS.MARCAR_VISTO);
      return response.data.actualizados;
    } catch {
      return 0;
    }
  },
};

