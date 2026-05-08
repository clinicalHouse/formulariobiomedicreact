import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { ClipboardCheck, Clock3, Eye, ListFilter, Zap, X, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../authContext/AuthContext';
import { getDashboard } from '../services/dashboardService';
import { bulkReviewForms } from '../services/adminFormsService';
import { isLilianaPeralta } from '../types/auth';
import type { DashboardRow } from '../types/dashboard';
import logoCH from '../assets/images/logoCH.webp';

export function DashboardPage() {
  const { token, user } = useAuth();
  const [estado, setEstado] = useState('');
  const [rows, setRows] = useState<DashboardRow[]>([]);
  const [summary, setSummary] = useState({ pendientes: 0, completados: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Bulk review state
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkObservaciones, setBulkObservaciones] = useState('');
  const [bulkLoading, setBulkLoading] = useState(false);
  const [bulkResult, setBulkResult] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const canBulkReview = isLilianaPeralta(user);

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

  async function handleBulkReview() {
    if (bulkObservaciones.trim().length < 5) return;
    setBulkLoading(true);
    setBulkResult(null);

    try {
      const res = await bulkReviewForms(token, bulkObservaciones.trim());
      setBulkResult({ type: 'success', message: res.message });

      // Reload dashboard after a short delay
      setTimeout(async () => {
        try {
          const response = await getDashboard(token, estado);
          setRows(response.data.table.rows);
          setSummary(response.data.summary);
        } catch { /* ignore reload error */ }
      }, 800);
    } catch (err) {
      setBulkResult({
        type: 'error',
        message: err instanceof Error ? err.message : 'Error al procesar la aprobación masiva.',
      });
    } finally {
      setBulkLoading(false);
    }
  }

  function closeBulkModal() {
    if (bulkLoading) return;
    setShowBulkModal(false);
    setBulkObservaciones('');
    setBulkResult(null);
  }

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

          <div className="flex items-center gap-3 flex-wrap">
            {/* Botón Aprobación Masiva — Solo para LILIANA PERALTA */}
            {canBulkReview && summary.pendientes > 0 && (
              <button
                type="button"
                onClick={() => setShowBulkModal(true)}
                className="group relative inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-amber-500/25 transition-all duration-300 hover:shadow-xl hover:shadow-amber-500/40 hover:scale-[1.03] active:scale-[0.98]"
              >
                <Zap size={16} className="transition-transform group-hover:rotate-12" />
                Aprobar Todos los Pendientes
                <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-full bg-white/25 px-1.5 text-[10px] font-black tabular-nums">
                  {summary.pendientes}
                </span>
              </button>
            )}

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

      {/* ===== MODAL APROBACIÓN MASIVA ===== */}
      {showBulkModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={closeBulkModal}
        >
          {/* Overlay */}
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200" />

          {/* Modal Card */}
          <div
            className="relative w-full max-w-lg rounded-[28px] bg-white shadow-2xl animate-in fade-in slide-in-from-bottom-6 duration-300"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="rounded-t-[28px] bg-gradient-to-r from-amber-500 to-orange-500 p-6 text-white">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm">
                    <Zap size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold">Aprobación Masiva</h3>
                    <p className="text-sm text-white/80">
                      {summary.pendientes} formulario{summary.pendientes !== 1 ? 's' : ''} pendiente{summary.pendientes !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeBulkModal}
                  disabled={bulkLoading}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20 text-white transition hover:bg-white/30 disabled:opacity-50"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="p-6 space-y-5">
              {/* Warning info */}
              <div className="flex gap-3 rounded-2xl border border-amber-100 bg-amber-50 p-4">
                <AlertTriangle size={18} className="shrink-0 text-amber-600 mt-0.5" />
                <div className="text-sm text-amber-800 leading-relaxed">
                  <p className="font-bold">Esta acción es irreversible</p>
                  <p className="mt-1 text-amber-700">
                    Todos los <strong>{summary.pendientes}</strong> formularios pendientes de sus áreas asignadas serán marcados como <strong>COMPLETADO</strong> con su firma digital registrada.
                  </p>
                </div>
              </div>

              {/* Textarea */}
              {!bulkResult && (
                <>
                  <div>
                    <label
                      htmlFor="bulk-observaciones"
                      className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500"
                    >
                      Observación / Descripción Global <span className="text-rose-400">*</span>
                    </label>
                    <textarea
                      id="bulk-observaciones"
                      value={bulkObservaciones}
                      onChange={(e) => setBulkObservaciones(e.target.value)}
                      placeholder="Escriba la observación que se aplicará a todos los formularios pendientes..."
                      rows={4}
                      disabled={bulkLoading}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm outline-none transition-all focus:border-amber-400 focus:ring-2 focus:ring-amber-400/10 disabled:opacity-60 resize-none"
                    />
                    <p className="mt-1.5 text-[11px] text-slate-400">
                      Mínimo 5 caracteres. {bulkObservaciones.trim().length < 5 ? (
                        <span className="text-rose-400">({bulkObservaciones.trim().length}/5)</span>
                      ) : (
                        <span className="text-emerald-500">✓ Válido</span>
                      )}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleBulkReview}
                    disabled={bulkLoading || bulkObservaciones.trim().length < 5}
                    className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-4 text-sm font-bold text-white shadow-lg shadow-amber-500/25 transition-all hover:shadow-xl hover:shadow-amber-500/40 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-lg"
                  >
                    {bulkLoading ? (
                      <>
                        <Loader2 size={18} className="animate-spin" />
                        Procesando {summary.pendientes} registros...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 size={18} />
                        Confirmar Aprobación de {summary.pendientes} Pendientes
                      </>
                    )}
                  </button>
                </>
              )}

              {/* Result */}
              {bulkResult && (
                <div className={`rounded-2xl border p-5 ${
                  bulkResult.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50'
                    : 'border-rose-200 bg-rose-50'
                }`}>
                  <div className="flex items-start gap-3">
                    {bulkResult.type === 'success' ? (
                      <CheckCircle2 size={22} className="text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle size={22} className="text-rose-600 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className={`font-bold text-sm ${
                        bulkResult.type === 'success' ? 'text-emerald-900' : 'text-rose-900'
                      }`}>
                        {bulkResult.type === 'success' ? '¡Aprobación Exitosa!' : 'Error en la Aprobación'}
                      </p>
                      <p className={`mt-1 text-sm ${
                        bulkResult.type === 'success' ? 'text-emerald-700' : 'text-rose-700'
                      }`}>
                        {bulkResult.message}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={closeBulkModal}
                    className="mt-4 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
                  >
                    Cerrar
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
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
