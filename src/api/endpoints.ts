/**
 * Catálogo completo de endpoints de la API en Express (Render).
 * Coincide 1:1 con la documentación de Swagger: https://backend-tareas-fvnx.onrender.com/api-docs/
 */
export const ENDPOINTS = {
  // Autenticación
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    ME: '/auth/me',
  },

  // Pantalla Hoy
  HOY: {
    PROGRESO: '/hoy/progreso',
    TAREAS: '/hoy/tareas',
    RACHA: '/hoy/racha',
  },

  // Tareas
  TAREAS: {
    BASE: '/tareas',
    BY_ID: (id: string | number) => `/tareas/${id}`,
    COMPLETAR: (id: string | number) => `/tareas/${id}/completar`,
    ESTADO: (id: string | number) => `/tareas/${id}/estado`,
    ETIQUETAS: (id: string | number) => `/tareas/${id}/etiquetas`,
    ETIQUETA_BY_ID: (id: string | number, etiquetaId: string | number) =>
      `/tareas/${id}/etiquetas/${etiquetaId}`,
  },

  // Subtareas
  SUBTAREAS: {
    BASE: '/subtareas',
    BY_TAREA: (tareaId: string | number) => `/subtareas/tarea/${tareaId}`,
    BY_ID: (id: string | number) => `/subtareas/${id}`,
  },

  // Proyectos
  PROYECTOS: {
    BASE: '/proyectos',
    BY_ID: (id: string | number) => `/proyectos/${id}`,
    MIEMBROS: (id: string | number) => `/proyectos/${id}/miembros`,
    MIEMBRO_BY_ID: (id: string | number, usuarioId: string | number) =>
      `/proyectos/${id}/miembros/${usuarioId}`,
  },

  // Categorías
  CATEGORIAS: {
    BASE: '/categorias',
    BY_ID: (id: string | number) => `/categorias/${id}`,
  },

  // Etiquetas
  ETIQUETAS: {
    BASE: '/etiquetas',
    BY_ID: (id: string | number) => `/etiquetas/${id}`,
  },

  // Sesiones de Enfoque (Pomodoro)
  SESIONES: {
    BASE: '/sesiones',
    RESUMEN: '/sesiones/resumen',
    BY_ID: (id: string | number) => `/sesiones/${id}`,
  },

  // Rendimiento
  RENDIMIENTO: {
    INDICADORES: '/rendimiento/indicadores',
    PRODUCTIVIDAD_DIARIA: '/rendimiento/productividad-diaria',
    POR_CATEGORIA: '/rendimiento/por-categoria',
    ENFOQUE: '/rendimiento/enfoque',
    RESUMEN: '/rendimiento/resumen',
  },

  // Logros
  LOGROS: {
    BASE: '/logros',
    MIS_LOGROS: '/logros/mis-logros',
    MARCAR_VISTO: '/logros/mis-logros/marcar-visto',
  },

  // Usuarios y Perfil
  USUARIOS: {
    BASE: '/usuarios',
    BY_ID: (id: string | number) => `/usuarios/${id}`,
    ESTADO: (id: string | number) => `/usuarios/${id}/estado`,
  },
} as const;
