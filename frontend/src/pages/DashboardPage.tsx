import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { ClipboardCheck, Clock3, Eye, ListFilter } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../authContext/AuthContext';
import { getDashboard } from '../services/dashboardService';
import type { DashboardRow } from '../types/dashboard';
import logoCH from '../assets/images/logoCH.webp';

export function DashboardPage() {
  const { token, user } = useAuth();
  const [estado, setEstado] = useState('');
  const [rows, setRows] = useState<DashboardRow[]>([]);
  const [summary, setSummary] = useState({ pendientes: 0, completados: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        setLoading(true);
        const response = await getDashboard(token, estado);
        if (!active) {
          return;
        }

        setRows(response.data.table.rows);
        setSummary(response.data.summary);
        setError(null);
      } catch (requestError) {
        if (active) {
          setError(
            requestError instanceof Error ? requestError.message : 'No se pudo cargar el dashboard.',
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadDashboard();

    return () => {
      active = false;
    };
  }, [estado, token]);

  return (
    <section className="space-y-6 pb-20">
      <div className="flex items-center justify-between gap-4">
        <div className="flex h-12 items-center justify-center rounded-xl bg-white p-2 shadow-md sm:h-14">
          <img src={logoCH} alt="Clinical House" className="h-full object-contain" />
        </div>
        <div className="flex items-center gap-3 rounded-2xl bg-white px-4 py-2 shadow-sm">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0057b4] text-[10px] font-bold text-white uppercase">
            {user?.username.slice(0, 2)}
          </div>
          <div className="hidden flex-col sm:flex">
            <span className="text-xs font-bold text-slate-900">{user?.username}</span>
            <span className="text-[10px] lowercase text-slate-500">{user?.rol}</span>
          </div>
        </div>
      </div>

      <div className="rounded-[32px] bg-gradient-to-br from-[#0057b4] to-[#003d7e] p-8 text-white shadow-2xl sm:p-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl text-white">Dashboard Central</h2>
            <p className="max-w-md text-blue-100/80">
              Control y auditoría de limpieza biomédica en tiempo real.
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <MetricCard icon={<Clock3 size={18} />} label="Pendientes" value={summary.pendientes} accent="amber" />
        <MetricCard icon={<ClipboardCheck size={18} />} label="Completados" value={summary.completados} accent="emerald" />
        <MetricCard icon={<ListFilter size={18} />} label="Total" value={summary.total} accent="slate" />
      </div>

      <div className="rounded-[28px] bg-white/85 p-6 shadow-panel">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="text-xl font-semibold text-slate-900">Revisiones de formularios</h3>
            <p className="mt-1 text-sm text-slate-500">Filtra por estado y sigue la operacion diaria.</p>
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

        {loading ? <PanelNotice tone="neutral" message="Cargando dashboard..." /> : null}
        {error ? <PanelNotice tone="error" message={error} /> : null}

        {!loading && !error ? (
          <div className="mt-6 overflow-x-auto">
            <table className="min-w-full border-separate border-spacing-y-3">
              <thead>
                <tr className="text-left text-xs uppercase tracking-[0.2em] text-slate-400">
                  <th className="px-4">Fecha</th>
                  <th className="px-4">Responsable</th>
                  <th className="px-4">Area</th>
                  <th className="px-4">Sede</th>
                  <th className="px-4">Turno</th>
                  <th className="px-4">Estado</th>
                  <th className="px-4 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="bg-slate-50 text-sm text-slate-700">
                    <td className="rounded-l-2xl px-4 py-4">{formatDate(row.created_at)}</td>
                    <td className="px-4 py-4 font-medium text-slate-900">{row.responsable}</td>
                    <td className="px-4 py-4">{row.area || 'Sin area'}</td>
                    <td className="px-4 py-4">{row.sede || 'Sin sede'}</td>
                    <td className="px-4 py-4">{row.turno}</td>
                    <td className="px-4 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          row.estado === 'PENDIENTE'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {row.estado}
                      </span>
                    </td>
                    <td className="rounded-r-2xl px-4 py-4 text-center">
                      <Link
                        to={`/admin/formularios/${row.id}`}
                        className="inline-flex items-center gap-2 rounded-xl bg-blue-50 px-3 py-2 text-xs font-semibold text-[#0057b4] transition-colors hover:bg-blue-100"
                      >
                        <Eye size={14} />
                        <span>Ver</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 ? <PanelNotice tone="neutral" message="No hay registros para mostrar con ese filtro." /> : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}

function MetricCard({
  icon,
  label,
  value,
  accent,
}: {
  icon: ReactNode;
  label: string;
  value: number;
  accent: 'amber' | 'emerald' | 'slate';
}) {
  const accentClasses =
    accent === 'amber'
      ? 'bg-amber-50 text-amber-700'
      : accent === 'emerald'
        ? 'bg-emerald-50 text-emerald-700'
        : 'bg-slate-100 text-slate-700';

  return (
    <article className="rounded-[28px] bg-white/85 p-6 shadow-panel">
      <div className={`inline-flex rounded-full p-3 ${accentClasses}`}>{icon}</div>
      <p className="mt-4 text-sm uppercase tracking-[0.2em] text-slate-400">{label}</p>
      <p className="mt-2 text-4xl font-semibold text-slate-900">{value}</p>
    </article>
  );
}

function PanelNotice({ tone, message }: { tone: 'neutral' | 'error'; message: string }) {
  const classes =
    tone === 'error'
      ? 'border-rose-200 bg-rose-50 text-rose-700'
      : 'border-slate-200 bg-slate-50 text-slate-500';

  return <div className={`mt-6 rounded-2xl border px-4 py-6 text-sm ${classes}`}>{message}</div>;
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
