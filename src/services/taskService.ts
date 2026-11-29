import apiClient from '../api/client';
import { ENDPOINTS } from '../api/endpoints';
import { Task, Subtask } from '../types';
import { initialTasks } from '../data/mockData';

const LOCAL_STORAGE_KEY = 'taskflow_tasks_data';

/** Normaliza fecha a YYYY-MM-DD para PostgreSQL DATE */
const normalizeDateForBackend = (dueDate?: string): string | null => {
  if (!dueDate) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) return dueDate;
  if (dueDate.toLowerCase().includes('hoy') || dueDate.includes('Oct')) {
    return new Date().toLocaleDateString('en-CA');
  }
  const parsed = new Date(dueDate);
  return !isNaN(parsed.getTime()) ? parsed.toLocaleDateString('en-CA') : new Date().toLocaleDateString('en-CA');
};

/** Normaliza hora a HH:MM (24h) para PostgreSQL TIME */
const normalizeTimeForBackend = (dueTime?: string): string | null => {
  if (!dueTime) return null;
  const match24 = dueTime.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) return `${match24[1].padStart(2, '0')}:${match24[2]}`;
  const match12 = dueTime.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (match12) {
    let hour = parseInt(match12[1], 10);
    const min = match12[2];
    const period = match12[3].toUpperCase();
    if (period === 'PM' && hour < 12) hour += 12;
    if (period === 'AM' && hour === 12) hour = 0;
    return `${String(hour).padStart(2, '0')}:${min}`;
  }
  return dueTime.slice(0, 5);
};

// Helper de mapeo de DTO del backend en Express a modelo Task de React
export const mapBackendTareaToTask = (raw: any): Task => {
  const isCompleted = raw.estado === 'Completada';
  const timeFormatted = raw.hora_vencimiento ? raw.hora_vencimiento.slice(0, 5) : '12:00';
  const dateFormatted = raw.fecha_vencimiento ? String(raw.fecha_vencimiento).slice(0, 10) : 'Hoy, 24 Oct';

  return {
    id: String(raw.tarea_id || raw.id),
    tarea_id: raw.tarea_id,
    title: raw.titulo || raw.title || 'Sin título',
    description: raw.descripcion || raw.description || '',
    category: raw.categoria_nombre || raw.categoria || raw.category || 'Trabajo',
    categoria_id: raw.categoria_id,
    priority: (raw.prioridad || raw.priority || 'Media') as Task['priority'],
    dueDate: dateFormatted,
    dueTime: timeFormatted,
    isVideoCall: !!raw.es_reunion,
    completed: isCompleted,
    completedAt: raw.fecha_completada
      ? new Date(raw.fecha_completada).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : raw.completedAt,
    completedOnTime: raw.completada_a_tiempo,
    reminderActive: !!raw.recordatorio_activo,
    reminderMinutes: raw.recordatorio_minutos || 15,
    reminderText: raw.recordatorio_activo ? `${raw.recordatorio_minutos || 15} min antes` : undefined,
    subtasks: Array.isArray(raw.subtareas)
      ? raw.subtareas.map((st: any) => ({
          id: String(st.subtarea_id || st.id),
          subtarea_id: st.subtarea_id,
          title: st.titulo || st.title,
          completed: !!st.completada,
        }))
      : [],
    subtasksCount: Number(raw.subtareas_total ?? raw.subtasks?.length ?? 0),
    subtasksCompleted: Number(raw.subtareas_completadas ?? raw.subtasks?.filter((s: any) => s.completed).length ?? 0),
    projectId: raw.proyecto_id,
    createdAt: raw.fecha_creacion,
  };
};

const getLocalTasks = (): Task[] => {
  const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch (e) {
      console.error('Error parsing local tasks', e);
    }
  }
  return [];
};

const saveLocalTasks = (tasks: Task[]): void => {
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(tasks));
};

