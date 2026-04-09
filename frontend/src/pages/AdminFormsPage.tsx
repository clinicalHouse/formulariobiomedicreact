import { useEffect, useState } from 'react';
import { ClipboardList, Eye } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../authContext/AuthContext';
import { getAdminForms } from '../services/adminFormsService';
import type { AdminFormItem } from '../types/adminForms';

export function AdminFormsPage() {
  const { token } = useAuth();
  const [estado, setEstado] = useState('');
  const [items, setItems] = useState<AdminFormItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadForms() {
      try {
        setLoading(true);
        const response = await getAdminForms(token, estado);
        if (!active) {
          return;
        }

        setItems(response.data.items);
        setError(null);
      } catch (requestError) {
        if (active) {
          setError(
            requestError instanceof Error ? requestError.message : 'No se pudo cargar el modulo de formularios.',
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadForms();

    return () => {
      active = false;
    };
  }, [estado, token]);

  return (
    <section className="space-y-6">
      <div className="rounded-[28px] bg-white/85 p-6 shadow-panel sm:p-8">
        <div className="inline-flex rounded-full bg-tide/10 p-3 text-tide">
          <ClipboardList size={22} />
        </div>
        <p className="mt-5 text-sm uppercase tracking-[0.35em] text-tide">Admin sistemas</p>
        <h2 className="mt-3 font-display text-4xl text-ink">Todos los formularios</h2>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
          Vista global del sistema con los ultimos formularios enviados y su estado de revision.
        </p>
      </div>

      <div className="rounded-[28px] bg-white/85 p-6 shadow-panel">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="text-xl font-semibold text-slate-900">Listado global</h3>
            <p className="mt-1 text-sm text-slate-500">Ultimos 100 registros del sistema.</p>
          </div>

          <select
            value={estado}
            onChange={(event) => setEstado(event.target.value)}
            className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-tide"
          >
            <option value="">Todos los estados</option>
            <option value="PENDIENTE">Pendientes</option>
            <option value="COMPLETADO">Completados</option>
          </select>
        </div>

        {loading ? <ModuleNotice tone="neutral" message="Cargando formularios..." /> : null}
        {error ? <ModuleNotice tone="error" message={error} /> : null}

        {!loading && !error ? (
          <div className="mt-6 overflow-x-auto">
            <table className="min-w-full border-separate border-spacing-y-3">
              <thead>
                <tr className="text-left text-xs uppercase tracking-[0.2em] text-slate-400">
                  <th className="px-4">Fecha y hora</th>
                  <th className="px-4">Usuario</th>
                  <th className="px-4">Area</th>
                  <th className="px-4">Turno</th>
                  <th className="px-4">Estado</th>
                  <th className="px-4 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="bg-slate-50 text-sm text-slate-700">
                    <td className="rounded-l-2xl px-4 py-4">{formatDate(item.created_at)}</td>
                    <td className="px-4 py-4 font-medium text-slate-900">{item.responsable}</td>
                    <td className="px-4 py-4">{item.area || 'Sin area'}</td>
                    <td className="px-4 py-4">{item.turno}</td>
                    <td className="rounded-r-2xl px-4 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          item.estado === 'PENDIENTE'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {item.estado}
                      </span>
                    </td>
                    <td className="rounded-r-2xl px-4 py-4 text-center">
                      <Link
                        to={`/admin/formularios/${item.id}`}
                        className="inline-flex items-center gap-2 rounded-xl bg-tide/10 px-3 py-2 text-xs font-semibold text-tide transition-colors hover:bg-tide/20"
                      >
                        <Eye size={14} />
                        <span>Ver</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {items.length === 0 ? <ModuleNotice tone="neutral" message="No hay formularios para mostrar." /> : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}

function ModuleNotice({ tone, message }: { tone: 'neutral' | 'error'; message: string }) {
  const classes =
    tone === 'error'
      ? 'border-rose-200 bg-rose-50 text-rose-700'
      : 'border-slate-200 bg-slate-50 text-slate-600';

  return <div className={`mt-4 rounded-2xl border px-4 py-4 text-sm ${classes}`}>{message}</div>;
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('es-CO', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}
