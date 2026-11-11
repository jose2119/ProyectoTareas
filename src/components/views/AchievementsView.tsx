import React, { useState, useEffect } from 'react';
import { Award, Rocket, Target, ShieldCheck, Flame, CheckCircle, Sparkles, Star, Trophy, Eye } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { achievementService, BackendLogro, MyLogro } from '../../services/achievementService';

export const AchievementsView: React.FC = () => {
  const { user, streak, showToast } = useApp();

  const [allAchievements, setAllAchievements] = useState<BackendLogro[]>([]);
  const [myAchievements, setMyAchievements] = useState<MyLogro[]>([]);
  const [loading, setLoading] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [all, mine] = await Promise.all([
        achievementService.getAll(),
        achievementService.getMyAchievements(),
      ]);
      setAllAchievements(all);
      setMyAchievements(mine);
    } catch (err) {
      console.error('Error cargando logros:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleMarkAsSeen = async () => {
    try {
      const updated = await achievementService.markAsSeen();
      showToast(`${updated} logros marcados como vistos`);
      await loadData();
    } catch {
      showToast('Error al actualizar logros');
    }
  };

  const unlockedIds = new Set(myAchievements.map(m => m.logro_id));
  const unlockedPercent = allAchievements.length > 0 ? Math.round((unlockedIds.size / allAchievements.length) * 100) : 50;

  const getIcon = (iconName?: string) => {
    switch (iconName) {
      case 'rocket':
        return <Rocket className="w-6 h-6 text-rose-500" />;
      case 'target':
        return <Target className="w-6 h-6 text-emerald-500" />;
      case 'award':
        return <Award className="w-6 h-6 text-indigo-500" />;
      default:
        return <Trophy className="w-6 h-6 text-amber-500" />;
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 animate-in fade-in duration-300">
      {/* 1. Header Banner de Gamificación */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Módulo de Logros & Recompensas
            </h2>
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
              Nivel Productivo
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
            Sistema de gamificación conectado a <code className="text-indigo-600 bg-slate-100 px-1 py-0.5 rounded text-[11px]">/api/logros</code> en Render
          </p>
        </div>

        {myAchievements.some(m => !m.visto) && (
          <button
            onClick={handleMarkAsSeen}
            className="py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-300 flex items-center gap-2 cursor-pointer self-start md:self-auto"
          >
            <Eye className="w-4 h-4" />
            <span>Marcar como vistos</span>
          </button>
        )}
      </div>

      {/* 2. Tarjetas de Racha y Progreso de Desbloqueo */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Racha Actual */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Flame className="w-6 h-6 fill-amber-500" />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">RACHA ACTUAL</span>
            <span className="text-2xl font-black text-slate-900 leading-tight">{streak} días</span>
            <p className="text-[11px] text-slate-400 mt-0.5">Máxima: {user?.racha_maxima || streak} días</p>
          </div>
        </div>

        {/* Total Desbloqueados */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">LOGROS OBTENIDOS</span>
            <span className="text-2xl font-black text-slate-900 leading-tight">
              {myAchievements.length} de {allAchievements.length || 4}
            </span>
            <p className="text-[11px] text-slate-400 mt-0.5">{unlockedPercent}% completado</p>
          </div>
        </div>

        {/* Nivel de Medalla */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Star className="w-6 h-6 text-indigo-600 fill-indigo-600" />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">RANGO ACTUAL</span>
            <span className="text-2xl font-black text-slate-900 leading-tight">Enfoque Pro</span>
            <p className="text-[11px] text-emerald-600 font-bold mt-0.5">Siguiente rango en 2 tareas</p>
          </div>
        </div>
      </div>

      {/* 3. Catálogo de Logros del Backend */}
      <div className="space-y-4">
        <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
          Catálogo de Logros Disponibles
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {allAchievements.map((logro) => {
            const isUnlocked = unlockedIds.has(logro.logro_id);
            const myEntry = myAchievements.find(m => m.logro_id === logro.logro_id);

            return (
              <div
                key={logro.logro_id}
                className={`bg-white rounded-3xl p-5 border transition-all flex flex-col justify-between space-y-4 ${
                  isUnlocked
                    ? 'border-indigo-200 shadow-md shadow-indigo-100/50'
                    : 'border-slate-200/70 opacity-60'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center shrink-0 border border-slate-100">
                    {getIcon(logro.icono)}
                  </div>

                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                      isUnlocked
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {isUnlocked ? (myEntry?.visto ? 'OBTENIDO' : '¡NUEVO!') : 'BLOQUEADO'}
                  </span>
                </div>

                <div>
                  <h4 className="text-sm sm:text-base font-extrabold text-slate-900">
                    {logro.nombre}
                  </h4>
                  <p className="text-xs text-slate-500 mt-1">
                    {logro.descripcion}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] font-medium text-slate-400">
                  <span>{logro.periodo || 'GENERAL'}</span>
                  {isUnlocked && (
                    <span className="text-emerald-600 font-bold flex items-center gap-1">
                      <CheckCircle className="w-3.5 h-3.5" />
                      <span>Desbloqueado</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

