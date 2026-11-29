import React, { useState } from 'react';
import { CheckCircle2, Clock, Video, MoreVertical, Plus, Filter, Search, Calendar, ChevronDown, ChevronUp, Trash2, Edit3, Timer, Sparkles, Tag as TagIcon, Check } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Task, Subtask, PriorityLevel } from '../../types';
import { taskService } from '../../services/taskService';

export const TasksView: React.FC = () => {
  const {
    tasks,
    projects,
    categories,
    toggleTaskCompletion,
    deleteTask,
    setEditingTask,
    setIsNewTaskModalOpen,
    setActiveTab,
    showToast,
    refreshData,
    searchQuery,
  } = useApp();

  // Filtros avanzados según swagger GET /api/tareas
  const [filterEstado, setFilterEstado] = useState<string>('Todos');
  const [filterPrioridad, setFilterPrioridad] = useState<string>('Todas');
  const [filterCategoria, setFilterCategoria] = useState<string>('Todas');
  const [filterProyecto, setFilterProyecto] = useState<string>('Todos');
  const [localSearch, setLocalSearch] = useState<string>('');

  // Subtareas expandidas por tarea
  const [expandedTaskIds, setExpandedTaskIds] = useState<Set<string>>(new Set());
  const [loadedSubtasks, setLoadedSubtasks] = useState<Record<string, Subtask[]>>({});
  const [newSubtaskTexts, setNewSubtaskTexts] = useState<Record<string, string>>({});

  const toggleExpand = async (taskId: string) => {
    const isCurrentlyExpanded = expandedTaskIds.has(taskId);
    setExpandedTaskIds(prev => {
      const next = new Set(prev);
      if (next.has(taskId)) next.delete(taskId);
      else next.add(taskId);
      return next;
    });

    if (!isCurrentlyExpanded) {
      const fetched = await taskService.getSubtasksByTask(taskId);
      setLoadedSubtasks(prev => ({ ...prev, [taskId]: fetched }));
    }
  };

  const effectiveSearch = (localSearch || searchQuery).toLowerCase();

  const filteredTasks = tasks.filter(task => {
    // Búsqueda
    if (effectiveSearch) {
      const match =
        task.title.toLowerCase().includes(effectiveSearch) ||
        (task.description && task.description.toLowerCase().includes(effectiveSearch)) ||
        task.category.toLowerCase().includes(effectiveSearch);
      if (!match) return false;
    }

    // Filtro Estado
    if (filterEstado === 'Pendiente' && task.completed) return false;
    if (filterEstado === 'Completada' && !task.completed) return false;

    // Filtro Prioridad
    if (filterPrioridad !== 'Todas' && task.priority !== filterPrioridad) return false;

    // Filtro Categoría
    if (filterCategoria !== 'Todas' && task.category !== filterCategoria) return false;

    // Filtro Proyecto
    if (filterProyecto !== 'Todos' && String(task.projectId) !== filterProyecto) return false;

    return true;
  });

  const totalCount = tasks.length;
  const pendingCount = tasks.filter(t => !t.completed).length;
  const completedCount = tasks.filter(t => t.completed).length;

  const handleAddInlineSubtask = async (taskId: string, e: React.FormEvent) => {
    e.preventDefault();
    const text = newSubtaskTexts[taskId]?.trim();
    if (!text) return;

    try {
      const created = await taskService.addSubtask(taskId, text);
      setNewSubtaskTexts(prev => ({ ...prev, [taskId]: '' }));
      setLoadedSubtasks(prev => ({
        ...prev,
        [taskId]: [...(prev[taskId] || []), created],
      }));
      showToast('Subtarea agregada');
      await refreshData();
    } catch {
      showToast('Error al agregar subtarea');
    }
  };

  const handleToggleSubtask = async (taskId: string, subtaskId: string, currentCompleted: boolean) => {
    try {
      await taskService.toggleSubtaskCompletion(taskId, subtaskId, currentCompleted);
      setLoadedSubtasks(prev => ({
        ...prev,
        [taskId]: (prev[taskId] || []).map(st =>
          st.id === subtaskId ? { ...st, completed: !currentCompleted } : st
        ),
      }));
      await refreshData();
    } catch {
      showToast('Error al alternar subtarea');
    }
  };

  const handleDeleteSubtask = async (taskId: string, subtaskId: string) => {
    try {
      await taskService.deleteSubtask(taskId, subtaskId);
      setLoadedSubtasks(prev => ({
        ...prev,
        [taskId]: (prev[taskId] || []).filter(st => st.id !== subtaskId),
      }));
      await refreshData();
    } catch {
      showToast('Error al eliminar subtarea');
    }
  };

  const handleStartPomodoro = (task: Task) => {
    setActiveTab('enfoque');
    showToast(`Sesión de enfoque iniciada para "${task.title}"`);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 animate-in fade-in duration-300">
      {/* 1. Header Banner & Estadísticas de Tareas */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Módulo de Tareas
            </h2>
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-100">
              {filteredTasks.length} de {totalCount} mostradas
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
            Gestión completa de tareas conectada a <code className="text-indigo-600 bg-slate-100 px-1 py-0.5 rounded text-[11px]">/api/tareas</code> en Render
          </p>
        </div>

        <button
          onClick={() => {
            setEditingTask(null);
            setIsNewTaskModalOpen(true);
          }}
          className="py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white text-xs font-bold shadow-md shadow-indigo-300 transition-all flex items-center justify-center gap-2 cursor-pointer self-start md:self-auto"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>Nueva Tarea</span>
        </button>
      </div>

      {/* 2. Barra de Filtros Avanzados (Swagger Filters) */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Buscador local */}
          <div className="flex-1 flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
            <Search className="w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Filtrar por título, descripción o etiqueta..."
              className="w-full bg-transparent text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
            />
          </div>

          {/* Filtro de Estado */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {['Todos', 'Pendiente', 'Completada'].map(st => (
              <button
                key={st}
                onClick={() => setFilterEstado(st)}
                className={`py-1.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  filterEstado === st
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Filtros secundarios: Prioridad, Categoría y Proyecto */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-500">Prioridad:</span>
            <select
              value={filterPrioridad}
              onChange={(e) => setFilterPrioridad(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-700 font-semibold focus:outline-none"
            >
              <option value="Todas">Todas</option>
              <option value="Alta">Alta</option>
              <option value="Media">Media</option>
              <option value="Baja">Baja</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-500">Categoría:</span>
            <select
              value={filterCategoria}
              onChange={(e) => setFilterCategoria(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-700 font-semibold focus:outline-none"
            >
              <option value="Todas">Todas</option>
              {categories.map(c => (
                <option key={c.categoria_id} value={c.nombre}>{c.nombre}</option>
              ))}
            </select>
          </div>

          {projects.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-500">Proyecto:</span>
              <select
                value={filterProyecto}
                onChange={(e) => setFilterProyecto(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-700 font-semibold focus:outline-none"
              >
                <option value="Todos">Todos los proyectos</option>
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.title}</option>
                ))}
              </select>
            </div>
          )}

          {(filterEstado !== 'Todos' || filterPrioridad !== 'Todas' || filterCategoria !== 'Todas' || filterProyecto !== 'Todos' || localSearch) && (
            <button
              onClick={() => {
                setFilterEstado('Todos');
                setFilterPrioridad('Todas');
                setFilterCategoria('Todas');
                setFilterProyecto('Todos');
                setLocalSearch('');
              }}
              className="ml-auto text-indigo-600 hover:underline font-bold text-xs cursor-pointer"
            >
              Restablecer filtros
            </button>
          )}
        </div>
      </div>

      {/* 3. Lista de Tareas con Subtareas Interactivas */}
      {filteredTasks.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-dashed border-slate-200">
          <Sparkles className="w-12 h-12 text-indigo-400 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No se encontraron tareas</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            Prueba cambiando los filtros seleccionados o añade una nueva tarea con el botón superior.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTasks.map((task) => {
            const isExpanded = expandedTaskIds.has(task.id);
            const completedSubtasks = task.subtasks.filter(s => s.completed).length;
            const hasSubtasks = task.subtasks.length > 0;

            return (
              <div
                key={task.id}
                className={`bg-white rounded-2xl border transition-all shadow-xs ${
                  task.completed ? 'border-slate-200/70 bg-slate-50/50' : 'border-slate-200/90 hover:border-indigo-300'
                }`}
              >
                {/* Fila Principal de la Tarea */}
                <div className="p-4 sm:p-5 flex items-start gap-3.5">
                  {/* Checkbox para alternar estado */}
                  <button
                    onClick={() => toggleTaskCompletion(task.id, !task.completed)}
                    className={`mt-1 w-5 h-5 rounded-lg flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
                      task.completed ? 'bg-emerald-600 text-white' : 'border-2 border-indigo-200 hover:border-indigo-600 bg-white'
                    }`}
                    title={task.completed ? 'Cancelar completado (volver a pendiente)' : 'Marcar como completada'}
                  >
                    {task.completed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </button>

                  {/* Datos de la tarea */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h4 className={`text-sm sm:text-base font-bold leading-snug ${task.completed ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                          {task.title}
                        </h4>
                        {task.description && (
                          <p className="text-xs text-slate-500 mt-1">
                            {task.description}
                          </p>
                        )}
                      </div>

                      {/* Botones de acción rápida CRUD */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        {/* Botón Pomodoro */}
                        <button
                          onClick={() => handleStartPomodoro(task)}
                          className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                          title="Iniciar sesión de enfoque para esta tarea"
                        >
                          <Timer className="w-4 h-4" />
                        </button>

                        {/* Botón Editar */}
                        <button
                          onClick={() => {
                            setEditingTask(task);
                            setIsNewTaskModalOpen(true);
                          }}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                          title="Editar tarea (PUT /api/tareas/:id)"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>

                        {/* Botón Eliminar */}
                        <button
                          onClick={() => {
                            if (window.confirm(`¿Eliminar tarea "${task.title}"?`)) {
                              deleteTask(task.id);
                            }
                          }}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          title="Eliminar tarea (DELETE /api/tareas/:id)"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Metadatos: Categoría, Prioridad, Horario y Subtareas Toggle */}
                    <div className="flex flex-wrap items-center gap-2 mt-3 text-xs">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg font-bold bg-indigo-50 text-indigo-700">
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                        {task.category}
                      </span>

                      <span
                        className={`px-2 py-0.5 rounded-lg text-[11px] font-bold ${
                          task.priority === 'Alta'
                            ? 'bg-rose-50 text-rose-600 border border-rose-100'
                            : task.priority === 'Media'
                            ? 'bg-amber-50 text-amber-700 border border-amber-100'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                        }`}
                      >
                        {task.priority}
                      </span>

                      <div className="flex items-center gap-1 text-slate-500 font-semibold ml-auto">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>{task.dueTime}</span>
                        {task.dueDate && <span className="text-slate-400">({task.dueDate})</span>}
                      </div>

                      {/* Botón para expandir subtareas */}
                      <button
                        onClick={() => toggleExpand(task.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer transition-colors"
                      >
                        <span>
                          {task.subtasks.length > 0
                            ? `${completedSubtasks}/${task.subtasks.length} subtareas`
                            : 'Gestionar subtareas'}
                        </span>
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>

                    {/* Acordeón de Subtareas Interactivas (GET, POST, PUT, DELETE en /api/subtareas) */}
                {isExpanded && (
                  <div className="px-5 pb-4 pt-2 border-t border-slate-100 bg-slate-50/60 rounded-b-2xl space-y-3 animate-in fade-in duration-150">
                    <div className="space-y-2">
                      {(loadedSubtasks[task.id] ?? task.subtasks).map((st) => (
                        <div
                          key={st.id}
                          className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white border border-slate-200/70"
                        >
                          <div className="flex items-center gap-2.5 flex-1 min-w-0">
                            <button
                              onClick={() => handleToggleSubtask(task.id, st.id, st.completed)}
                              className={`w-4 h-4 rounded-md flex items-center justify-center cursor-pointer transition-colors ${
                                st.completed ? 'bg-emerald-600 text-white' : 'border border-slate-300 bg-white'
                              }`}
                            >
                              {st.completed && <Check className="w-3 h-3 stroke-[3]" />}
                            </button>
                            <span className={`text-xs font-medium truncate ${st.completed ? 'line-through text-slate-400' : 'text-slate-700'}`}>
                              {st.title}
                            </span>
                          </div>

                          <button
                            onClick={() => handleDeleteSubtask(task.id, st.id)}
                            className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                            title="Eliminar subtarea"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>

                    {/* Formulario para añadir subtarea directa */}
                    <form onSubmit={(e) => handleAddInlineSubtask(task.id, e)} className="flex items-center gap-2 pt-1">
                      <input
                        type="text"
                        value={newSubtaskTexts[task.id] || ''}
                        onChange={(e) => setNewSubtaskTexts({ ...newSubtaskTexts, [task.id]: e.target.value })}
                        placeholder="Nueva subtarea para esta tarea..."
                        className="flex-1 text-xs bg-white border border-slate-200 rounded-xl px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      <button
                        type="submit"
                        disabled={!newSubtaskTexts[task.id]?.trim()}
                        className="py-1.5 px-3 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 disabled:bg-slate-200 cursor-pointer disabled:cursor-not-allowed"
                      >
                        Añadir
                      </button>
                    </form>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

