import apiClient from '../api/client';
import { ENDPOINTS } from '../api/endpoints';

export interface FocusSession {
  sesion_id: number;
  usuario_id: number;
  tarea_id?: number;
  duracion_minutos: number;
  completada: boolean;
  inicio: string;
  tarea_titulo?: string;
}

export interface FocusSummary {
  horas: number;
  pomodoros: number;
}

export const focusService = {
  /**
   * Obtiene la lista de sesiones de enfoque del usuario.
   * GET /api/sesiones
   */
  async getSessions(params?: { desde?: string; hasta?: string; tarea_id?: number }): Promise<FocusSession[]> {
    try {
      const response = await apiClient.get<FocusSession[]>(ENDPOINTS.SESIONES.BASE, { params });
      return response.data;
    } catch {
      return [];
    }
  },

  /**
   * Obtiene el resumen de horas y pomodoros en un rango de fechas.
   * GET /api/sesiones/resumen
   */
  async getSummary(desde: string, hasta: string): Promise<FocusSummary> {
    try {
      const response = await apiClient.get<FocusSummary>(ENDPOINTS.SESIONES.RESUMEN, {
        params: { desde, hasta },
      });
      return {
        horas: Number(response.data.horas || 0),
        pomodoros: Number(response.data.pomodoros || 0),
      };
    } catch {
      return { horas: 0, pomodoros: 0 };
    }
  },

  /**
   * Registra una sesión de enfoque completada en el backend.
   * POST /api/sesiones
   */
  async createSession(data: {
    tarea_id?: number;
    duracion_minutos: number;
    completada?: boolean;
    inicio?: string;
  }): Promise<FocusSession> {
    const payload = {
      ...data,
      completada: data.completada ?? true,
      inicio: data.inicio || new Date().toISOString(),
    };
    const response = await apiClient.post<FocusSession>(ENDPOINTS.SESIONES.BASE, payload);
    return response.data;
  },

  /**
   * Elimina una sesión por ID.
   * DELETE /api/sesiones/:id
   */
  async deleteSession(id: number): Promise<void> {
    await apiClient.delete(ENDPOINTS.SESIONES.BY_ID(id));
  },
};

