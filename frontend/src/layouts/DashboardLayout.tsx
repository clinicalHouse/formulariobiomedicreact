import { ClipboardList, FilePenLine, LayoutDashboard, LogOut } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../authContext/AuthContext';
import { isDashboardUser } from '../types/auth';

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const canSeeDashboard = isDashboardUser(user);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[280px_1fr]">
      <aside className="border-b border-slate-200 bg-white/75 px-6 py-8 backdrop-blur lg:border-b-0 lg:border-r">
        <div className="rounded-3xl bg-ink p-6 text-white shadow-panel">
          <p className="text-sm uppercase tracking-[0.3em] text-teal-200">Clinical House</p>
          <h1 className="mt-3 font-display text-3xl">Plataforma Biomedica</h1>
          <p className="mt-3 text-sm text-slate-200">
            Migracion incremental del formulario operativo y del dashboard administrativo.
          </p>
        </div>

        <nav className="mt-8 space-y-2">
          {canSeeDashboard ? (
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition ${
                  isActive ? 'bg-tide text-white' : 'bg-white/70 text-slate-700 hover:bg-white'
                }`
              }
            >
              <LayoutDashboard size={18} />
              Dashboard
            </NavLink>
          ) : null}

          <NavLink
            to="/formulario"
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition ${
                isActive ? 'bg-tide text-white' : 'bg-white/70 text-slate-700 hover:bg-white'
              }`
            }
          >
            <FilePenLine size={18} />
            Formulario
          </NavLink>

          {canSeeDashboard ? (
            <div className="flex items-center gap-3 rounded-2xl bg-white/50 px-4 py-3 text-sm text-slate-400">
              <ClipboardList size={18} />
              Gestion de usuarios proximamente
            </div>
          ) : null}
        </nav>

        <div className="mt-8 rounded-2xl border border-slate-200 bg-white/70 p-4">
          <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Sesion activa</p>
          <p className="mt-2 font-semibold text-slate-800">{user?.username}</p>
          <p className="text-sm text-slate-500">
            {canSeeDashboard ? 'Supervisor / Sistemas' : 'Usuario operativo'}
          </p>
          <button
            type="button"
            onClick={logout}
            className="mt-4 inline-flex items-center gap-2 rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-coral hover:text-coral"
          >
            <LogOut size={16} />
            Cerrar sesion
          </button>
        </div>
      </aside>

      <main className="px-4 py-6 sm:px-8 lg:px-12">
        <Outlet />
      </main>
    </div>
  );
}
