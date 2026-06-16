import { useEffect, useState } from 'react';
import { Edit, Trash2, UserPlus, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../authContext/AuthContext';
import { getAdminUsers, deleteAdminUser } from '../services/adminService';
import type { AdminUserItem } from '../types/admin';

export function AdminUsersPage() {
  const { token } = useAuth();
  const [items, setItems] = useState<AdminUserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        setLoading(true);
        const response = await getAdminUsers(token);
        if (!active) return;
        setItems(response.data.items);
        setError(null);
      } catch (requestError) {
        if (active) {
          setError(
            requestError instanceof Error ? requestError.message : 'No se pudo cargar el modulo de usuarios.',
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => { active = false; };
  }, [token]);

  async function handleDelete(userId: number, username: string) {
    if (!confirm(`¿Estás seguro de que quieres eliminar al usuario "${username}"?\n\nEsta acción no se puede deshacer.`)) {
      return;
    }

    try {
      setDeletingId(userId);
      await deleteAdminUser(token, userId);
      setItems(current => current.filter(item => item.id !== userId));
    } catch (requestError) {
      alert(requestError instanceof Error ? requestError.message : 'Error al eliminar el usuario.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="space-y-6">
      <div className="rounded-[28px] bg-white/85 p-6 shadow-panel sm:p-8">
        <div className="inline-flex rounded-full bg-tide/10 p-3 text-tide">
          <Users size={22} />
        </div>
        <p className="mt-5 text-sm uppercase tracking-[0.35em] text-tide">Admin sistemas</p>
        <h2 className="mt-3 font-display text-4xl text-ink">Gestion de usuarios</h2>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
          Vista global de usuarios, roles y areas, equivalente al modulo exclusivo de sistemas en el legacy.
        </p>
        <div className="mt-6">
          <Link
            to="/admin/usuarios/nuevo"
            className="inline-flex items-center gap-2 rounded-2xl bg-tide px-5 py-3 text-sm font-semibold text-white transition hover:bg-ink shadow-lg shadow-tide/20"
          >
            <UserPlus size={18} />
            <span>Crear Nuevo Usuario</span>
          </Link>
        </div>
      </div>

      <div className="rounded-[28px] bg-white/85 p-6 shadow-panel">
        {loading ? <AdminNotice tone="neutral" message="Cargando usuarios..." /> : null}
        {error ? <AdminNotice tone="error" message={error} /> : null}

        {!loading && !error ? (
          <div className="overflow-x-auto">
              <>
                {/* Mobile View: Cards */}
                <div className="grid gap-4 sm:hidden">
                  {items.map((item) => (
                    <article key={item.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-4 shadow-sm">
                      <div className="flex items-center justify-between border-b border-slate-200/60 pb-3">
                        <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400">ID: {item.id}</span>
                        <span className="rounded-full bg-slate-200 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-700">
                          {item.rol}
                        </span>
                      </div>
                      <div className="py-3">
                        <h4 className="text-lg font-bold text-slate-900 leading-tight">{item.username}</h4>
                        <p className="mt-1 text-sm text-slate-500">Áreas: <span className="font-medium text-slate-700">{item.area || 'Sin areas'}</span></p>
                        <p className="mt-1 text-sm text-slate-500">Sedes: <span className="font-medium text-slate-700">{item.sede || 'Sin sedes'}</span></p>
                      </div>
                      <div className="pt-2 flex gap-2">
                        <Link
                          to={`/admin/usuarios/editar/${item.id}`}
                          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-200 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-300 active:bg-slate-400"
                        >
                          <Edit size={16} />
                          <span>Editar</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id, item.username)}
                          disabled={deletingId === item.id}
                          className="flex items-center justify-center gap-2 rounded-xl bg-rose-100 px-4 py-3 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-200 active:bg-rose-300 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <Trash2 size={16} />
                          {deletingId === item.id ? '...' : 'Borrar'}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>

                {/* Desktop View: Table */}
                <table className="hidden min-w-full border-separate border-spacing-y-3 sm:table">
                  <thead>
                    <tr className="text-left text-xs uppercase tracking-[0.2em] text-slate-400">
                      <th className="px-4">ID</th>
                      <th className="px-4">Usuario</th>
                      <th className="px-4">Rol</th>
                      <th className="px-4">Areas</th>
                      <th className="px-4">Sedes</th>
                      <th className="px-4 text-center">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item.id} className="bg-slate-50 text-sm text-slate-700">
                        <td className="rounded-l-2xl px-4 py-4">{item.id}</td>
                        <td className="px-4 py-4 font-medium text-slate-900">{item.username}</td>
                        <td className="px-4 py-4">{item.rol}</td>
                        <td className="px-4 py-4">{item.area || 'Sin areas'}</td>
                        <td className="px-4 py-4">{item.sede || 'Sin sedes'}</td>
                        <td className="rounded-r-2xl px-4 py-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <Link
                              to={`/admin/usuarios/editar/${item.id}`}
                              className="inline-flex items-center gap-2 rounded-xl bg-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-300"
                            >
                              <Edit size={14} />
                              <span>Editar</span>
                            </Link>
                            <button
                              type="button"
                              onClick={() => handleDelete(item.id, item.username)}
                              disabled={deletingId === item.id}
                              className="inline-flex items-center gap-2 rounded-xl bg-rose-100 px-3 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-200 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <Trash2 size={14} />
                              {deletingId === item.id ? '...' : 'Borrar'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            {items.length === 0 ? <AdminNotice tone="neutral" message="No hay usuarios para mostrar." /> : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}

function AdminNotice({ tone, message }: { tone: 'neutral' | 'error'; message: string }) {
  const classes =
    tone === 'error'
      ? 'border-rose-200 bg-rose-50 text-rose-700'
      : 'border-slate-200 bg-slate-50 text-slate-600';

  return <div className={`rounded-2xl border px-4 py-4 text-sm ${classes}`}>{message}</div>;
}
