import { useEffect, useState } from 'react';
import { ClipboardList, Eye, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../authContext/AuthContext';
import { getAdminForms } from '../services/adminFormsService';
import type { AdminFormItem } from '../types/adminForms';

export function AdminFormsPage() {
  const { token } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  
  // Sincronizar estado con URL para que funcione como el sistema anterior
  const estado = searchParams.get('estado') || '';
  const page = parseInt(searchParams.get('page') || '1', 10);
  
  const [items, setItems] = useState<AdminFormItem[]>([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 15,
    pages: 1
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadForms() {
      try {
        setLoading(true);
        const response = await getAdminForms(token, estado, page);
        if (!active) return;

        setItems(response.data.items);
        setPagination(response.data.pagination);
        setError(null);
      } catch (requestError) {
        if (active) {
          setError(
            requestError instanceof Error ? requestError.message : 'No se pudo cargar el modulo de formularios.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadForms();
    return () => { active = false; };
  }, [estado, page, token]);

  const handleEstadoChange = (nuevoEstado: string) => {
    setSearchParams({ estado: nuevoEstado, page: '1' });
  };

  const handlePageChange = (newPage: number) => {
    setSearchParams({ estado, page: String(newPage) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <section className="space-y-6">
      <div className="rounded-[28px] bg-white/85 p-6 shadow-panel sm:p-8">
        <div className="inline-flex rounded-full bg-tide/10 p-3 text-tide">
          <ClipboardList size={22} />
        </div>
        <p className="mt-5 text-sm uppercase tracking-[0.35em] text-tide">Control Operativo</p>
        <h2 className="mt-3 font-display text-4xl text-ink">Gestión de Formularios</h2>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
          Auditoría de limpiezas realizadas. Filtra por estado y navega por los registros históricos.
        </p>
      </div>

      <div className="rounded-[28px] bg-white/85 p-6 shadow-panel">
        <div className="flex flex-col gap-6 ">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex gap-2">
              {[
                { label: 'Todos', value: '' },
                { label: 'Pendientes', value: 'PENDIENTE' },
                { label: 'Completados', value: 'COMPLETADO' }
              ].map((tab) => (
                <button
                  key={tab.value}
                  onClick={() => handleEstadoChange(tab.value)}
                  className={`rounded-xl px-4 py-2 text-sm font-bold transition-all ${
                    estado === tab.value
                      ? 'bg-ink text-white shadow-md'
                      : 'text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="text-xs font-medium text-slate-400 font-mono">
              TOTAL: {pagination.total} REGISTROS
            </div>
          </div>
        </div>

        {loading ? <ModuleNotice tone="neutral" message="Cargando registros..." /> : null}
        {error ? <ModuleNotice tone="error" message={error} /> : null}

        {!loading && !error ? (
          <div className="mt-6 overflow-x-auto">
            <table className="min-w-full border-separate border-spacing-y-3">
              <thead>
                <tr className="text-left text-xs uppercase tracking-[0.2em] text-slate-400">
                  <th className="px-4">Fecha / Hora</th>
                  <th className="px-4">Responsable</th>
                  <th className="px-4">Área</th>
                  <th className="px-4">Turno</th>
                  <th className="px-4">Estado</th>
                  <th className="px-4 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="bg-slate-50/50 text-sm text-slate-700 hover:bg-white transition-colors group">
                    <td className="rounded-l-2xl px-4 py-4">{formatDate(item.created_at)}</td>
                    <td className="px-4 py-4 font-bold text-slate-900">{item.responsable}</td>
                    <td className="px-4 py-4"><span className="text-xs bg-slate-100 px-2 py-1 rounded-lg">{item.area || 'N/A'}</span></td>
                    <td className="px-4 py-4 font-medium">{item.turno}</td>
                    <td className="px-4 py-4">
                      <span className={`rounded-xl px-3 py-1 text-[10px] font-black tracking-wider uppercase ${
                        item.estado === 'PENDIENTE'
                          ? 'bg-amber-100 text-amber-700 border border-amber-200'
                          : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                      }`}>
                        {item.estado}
                      </span>
                    </td>
                    <td className="rounded-r-2xl px-4 py-4 text-center">
                      <Link
                        to={`/admin/formularios/${item.id}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-all hover:bg-[#0057b4] hover:text-white"
                      >
                        <Eye size={16} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            
            {items.length === 0 && (
              <div className="py-20 text-center">
                <p className="text-slate-400 italic">No se encontraron registros para este filtro.</p>
              </div>
            )}

            {/* Paginación */}
            {pagination.pages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-2 border-t border-slate-100 pt-6">
                <button
                  disabled={page === 1}
                  onClick={() => handlePageChange(page - 1)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-30"
                >
                  <ChevronLeft size={18} />
                </button>
                
                {Array.from({ length: Math.min(5, pagination.pages) }, (_, i) => {
                  let pageNum = page;
                  if (page <= 3) pageNum = i + 1;
                  else if (page >= pagination.pages - 2) pageNum = pagination.pages - 4 + i;
                  else pageNum = page - 2 + i;

                  if (pageNum <= 0 || pageNum > pagination.pages) return null;

                  return (
                    <button
                      key={pageNum}
                      onClick={() => handlePageChange(pageNum)}
                      className={`flex h-10 w-10 items-center justify-center rounded-xl font-bold transition-all ${
                        page === pageNum
                          ? 'bg-[#0057b4] text-white shadow-lg'
                          : 'border border-slate-200 bg-white text-slate-700 hover:border-[#0057b4] hover:text-[#0057b4]'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}

                <button
                  disabled={page === pagination.pages}
                  onClick={() => handlePageChange(page + 1)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-30"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            )}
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
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('es-CO', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}
