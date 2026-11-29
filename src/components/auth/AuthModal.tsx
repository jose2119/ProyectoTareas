import React, { useState, useEffect } from 'react';
import { LogIn, UserPlus, Mail, Lock, User as UserIcon, AlertCircle, ArrowRight, X, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import apiClient from '../../api/client';

interface AuthModalProps {
  isOpen: boolean;
  onClose?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const { login, register, showToast, isAuthenticated, setIsAuthModalOpen } = useApp();
  const [isLoginTab, setIsLoginTab] = useState(true);
  const [loading, setLoading] = useState(false);
  const [isWakingUp, setIsWakingUp] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Campos de formulario
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [nombreCompleto, setNombreCompleto] = useState('');
  const [nombreUsuario, setNombreUsuario] = useState('');

  // Precalentar (despertar) el servidor de Render sin generar 401 en /auth/me
  useEffect(() => {
    if (!isOpen) return;
    const baseUrl = apiClient.defaults.baseURL || '';
    const rootUrl = baseUrl.replace(/\/api\/?$/, '');
    if (rootUrl) {
      fetch(`${rootUrl}/api-docs/`, { mode: 'no-cors' }).catch(() => {});
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);
    setIsWakingUp(false);

    const wakeTimer = setTimeout(() => {
      setIsWakingUp(true);
    }, 4000);

    try {
      if (isLoginTab) {
        await login(correo.trim(), password);
        showToast('¡Sesión iniciada con éxito!');
      } else {
        await register({
          nombre_completo: nombreCompleto.trim(),
          nombre_usuario: nombreUsuario.trim() || correo.split('@')[0],
          correo: correo.trim(),
          password,
        });
        showToast('¡Cuenta creada exitosamente!');
      }
      if (onClose) onClose();
    } catch (err: any) {
      console.error('Error de autenticación:', err);
      const serverError = err.response?.data?.error || err.response?.data?.message;
      let msg = serverError;
      if (!msg) {
        if (err.code === 'ECONNABORTED') {
          msg = 'El servidor en Render tardó demasiado en responder (cold start). Por favor, intenta nuevamente ahora que está despertando.';
        } else {
          msg = 'No se pudo conectar con el servidor en Render. Verifica tu conexión o intenta nuevamente en unos segundos.';
        }
      }
      setErrorMessage(msg);
    } finally {
      clearTimeout(wakeTimer);
      setLoading(false);
      setIsWakingUp(false);
    }
  };

  const handleGuestMode = () => {
    setIsAuthModalOpen(false);
    showToast('Modo exploración activo. ¡Inicia sesión cuando quieras sincronizar!');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl w-full max-w-md border border-slate-200/90 shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="p-6 pb-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-br from-indigo-50/70 to-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-300">
              <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900 leading-tight">TaskFlow</h3>
              <p className="text-xs text-indigo-600 font-semibold flex items-center gap-1.5 mt-0.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>Conectado a Render API</span>
              </p>
            </div>
          </div>

          {isAuthenticated && (
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Tab Switcher: Iniciar Sesión vs Registro */}
        <div className="p-6 pb-0">
          <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-2xl border border-slate-200/70">
            <button
              type="button"
              onClick={() => {
                setIsLoginTab(true);
                setErrorMessage(null);
              }}
              className={`py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                isLoginTab ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Iniciar Sesión</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsLoginTab(false);
                setErrorMessage(null);
              }}
              className={`py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                !isLoginTab ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Registrarse</span>
            </button>
          </div>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Error Banner */}
          {errorMessage && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {!isLoginTab && (
            <>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">Nombre Completo</label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={nombreCompleto}
                    onChange={(e) => setNombreCompleto(e.target.value)}
                    placeholder="Ej: Camila Restrepo"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">Nombre de Usuario</label>
                <div className="relative">
                  <span className="text-slate-400 font-bold text-xs absolute left-3.5 top-1/2 -translate-y-1/2">@</span>
                  <input
                    type="text"
                    required
                    value={nombreUsuario}
                    onChange={(e) => setNombreUsuario(e.target.value)}
                    placeholder="camila"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3.5 py-2.5 text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1.5">Correo Electrónico</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="tu@correo.com"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1.5">Contraseña</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white text-xs sm:text-sm font-bold shadow-md shadow-indigo-300 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:bg-indigo-400 mt-2"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                <span>
                  {isWakingUp
                    ? 'Despertando servidor en Render (~30s)...'
                    : 'Conectando con Render...'}
                </span>
              </span>
            ) : (
              <>
                <span>{isLoginTab ? 'Iniciar Sesión' : 'Crear Mi Cuenta'}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

          {/* Opción de explorar en modo demo si aún no se tiene cuenta */}
          {!isAuthenticated && (
            <button
              type="button"
              onClick={handleGuestMode}
              className="w-full py-2.5 px-4 rounded-xl border border-dashed border-slate-300 text-slate-500 hover:text-slate-800 hover:bg-slate-50 text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
              <span>Explorar aplicación como invitado</span>
            </button>
          )}

          {/* Quick Notice */}
          <div className="pt-1 text-center">
            <span className="text-[11px] text-slate-400">
              API Documentada en:{' '}
              <a
                href="https://backend-tareas-fvnx.onrender.com/api-docs/"
                target="_blank"
                rel="noreferrer"
                className="text-indigo-600 hover:underline font-semibold"
              >
                Swagger UI
              </a>
            </span>
          </div>
        </form>
      </div>
    </div>
  );
};
