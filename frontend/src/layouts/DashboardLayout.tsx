import {
  Building2,
  ClipboardList,
  FileBarChart2,
  FilePenLine,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Users,
  UserPlus,
  ShieldCheck,
  MapPin,
  Map,
} from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../authContext/AuthContext';
import { isDashboardUser, isSystemUser } from '../types/auth';

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const canSeeDashboard = isDashboardUser(user);
  const isAdmin = isSystemUser(user);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[280px_1fr]">
      <aside className="border-b border-slate-200 bg-white/75 px-6 py-8 backdrop-blur lg:border-b-0 lg:border-r">
        <div className="rounded-3xl bg-ink p-6 text-white shadow-panel">
          <p className="text-sm uppercase tracking-[0.3em] text-blue-300">Clinical House</p>
          <h1 className="mt-3 font-display text-3xl">Plataforma Biomedica</h1>
          <p className="mt-3 text-sm text-slate-200">
            Migracion incremental del formulario operativo y del dashboard administrativo.
          </p>
        </div>

        <nav className="mt-8 space-y-2">
          {isAdmin ? (
            <NavLink
              to="/admin/dashboard"
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition ${
                  isActive ? 'bg-[#0057b4] text-white' : 'bg-white/70 text-slate-700 hover:bg-white'
                }`
              }
            >
              <ShieldCheck size={18} />
              Centro de Mando
            </NavLink>
          ) : null}

          {canSeeDashboard && !isAdmin ? (
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition ${
                  isActive ? 'bg-[#0057b4] text-white' : 'bg-white/70 text-slate-700 hover:bg-white'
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
                isActive ? 'bg-[#0057b4] text-white' : 'bg-white/70 text-slate-700 hover:bg-white'
              }`
            }
          >
            <FilePenLine size={18} />
            Formulario
          </NavLink>

          {canSeeDashboard ? (
            <NavLink
              to="/reset-clave"
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition ${
                  isActive ? 'bg-[#0057b4] text-white' : 'bg-white/70 text-slate-700 hover:bg-white'
                }`
              }
            >
              <KeyRound size={18} />
              Reset clave
            </NavLink>
          ) : null}

          {canSeeDashboard ? (
            <NavLink
              to="/admin/usuarios"
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition ${
                  isActive ? 'bg-[#0057b4] text-white' : 'bg-white/70 text-slate-700 hover:bg-white'
                }`
              }
            >
              <Users size={18} />
              Usuarios
            </NavLink>
          ) : null}

          {canSeeDashboard ? (
            <NavLink
              to="/informe"
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition ${
                  isActive ? 'bg-[#0057b4] text-white' : 'bg-white/70 text-slate-700 hover:bg-white'
                }`
              }
            >
              <FileBarChart2 size={18} />
              Informe
            </NavLink>
          ) : null}

          {canSeeDashboard ? (
            <NavLink
              to="/admin/usuarios/nuevo"
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition ${
                  isActive ? 'bg-[#0057b4] text-white' : 'bg-white/70 text-slate-700 hover:bg-white'
                }`
              }
            >
              <UserPlus size={18} />
              Crear Usuario
            </NavLink>
          ) : null}

          {isAdmin ? (
            <NavLink
              to="/admin/sedes"
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition ${
                  isActive ? 'bg-[#0057b4] text-white' : 'bg-white/70 text-slate-700 hover:bg-white'
                }`
              }
            >
              <MapPin size={18} />
              Sedes
            </NavLink>
          ) : null}

          {isAdmin ? (
            <NavLink
              to="/admin/areas"
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition ${
                  isActive ? 'bg-[#0057b4] text-white' : 'bg-white/70 text-slate-700 hover:bg-white'
                }`
              }
            >
              <Map size={18} />
              Areas
            </NavLink>
          ) : null}

          {isAdmin ? (
            <NavLink
              to="/admin/formularios"
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition ${
                  isActive ? 'bg-[#0057b4] text-white' : 'bg-white/70 text-slate-700 hover:bg-white'
                }`
              }
            >
              <ClipboardList size={18} />
              Formularios
            </NavLink>
          ) : null}
        </nav>

        <div className="mt-8 rounded-2xl border border-slate-200 bg-white/70 p-4">
          <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Sesion activa</p>
          <p className="mt-2 font-semibold text-slate-800">{user?.username}</p>
          <p className="text-sm text-slate-500">
            {isAdmin ? 'Sistemas / Admin total' : canSeeDashboard ? 'Supervisor' : 'Usuario operativo'}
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
