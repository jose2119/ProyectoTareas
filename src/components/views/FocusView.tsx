import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, CheckCircle2, Timer, Flame, Sparkles, Trash2, Calendar, Target } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { focusService, FocusSession } from '../../services/focusService';

export const FocusView: React.FC = () => {
  const { tasks, showToast, refreshData } = useApp();

  const [durationMinutes, setDurationMinutes] = useState<number>(25);
  const [timeLeft, setTimeLeft] = useState<number>(25 * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string>('');
  const [sessions, setSessions] = useState<FocusSession[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  // Cargar historial de sesiones desde Render
  const loadSessions = async () => {
    try {
      setLoading(true);
      const data = await focusService.getSessions();
      setSessions(data);
    } catch (err) {
      console.error('Error cargando sesiones:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  // Timer countdown
  useEffect(() => {
    let interval: any = null;
    if (isRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isRunning) {
      handleCompleteSession();
    }
    return () => clearInterval(interval);
  }, [isRunning, timeLeft]);

  const handleStartPause = () => {
    setIsRunning(!isRunning);
  };

  const handleReset = () => {
    setIsRunning(false);
    setTimeLeft(durationMinutes * 60);
  };

  const handleChangeDuration = (minutes: number) => {
    setDurationMinutes(minutes);
    setTimeLeft(minutes * 60);
    setIsRunning(false);
  };

  const handleCompleteSession = async () => {
    setIsRunning(false);
    try {
      const foundTask = tasks.find(t => t.id === selectedTaskId || (t.tarea_id && String(t.tarea_id) === selectedTaskId));
      const backendTareaId = foundTask?.tarea_id ?? (Number(selectedTaskId) && !isNaN(Number(selectedTaskId)) ? Number(selectedTaskId) : undefined);

      await focusService.createSession({
        duracion_minutos: durationMinutes,
        tarea_id: backendTareaId,
        completada: true,
      });
      showToast(`¡Sesión de ${durationMinutes} min completada y guardada en Render! 🎉`);
      setTimeLeft(durationMinutes * 60);
      await loadSessions();
      await refreshData();
    } catch {
      showToast('Error al registrar sesión en el servidor');
    }
  };

  const handleDeleteSession = async (id: number) => {
    try {
      await focusService.deleteSession(id);
      setSessions(prev => prev.filter(s => s.sesion_id !== id));
      showToast('Sesión eliminada');
      await refreshData();
    } catch {
      showToast('Error al eliminar sesión');
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const totalPomodoros = sessions.filter(s => s.completada).length;
  const totalMinutes = sessions.reduce((acc, s) => acc + (s.duracion_minutos || 0), 0);
  const totalHours = (totalMinutes / 60).toFixed(1);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 animate-in fade-in duration-300">
      {/* 1. Header Banner */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Módulo de Enfoque & Pomodoro
            </h2>
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200/60">
              {totalPomodoros} completados
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
            Temporizador interactivo sincronizado con <code className="text-indigo-600 bg-slate-100 px-1 py-0.5 rounded text-[11px]">/api/sesiones</code> en Render
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs font-bold text-slate-700">
          <div className="bg-indigo-50 border border-indigo-100 px-3.5 py-2 rounded-2xl flex items-center gap-2 text-indigo-700">
            <Timer className="w-4 h-4 text-indigo-600" />
            <span>{totalHours} hrs acumuladas</span>
          </div>
        </div>
      </div>

      {/* 2. Grid Responsivo: Temporizador (Izquierda) + Historial de Sesiones (Derecha) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Columna Principal: El Temporizador (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-6 text-center">
          {/* Selector de Modos Pomodoro */}
          <div className="inline-flex p-1 bg-slate-100 rounded-2xl border border-slate-200/60 text-xs font-bold">
            {[
              { label: 'Pomodoro (25m)', min: 25 },
              { label: 'Enfoque Corto (15m)', min: 15 },
              { label: 'Enfoque Largo (50m)', min: 50 },
            ].map(m => (
              <button
                key={m.min}
                onClick={() => handleChangeDuration(m.min)}
                className={`py-2 px-3.5 rounded-xl transition-all cursor-pointer ${
                  durationMinutes === m.min
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Círculo Central del Timer */}
          <div className="relative py-8 flex flex-col items-center justify-center">
            <div className="w-64 h-64 sm:w-72 sm:h-72 rounded-full border-8 border-indigo-100 bg-gradient-to-b from-indigo-50/40 to-white flex flex-col items-center justify-center shadow-inner relative">
              <span className="text-5xl sm:text-6xl font-black text-slate-900 font-mono tracking-tighter">
                {formatTime(timeLeft)}
              </span>
              <span className="text-xs font-bold text-indigo-600 mt-2 uppercase tracking-widest flex items-center gap-1">
                {isRunning ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                    <span>En progreso</span>
                  </>
                ) : (
                  <span>Listo para iniciar</span>
                )}
              </span>
            </div>
          </div>

          {/* Selección de Tarea Vinculada */}
          <div className="max-w-md mx-auto text-left space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-indigo-600" />
              <span>Vincular con una tarea existente:</span>
            </label>
            <select
              value={selectedTaskId}
              onChange={(e) => setSelectedTaskId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">(Opcional) Ninguna tarea en específico</option>
              {tasks.filter(t => !t.completed).map(t => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.category})
                </option>
              ))}
            </select>
          </div>

          {/* Controles de Acción */}
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              onClick={handleStartPause}
              className={`py-3.5 px-8 rounded-2xl text-white font-extrabold text-sm shadow-md transition-all flex items-center gap-2 cursor-pointer ${
                isRunning
                  ? 'bg-amber-500 hover:bg-amber-600 shadow-amber-200'
                  : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-300'
              }`}
            >
              {isRunning ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
              <span>{isRunning ? 'Pausar' : 'Comenzar'}</span>
            </button>

            <button
              onClick={handleReset}
              className="p-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
              title="Reiniciar temporizador"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              onClick={handleCompleteSession}
              className="py-3.5 px-5 rounded-2xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 font-bold text-xs transition-colors cursor-pointer flex items-center gap-1.5"
              title="Completar y guardar sesión en Render"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Guardar Sesión</span>
            </button>
          </div>
        </div>

        {/* Columna Lateral: Historial de Sesiones Registradas en Render (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-600" />
              <span>Sesiones Registradas</span>
            </h3>
            <span className="text-xs text-slate-400 font-bold">{sessions.length} totales</span>
          </div>

          {sessions.length === 0 ? (
            <div className="p-8 text-center border border-dashed border-slate-200 rounded-2xl space-y-2">
              <Sparkles className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-xs font-semibold text-slate-600">Aún no hay sesiones guardadas</p>
              <p className="text-[11px] text-slate-400">
                Inicia y completa tu primer pomodoro para registrarlo en Render.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
              {sessions.map((s) => (
                <div
                  key={s.sesion_id}
                  className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-3 hover:bg-slate-100/60 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs">
                      {s.duracion_minutos}m
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">
                        {s.tarea_id ? `Tarea #${s.tarea_id}` : 'Sesión de concentración'}
                      </h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {new Date(s.inicio).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => handleDeleteSession(s.sesion_id)}
                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer transition-colors"
                    title="Eliminar sesión de la base de datos"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