export const taskService = {
  /**
   * Obtiene la lista completa de tareas del usuario.
   * GET /api/tareas
   */
  async getTasks(): Promise<Task[]> {
    if (import.meta.env.VITE_USE_MOCK === 'true') {
      return getLocalTasks();
    }
    try {
      const response = await apiClient.get<any[]>(ENDPOINTS.TAREAS.BASE);
      const mapped = response.data.map(mapBackendTareaToTask);
      saveLocalTasks(mapped);
      return mapped;
    } catch {
      return getLocalTasks();
    }
  },

  /**
   * Obtiene las tareas pendientes específicas para hoy.
   * GET /api/hoy/tareas
   */
  async getTodayTasks(): Promise<Task[]> {
    try {
      const response = await apiClient.get<any[]>(ENDPOINTS.HOY.TAREAS);
      return response.data.map(mapBackendTareaToTask);
    } catch {
      return (await this.getTasks()).filter(t => !t.completed);
    }
  },

  /**
   * Obtiene el progreso del día (hechas, total, porcentaje).
   * GET /api/hoy/progreso
   */
  async getTodayProgress(): Promise<{ hechas: number; total: number; porcentaje: number }> {
    try {
      const response = await apiClient.get<{ hechas: number | string; total: number | string; porcentaje: number | string }>(
        ENDPOINTS.HOY.PROGRESO
      );
      return {
        hechas: Number(response.data.hechas || 0),
        total: Number(response.data.total || 0),
        porcentaje: Number(response.data.porcentaje || 0),
      };
    } catch {
      const tasks = getLocalTasks();
      const hechas = tasks.filter(t => t.completed).length;
      const total = tasks.length;
      return {
        hechas,
        total,
        porcentaje: total > 0 ? Math.round((hechas / total) * 100) : 0,
      };
    }
  },

  /**
   * Obtiene la racha actual del usuario.
   * GET /api/hoy/racha
   */
  async getUserStreak(): Promise<number> {
    try {
      const response = await apiClient.get<{ racha_actual: number }>(ENDPOINTS.HOY.RACHA);
      return Number(response.data.racha_actual || 4);
    } catch {
      return 4;
    }
  },

  /**
   * Crea una nueva tarea en el backend.
   * POST /api/tareas
   */
  async createTask(taskData: Omit<Task, 'id'>): Promise<Task> {
    const validProjectId =
      taskData.projectId && !isNaN(Number(taskData.projectId)) && Number(taskData.projectId) > 0
        ? Number(taskData.projectId)
        : null;

    const validCategoriaId =
      taskData.categoria_id && !isNaN(Number(taskData.categoria_id)) && Number(taskData.categoria_id) > 0
        ? Number(taskData.categoria_id)
        : null;

    // Normalizar payload para el schema del backend
    const payload = {
      titulo: taskData.title,
      descripcion: taskData.description || null,
      prioridad: taskData.priority || 'Media',
      proyecto_id: validProjectId,
      categoria_id: validCategoriaId,
      fecha_vencimiento: normalizeDateForBackend(taskData.dueDate),
      hora_vencimiento: normalizeTimeForBackend(taskData.dueTime),
      es_reunion: !!taskData.isVideoCall,
      recordatorio_activo: !!taskData.reminderActive,
      recordatorio_minutos: taskData.reminderMinutes || 15,
      etiquetas: [],
    };

    try {
      const response = await apiClient.post<any>(ENDPOINTS.TAREAS.BASE, payload);
      const created = mapBackendTareaToTask(response.data);

      // Si tiene subtareas, guardarlas en el backend secuencialmente
      if (taskData.subtasks && taskData.subtasks.length > 0 && response.data.tarea_id) {
        for (const st of taskData.subtasks) {
          try {
            await apiClient.post(ENDPOINTS.SUBTAREAS.BASE, {
              tarea_id: response.data.tarea_id,
              titulo: st.title,
            });
          } catch {
            // Ignorar error en subtarea individual
          }
        }
        created.subtasks = taskData.subtasks;
      }

      const current = getLocalTasks();
      saveLocalTasks([created, ...current]);
      return created;
    } catch {
      const fallbackTask: Task = {
        ...taskData,
        id: Date.now().toString(),
        createdAt: new Date().toISOString(),
      };
      const current = getLocalTasks();
      saveLocalTasks([fallbackTask, ...current]);
      return fallbackTask;
    }
  },

  /**
   * Actualiza una tarea existente.
   * PUT /api/tareas/:id
   */
  async updateTask(taskId: string, taskData: Partial<Task>): Promise<Task> {
    const validProjectId =
      taskData.projectId !== undefined
        ? (taskData.projectId && !isNaN(Number(taskData.projectId)) && Number(taskData.projectId) > 0 ? Number(taskData.projectId) : null)
        : undefined;

    const validCategoriaId =
      taskData.categoria_id !== undefined
        ? (taskData.categoria_id && !isNaN(Number(taskData.categoria_id)) && Number(taskData.categoria_id) > 0 ? Number(taskData.categoria_id) : null)
        : undefined;

    const payload = {
      titulo: taskData.title,
      descripcion: taskData.description,
      prioridad: taskData.priority,
      proyecto_id: validProjectId,
      categoria_id: validCategoriaId,
      fecha_vencimiento: taskData.dueDate ? normalizeDateForBackend(taskData.dueDate) : undefined,
      hora_vencimiento: taskData.dueTime ? normalizeTimeForBackend(taskData.dueTime) : undefined,
      es_reunion: taskData.isVideoCall,
      recordatorio_activo: taskData.reminderActive,
      recordatorio_minutos: taskData.reminderMinutes,
    };

    const current = getLocalTasks();
    const target = current.find(t => t.id === taskId);
    const backendId = target?.tarea_id || (!isNaN(Number(taskId)) ? Number(taskId) : taskId);

    try {
      const response = await apiClient.put<any>(ENDPOINTS.TAREAS.BY_ID(backendId), payload);
      const updated = mapBackendTareaToTask(response.data);
      saveLocalTasks(current.map(t => (t.id === taskId ? { ...t, ...updated } : t)));
      return updated;
    } catch {
      const updated = current.map(t => (t.id === taskId ? { ...t, ...taskData } : t));
      saveLocalTasks(updated);
      return updated.find(t => t.id === taskId)!;
    }
  },

  /**
   * Cambia el estado directo de una tarea (Pendiente, EnProgreso, Completada, Cancelada).
   * PATCH /api/tareas/:id/estado
   */
  async updateTaskStatus(taskId: string, estado: 'Pendiente' | 'EnProgreso' | 'Completada' | 'Cancelada'): Promise<Task> {
    try {
      const response = await apiClient.patch<any>(ENDPOINTS.TAREAS.ESTADO(taskId), { estado });
      const updated = mapBackendTareaToTask(response.data);
      const current = getLocalTasks();
      saveLocalTasks(current.map(t => (t.id === taskId ? updated : t)));
      return updated;
    } catch {
      const current = getLocalTasks();
      const updated = current.map(t => (t.id === taskId ? { ...t, completed: estado === 'Completada' } : t));
      saveLocalTasks(updated);
      return updated.find(t => t.id === taskId)!;
    }
  },

  /**
   * Agrega una subtarea a una tarea existente.
   * POST /api/subtareas
   */
  async addSubtask(taskId: string, title: string): Promise<Subtask> {
    try {
      const response = await apiClient.post<any>(ENDPOINTS.SUBTAREAS.BASE, {
        tarea_id: Number(taskId),
        titulo: title,
      });
      const newSt: Subtask = {
        id: String(response.data.subtarea_id),
        subtarea_id: response.data.subtarea_id,
        title: response.data.titulo,
        completed: !!response.data.completada,
      };

      const current = getLocalTasks();
      const taskIndex = current.findIndex(t => t.id === taskId);
      if (taskIndex !== -1) {
        current[taskIndex].subtasks.push(newSt);
        saveLocalTasks(current);
      }
      return newSt;
    } catch {
      const fallbackSt: Subtask = {
        id: Date.now().toString(),
        title,
        completed: false,
      };
      const current = getLocalTasks();
      const taskIndex = current.findIndex(t => t.id === taskId);
      if (taskIndex !== -1) {
        current[taskIndex].subtasks.push(fallbackSt);
        saveLocalTasks(current);
      }
      return fallbackSt;
    }
  },

  /**
   * Elimina una subtarea.
   * DELETE /api/subtareas/:id
   */
  async deleteSubtask(taskId: string, subtaskId: string): Promise<void> {
    const current = getLocalTasks();
    const taskIndex = current.findIndex(t => t.id === taskId);
    if (taskIndex !== -1) {
      current[taskIndex].subtasks = current[taskIndex].subtasks.filter(st => st.id !== subtaskId);
      saveLocalTasks(current);
    }
    try {
      await apiClient.delete(ENDPOINTS.SUBTAREAS.BY_ID(subtaskId));
    } catch {
      // Fallback
    }
  },

  /**
   * Alterna el estado de una tarea (Completar / Revertir).
   * Llama a PATCH /api/tareas/:id/completar o PATCH /api/tareas/:id/estado
   */
  /**
   * Alterna el estado de completada de una tarea.
   * Si targetCompleted === false (o si la tarea ya estaba completada), llama a PATCH /api/tareas/:id/estado
   * con { estado: 'Pendiente' } para cancelar el completado y reabrirla.
   * Si targetCompleted === true (o si la tarea estaba pendiente), llama a PATCH /api/tareas/:id/completar.
   */
  async toggleTaskCompletion(taskId: string, targetCompleted?: boolean): Promise<Task> {
    const current = getLocalTasks();
    const target = current.find(t => t.id === taskId);
    const newCompleted = targetCompleted !== undefined ? targetCompleted : (target ? !target.completed : true);
    const backendId = target?.tarea_id || (!isNaN(Number(taskId)) ? Number(taskId) : taskId);

    try {
      if (newCompleted) {
        // Marcar completada
        const response = await apiClient.patch<any>(ENDPOINTS.TAREAS.COMPLETAR(backendId));
        const updated = mapBackendTareaToTask(response.data);
        saveLocalTasks(current.map(t => (t.id === taskId ? updated : t)));
        return updated;
      } else {
        // Revertir a Pendiente (Cancelar que complete la tarea)
        const response = await apiClient.patch<any>(ENDPOINTS.TAREAS.ESTADO(backendId), {
          estado: 'Pendiente',
        });
        const updated = mapBackendTareaToTask(response.data);
        saveLocalTasks(current.map(t => (t.id === taskId ? updated : t)));
        return updated;
      }
    } catch (err: any) {
      console.warn('Error en toggleTaskCompletion:', err?.response?.data || err?.message);
      // Fallback local
      const updatedTask: Task = target
        ? {
            ...target,
            completed: newCompleted,
            completedAt: newCompleted
              ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              : undefined,
          }
        : {
            id: taskId,
            title: 'Tarea',
            category: 'Trabajo',
            priority: 'Media',
            dueDate: 'Hoy',
            dueTime: '12:00',
            completed: newCompleted,
            subtasks: [],
          };

      saveLocalTasks(current.map(t => (t.id === taskId ? updatedTask : t)));
      return updatedTask;
    }
  },

  /**
   * Obtiene el detalle completo de una tarea (subtareas, etiquetas, adjuntos).
   * GET /api/tareas/:id
   */
  async getTaskById(taskId: string | number): Promise<Task | null> {
    try {
      const response = await apiClient.get<any>(ENDPOINTS.TAREAS.BY_ID(taskId));
      return mapBackendTareaToTask(response.data);
    } catch {
      return null;
    }
  },

  /**
   * Lista las subtareas reales de una tarea desde PostgreSQL.
   * GET /api/subtareas/tarea/:tareaId
   */
  async getSubtasksByTask(taskId: string | number): Promise<Subtask[]> {
    try {
      const response = await apiClient.get<any[]>(ENDPOINTS.SUBTAREAS.BY_TAREA(taskId));
      return response.data.map((st: any) => ({
        id: String(st.subtarea_id),
        subtarea_id: st.subtarea_id,
        title: st.titulo,
        completed: !!st.completada,
      }));
    } catch {
      const local = getLocalTasks().find(t => t.id === String(taskId));
      return local?.subtasks || [];
    }
  },

  /**
   * Asocia una etiqueta a una tarea.
   * POST /api/tareas/:id/etiquetas
   */
  async addTagToTask(taskId: string | number, etiquetaId: number): Promise<void> {
    await apiClient.post(ENDPOINTS.TAREAS.ETIQUETAS(taskId), { etiqueta_id: etiquetaId });
  },

  /**
   * Quita una etiqueta de una tarea.
   * DELETE /api/tareas/:id/etiquetas/:etiquetaId
   */
  async removeTagFromTask(taskId: string | number, etiquetaId: number): Promise<void> {
    await apiClient.delete(ENDPOINTS.TAREAS.ETIQUETA_BY_ID(taskId, etiquetaId));
  },

  /**
   * Alterna el estado de una subtarea usando PUT /api/subtareas/:id.
   */
  async toggleSubtaskCompletion(taskId: string, subtaskId: string, currentCompleted?: boolean): Promise<void> {
    const current = getLocalTasks();
    const taskIndex = current.findIndex(t => t.id === taskId);
    let nextCompleted = currentCompleted !== undefined ? !currentCompleted : true;

    if (taskIndex !== -1) {
      const targetSt = current[taskIndex].subtasks.find(st => st.id === subtaskId);
      if (targetSt && currentCompleted === undefined) {
        nextCompleted = !targetSt.completed;
      }
      const updatedSubtasks = current[taskIndex].subtasks.map(st =>
        st.id === subtaskId ? { ...st, completed: nextCompleted } : st
      );
      current[taskIndex] = { ...current[taskIndex], subtasks: updatedSubtasks };
      saveLocalTasks(current);
    }

    try {
      await apiClient.put(ENDPOINTS.SUBTAREAS.BY_ID(subtaskId), {
        completada: nextCompleted,
      });
    } catch {
      // Fallback silencioso
    }
  },

  /**
   * Elimina una tarea por ID.
   * DELETE /api/tareas/:id
   */
  async deleteTask(taskId: string): Promise<void> {
    const current = getLocalTasks();
    const target = current.find(t => t.id === taskId);
    const backendId = target?.tarea_id || (!isNaN(Number(taskId)) ? Number(taskId) : taskId);
    saveLocalTasks(current.filter(t => t.id !== taskId));

    try {
      await apiClient.delete(ENDPOINTS.TAREAS.BY_ID(backendId));
    } catch {
      // Fallback
    }
  },
};
