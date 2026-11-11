import React, { useState } from 'react';
import { User as UserIcon, Mail, Globe, Lock, Save, KeyRound, LogOut, ShieldCheck, Flame, Calendar, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { userService } from '../../services/userService';

export const ProfileView: React.FC = () => {
  const { user, streak, logout, showToast, refreshData } = useApp();

  // Form Perfil
  const [nombreCompleto, setNombreCompleto] = useState(user?.nombre_completo || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || '');
  const [zonaHoraria, setZonaHoraria] = useState(user?.zona_horaria || 'America/Lima');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  // Form Password
  const [passwordActual, setPasswordActual] = useState('');
  const [passwordNueva, setPasswordNueva] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      setIsUpdatingProfile(true);
      await userService.updateProfile(user.usuario_id, {
        nombre_completo: nombreCompleto.trim(),
        avatar_url: avatarUrl.trim() || undefined,
        zona_horaria: zonaHoraria,
      });
      showToast('¡Perfil actualizado en la base de datos!');
      await refreshData();
    } catch {
      showToast('Error al actualizar perfil');
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (passwordNueva !== passwordConfirm) {
      showToast('Las contraseñas nuevas no coinciden');
      return;
    }

    try {
      setIsChangingPassword(true);
      await userService.changePassword(user.usuario_id, {
        password_actual: passwordActual,
        password_nueva: passwordNueva,
      });
      showToast('¡Contraseña cambiada con éxito!');
      setPasswordActual('');
      setPasswordNueva('');
      setPasswordConfirm('');
    } catch (err: any) {
      const msg = err.response?.data?.error || 'Error al cambiar contraseña';
      showToast(msg);
    } finally {
      setIsChangingPassword(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 animate-in fade-in duration-300">
      {/* 1. Header Banner */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative">
            <img
              src={avatarUrl || user?.avatar_url || 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80'}
              alt={user?.nombre_completo || 'Usuario'}
              className="w-14 h-14 rounded-2xl object-cover ring-2 ring-indigo-500/20 shadow-xs"
            />
            <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-white rounded-full"></span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {user?.nombre_completo || 'Mi Cuenta'}
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700">
                @{user?.nombre_usuario || 'usuario'}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
              Gestión de cuenta y ajustes conectada a <code className="text-indigo-600 bg-slate-100 px-1 py-0.5 rounded text-[11px]">/api/usuarios</code>
            </p>
          </div>
        </div>

        <button
          onClick={logout}
          className="py-2.5 px-4 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition-colors cursor-pointer flex items-center gap-2 self-start md:self-auto"
        >
          <LogOut className="w-4 h-4" />
          <span>Cerrar Sesión</span>
        </button>
      </div>

      {/* 2. Grid Responsivo: Editar Perfil (7 cols) + Seguridad & Password (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Formulario de Perfil (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs space-y-5">
          <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <UserIcon className="w-4 h-4 text-indigo-600" />
            <span>Datos Personales</span>
          </h3>

          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Nombre Completo</label>
              <input
                type="text"
                required
                value={nombreCompleto}
                onChange={(e) => setNombreCompleto(e.target.value)}
                placeholder="Nombre completo..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Correo Electrónico (Solo lectura)</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  disabled
                  value={user?.correo || ''}
                  className="w-full bg-slate-100 border border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-slate-500 cursor-not-allowed"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">URL de Avatar</label>
              <input
                type="url"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="https://ejemplo.com/foto.jpg"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Zona Horaria</label>
              <div className="relative">
                <Globe className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <select
                  value={zonaHoraria}
                  onChange={(e) => setZonaHoraria(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="America/Lima">America/Lima (UTC-5)</option>
                  <option value="America/Bogota">America/Bogota (UTC-5)</option>
                  <option value="America/Mexico_City">America/Mexico_City (UTC-6)</option>
                  <option value="America/Santiago">America/Santiago (UTC-3)</option>
                  <option value="America/Argentina/Buenos_Aires">America/Argentina/Buenos_Aires (UTC-3)</option>
                  <option value="Europe/Madrid">Europe/Madrid (UTC+1)</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={isUpdatingProfile}
              className="py-2.5 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-300 transition-all flex items-center gap-2 cursor-pointer disabled:bg-indigo-400"
            >
              <Save className="w-4 h-4" />
              <span>{isUpdatingProfile ? 'Guardando...' : 'Guardar Perfil'}</span>
            </button>
          </form>
        </div>

        {/* Formulario de Contraseña (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs space-y-5">
          <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <Lock className="w-4 h-4 text-indigo-600" />
            <span>Seguridad & Contraseña</span>
          </h3>

          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Contraseña Actual</label>
              <input
                type="password"
                required
                value={passwordActual}
                onChange={(e) => setPasswordActual(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Nueva Contraseña</label>
              <input
                type="password"
                required
                value={passwordNueva}
                onChange={(e) => setPasswordNueva(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Confirmar Nueva Contraseña</label>
              <input
                type="password"
                required
                value={passwordConfirm}
                onChange={(e) => setPasswordConfirm(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <button
              type="submit"
              disabled={isChangingPassword}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer disabled:bg-slate-400"
            >
              <KeyRound className="w-4 h-4" />
              <span>{isChangingPassword ? 'Actualizando...' : 'Cambiar Contraseña'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

