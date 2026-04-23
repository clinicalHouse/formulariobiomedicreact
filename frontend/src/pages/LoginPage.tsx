import { FormEvent, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../authContext/AuthContext';
import { isDashboardUser } from '../types/auth';
import logoCH from '../assets/images/logoCH.webp';

export function LoginPage() {
  const { token, user, login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (token) {
    return <Navigate to={isDashboardUser(user) ? '/dashboard' : '/formulario'} replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await login(username, password);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'No se pudo iniciar sesión.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-[32px] bg-white/90 shadow-panel backdrop-blur lg:grid-cols-[1.1fr_0.9fr]">
        <section className="hidden bg-ink p-10 text-white lg:block">
          <div className="flex h-full flex-col justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.35em] text-blue-400">Migración controlada</p>
              <h1 className="mt-4 font-display text-5xl leading-tight">
                Dashboard unificado para supervisores y formulario ágil para el equipo operativo.
              </h1>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
              <p className="text-sm text-slate-300">
                El acceso decide automáticamente si el usuario entra al dashboard administrativo o al
                formulario operativo.
              </p>
            </div>
          </div>
        </section>

        <section className="p-6 sm:p-10">
          <div className="mx-auto max-w-md">
            <div className="mb-8 flex justify-center lg:justify-start">
              <div className="h-24 rounded-2xl bg-white p-2 shadow-sm border border-slate-100 flex items-center justify-center">
                <img src={logoCH} alt="Clinical House" className="h-20 w-20 object-contain" />
              </div>
            </div>

            <div className="inline-flex rounded-full bg-blue-50 p-3 text-blue-600">
              <ShieldCheck size={28} />
            </div>
            <h2 className="mt-6 font-display text-3xl text-ink">Ingresar</h2>
            <p className="mt-2 text-sm text-slate-500">
              Usa las credenciales actuales del sistema para entrar al flujo que te corresponde.
            </p>

            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700">Usuario</span>
                <input
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-blue-500 focus:bg-white"
                  placeholder="usuario"
                  required
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700">Contraseña</span>
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-blue-500 focus:bg-white"
                  placeholder="••••••••"
                  required
                />
              </label>

              {error ? (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                  {error}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-2xl bg-blue-600 px-5 py-4 font-bold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700 hover:scale-[1.01] active:scale-95 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loading ? 'Validando...' : 'Entrar al Sistema'}
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
