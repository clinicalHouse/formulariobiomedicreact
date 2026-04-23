import { useCallback, useEffect, useState } from 'react';
import {
  FileBarChart2,
  Search,
  X,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Calendar,
  Filter,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../authContext/AuthContext';
import { getAdminReport } from '../services/adminReportService';
import type {
  ReportItem,
  ReportAreaOption,
  ReportPagination,
  ReportFilters,
} from '../types/adminForms';

export function InformePage() {
  const { token } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  // --- Estado de filtros desde la URL ---
  const urlFecha = searchParams.get('fecha') || '';
  const urlTurno = searchParams.get('turno') || '';
  const urlArea = searchParams.get('area') || '';
  const urlResponsable = searchParams.get('responsable') || '';
  const urlOrdenCol = (searchParams.get('orden_columna') || 'created_at') as 'fecha' | 'created_at';
  const urlOrdenDir = (searchParams.get('orden_direccion') || 'DESC') as 'ASC' | 'DESC';
  const urlPage = parseInt(searchParams.get('page') || '1', 10);

  // --- Estado de formulario local (antes de buscar) ---
  const [fecha, setFecha] = useState(urlFecha || new Date().toISOString().slice(0, 10));
  const [turno, setTurno] = useState(urlTurno);
  const [area, setArea] = useState(urlArea);
  const [responsable, setResponsable] = useState(urlResponsable);

  // --- Datos ---
  const [items, setItems] = useState<ReportItem[]>([]);
  const [pagination, setPagination] = useState<ReportPagination>({
    total: 0,
    page: 1,
    limit: 20,
    pages: 0,
  });
  const [areas, setAreas] = useState<ReportAreaOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  // --- Cargar datos ---
  const loadReport = useCallback(
    async (filters: ReportFilters) => {
      try {
        setLoading(true);
        setError(null);
        const response = await getAdminReport(token, filters);
        setItems(response.data.items);
        setPagination(response.data.pagination);
        if (response.data.areas.length > 0) {
          setAreas(response.data.areas);
        }
        setHasSearched(true);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error al cargar el informe.');
      } finally {
        setLoading(false);
      }
    },
    [token],
  );

  // Cargar áreas al montar (sin filtros de búsqueda) y auto-buscar si hay params en la URL
  useEffect(() => {
    // Cargar las áreas disponibles
    getAdminReport(token, { limit: 1 })
      .then((res) => setAreas(res.data.areas))
      .catch(() => {});

    // Si ya hay filtros en la URL, ejecutar búsqueda automática
    if (urlFecha || urlTurno || urlArea || urlResponsable) {
      setFecha(urlFecha || new Date().toISOString().slice(0, 10));
      setTurno(urlTurno);
      setArea(urlArea);
      setResponsable(urlResponsable);
      void loadReport({
        fecha: urlFecha || undefined,
        turno: urlTurno || undefined,
        area: urlArea || undefined,
        responsable: urlResponsable || undefined,
        orden_columna: urlOrdenCol,
        orden_direccion: urlOrdenDir,
        page: urlPage,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reaccionar a cambios de página y ordenamiento
  useEffect(() => {
    if (!hasSearched) return;
    void loadReport({
      fecha: urlFecha || undefined,
      turno: urlTurno || undefined,
      area: urlArea || undefined,
      responsable: urlResponsable || undefined,
      orden_columna: urlOrdenCol,
      orden_direccion: urlOrdenDir,
      page: urlPage,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlPage, urlOrdenCol, urlOrdenDir]);

  // --- Handlers ---
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const newParams: Record<string, string> = { page: '1' };
    if (fecha) newParams.fecha = fecha;
    if (turno) newParams.turno = turno;
    if (area) newParams.area = area;
    if (responsable) newParams.responsable = responsable;
    newParams.orden_columna = urlOrdenCol;
    newParams.orden_direccion = urlOrdenDir;
    setSearchParams(newParams);

    void loadReport({
      fecha: fecha || undefined,
      turno: turno || undefined,
      area: area || undefined,
      responsable: responsable || undefined,
      orden_columna: urlOrdenCol,
      orden_direccion: urlOrdenDir,
      page: 1,
    });
  };

  const handleClear = () => {
    setFecha(new Date().toISOString().slice(0, 10));
    setTurno('');
    setArea('');
    setResponsable('');
    setSearchParams({});
    setItems([]);
    setPagination({ total: 0, page: 1, limit: 20, pages: 0 });
    setHasSearched(false);
    setError(null);
  };

  const handleSort = (col: 'fecha' | 'created_at') => {
    const newDir = urlOrdenCol === col && urlOrdenDir === 'DESC' ? 'ASC' : 'DESC';
    const newParams: Record<string, string> = {};
    searchParams.forEach((v, k) => {
      newParams[k] = v;
    });
    newParams.orden_columna = col;
    newParams.orden_direccion = newDir;
    newParams.page = '1';
    setSearchParams(newParams);
  };

  const handlePageChange = (newPage: number) => {
    const newParams: Record<string, string> = {};
    searchParams.forEach((v, k) => {
      newParams[k] = v;
    });
    newParams.page = String(newPage);
    setSearchParams(newParams);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const SortIcon = ({ col }: { col: 'fecha' | 'created_at' }) => {
    if (urlOrdenCol !== col) return <ArrowUpDown size={12} className="ml-1 inline opacity-40" />;
    return urlOrdenDir === 'ASC' ? (
      <ArrowUp size={12} className="ml-1 inline text-[#0057b4]" />
    ) : (
      <ArrowDown size={12} className="ml-1 inline text-[#0057b4]" />
    );
  };

  return (
    <section className="space-y-6 pb-20">
      {/* Header */}
      <div className="rounded-[28px] bg-gradient-to-br from-[#0057b4] to-[#003d7e] p-8 text-white shadow-2xl sm:p-10">
        <div className="flex items-start gap-4">
          <div className="rounded-2xl bg-white/15 p-3 backdrop-blur-sm">
            <FileBarChart2 size={24} />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.35em] text-blue-200">
              Módulo de Consulta
            </p>
            <h2 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl text-white">
              Informe de Actividades
            </h2>
            <p className="mt-2 max-w-lg text-sm text-blue-100/70">
              Consulta, filtra y ordena los registros históricos de limpieza biomédica por fecha,
              turno, área y responsable.
            </p>
          </div>
        </div>
      </div>

      {/* Filtros */}
      <form
        onSubmit={handleSearch}
        className="rounded-[28px] bg-white/85 p-6 shadow-panel sm:p-8"
      >
        <div className="mb-5 flex items-center gap-2 text-sm font-bold uppercase tracking-[0.2em] text-slate-400">
          <Filter size={14} />
          Filtros de Búsqueda
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Fecha */}
          <div>
            <label
              htmlFor="report-fecha"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500"
            >
              Fecha
            </label>
            <div className="relative">
              <Calendar
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                id="report-fecha"
                type="date"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-9 pr-4 text-sm outline-none transition focus:border-[#0057b4] focus:ring-2 focus:ring-[#0057b4]/10"
              />
            </div>
          </div>

          {/* Turno */}
          <div>
            <label
              htmlFor="report-turno"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500"
            >
              Turno
            </label>
            <select
              id="report-turno"
              value={turno}
              onChange={(e) => setTurno(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-[#0057b4] focus:ring-2 focus:ring-[#0057b4]/10"
            >
              <option value="">Cualquier turno</option>
              <option value="AM">AM</option>
              <option value="PM">PM</option>
            </select>
          </div>

          {/* Área */}
          <div>
            <label
              htmlFor="report-area"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500"
            >
              Área
            </label>
            <select
              id="report-area"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-[#0057b4] focus:ring-2 focus:ring-[#0057b4]/10"
            >
              <option value="">Cualquier área</option>
              {areas.map((a) => (
                <option key={a.id} value={String(a.id)}>
                  {a.nombre}
                </option>
              ))}
            </select>
          </div>

          {/* Responsable */}
          <div>
            <label
              htmlFor="report-responsable"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500"
            >
              Responsable
            </label>
            <input
              id="report-responsable"
              type="text"
              value={responsable}
              onChange={(e) => setResponsable(e.target.value)}
              placeholder="Buscar por nombre..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition placeholder:text-slate-300 focus:border-[#0057b4] focus:ring-2 focus:ring-[#0057b4]/10"
            />
          </div>
        </div>

        {/* Botones */}
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0057b4] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-blue-900/20 transition hover:bg-[#004494] disabled:opacity-60"
          >
            <Search size={16} />
            {loading ? 'Buscando...' : 'Buscar'}
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
          >
            <X size={16} />
            Limpiar
          </button>
        </div>
      </form>

      {/* Resultados */}
      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      {hasSearched && !error && (
        <div className="rounded-[28px] bg-white/85 p-6 shadow-panel">
          {/* Header de resultados */}
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h3 className="text-lg font-semibold text-slate-900">Resultados</h3>
            <div className="flex items-center gap-3">
              <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600 font-mono">
                {pagination.total} registro{pagination.total !== 1 ? 's' : ''}
              </span>
              {pagination.pages > 1 && (
                <span className="text-xs text-slate-400">
                  Página {pagination.page} de {pagination.pages}
                </span>
              )}
            </div>
          </div>

          {loading ? (
            <div className="py-16 text-center text-sm text-slate-400">
              <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-[#0057b4]" />
              Cargando registros...
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-slate-400 italic">
                No se encontraron registros con los filtros aplicados.
              </p>
            </div>
          ) : (
            <>
              <div className="mt-4 overflow-x-auto">
                <table className="min-w-full border-separate border-spacing-y-2">
                  <thead>
                    <tr className="text-left text-xs uppercase tracking-[0.15em] text-slate-400">
                      <th className="px-4 py-2">
                        <button
                          type="button"
                          onClick={() => handleSort('fecha')}
                          className="inline-flex items-center gap-1 transition hover:text-[#0057b4]"
                        >
                          Fecha
                          <SortIcon col="fecha" />
                        </button>
                      </th>
                      <th className="px-4 py-2">Turno</th>
                      <th className="px-4 py-2">Área</th>
                      <th className="px-4 py-2">Responsable</th>
                      <th className="px-4 py-2">
                        <button
                          type="button"
                          onClick={() => handleSort('created_at')}
                          className="inline-flex items-center gap-1 transition hover:text-[#0057b4]"
                        >
                          Fecha de Realización
                          <SortIcon col="created_at" />
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, idx) => (
                      <tr
                        key={`${item.created_at}-${idx}`}
                        className="bg-slate-50/50 text-sm text-slate-700 transition-colors hover:bg-white"
                      >
                        <td className="rounded-l-2xl px-4 py-3.5 font-medium">{item.fecha}</td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`rounded-lg px-2.5 py-1 text-[10px] font-black tracking-wider ${
                              item.turno === 'AM'
                                ? 'bg-sky-100 text-sky-700'
                                : 'bg-violet-100 text-violet-700'
                            }`}
                          >
                            {item.turno}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="rounded-lg bg-slate-100 px-2 py-1 text-xs">
                            {item.area || 'N/A'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 font-bold text-slate-900">{item.responsable}</td>
                        <td className="rounded-r-2xl px-4 py-3.5 text-slate-500">
                          {formatDateTime(item.created_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Paginación */}
              {pagination.pages > 1 && (
                <div className="mt-6 flex items-center justify-center gap-2 border-t border-slate-100 pt-6">
                  <button
                    disabled={urlPage === 1}
                    onClick={() => handlePageChange(urlPage - 1)}
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-30"
                  >
                    <ChevronLeft size={18} />
                  </button>

                  {generatePageNumbers(urlPage, pagination.pages).map((pageNum) =>
                    pageNum === -1 ? (
                      <span key={`ellipsis-${pageNum}-${Math.random()}`} className="px-1 text-slate-300">
                        …
                      </span>
                    ) : (
                      <button
                        key={pageNum}
                        onClick={() => handlePageChange(pageNum)}
                        className={`flex h-10 w-10 items-center justify-center rounded-xl font-bold transition-all ${
                          urlPage === pageNum
                            ? 'bg-[#0057b4] text-white shadow-lg'
                            : 'border border-slate-200 bg-white text-slate-700 hover:border-[#0057b4] hover:text-[#0057b4]'
                        }`}
                      >
                        {pageNum}
                      </button>
                    ),
                  )}

                  <button
                    disabled={urlPage === pagination.pages}
                    onClick={() => handlePageChange(urlPage + 1)}
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-30"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Estado inicial */}
      {!hasSearched && !error && (
        <div className="rounded-[28px] border-2 border-dashed border-slate-200 bg-white/50 py-20 text-center">
          <FileBarChart2 size={40} className="mx-auto text-slate-300" />
          <p className="mt-4 text-sm font-medium text-slate-400">
            Utiliza los filtros de búsqueda para generar el informe.
          </p>
          <p className="mt-1 text-xs text-slate-300">
            Selecciona al menos una fecha para comenzar.
          </p>
        </div>
      )}
    </section>
  );
}

// --- Helpers ---

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('es-CO', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function generatePageNumbers(current: number, total: number): number[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

  const pages: number[] = [1];

  if (current > 3) pages.push(-1); // ellipsis

  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  for (let i = start; i <= end; i++) pages.push(i);

  if (current < total - 2) pages.push(-1); // ellipsis

  pages.push(total);

  return pages;
}
