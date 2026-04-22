import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { Boxes, CalendarClock, Hospital, Tag } from 'lucide-react';
import { useAuth } from '../../../authContext/AuthContext';
import { getInventario } from '../services/inventarioService';
import type { InventarioItem } from '../../../types/inventario';

export function InventarioPage() {
  const { token } = useAuth();
  const [items, setItems] = useState<InventarioItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadInventario() {
      try {
        setLoading(true);
        const response = await getInventario(token);
        if (active) {
          setItems(response.data.items);
          setError(null);
        }
      } catch (requestError) {
        if (active) {
          setError(
            requestError instanceof Error ? requestError.message : 'No se pudo cargar el inventario.',
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadInventario();

    return () => {
      active = false;
    };
  }, [token]);

  return (
    <section>
      <div className="rounded-[28px] bg-white/80 p-6 shadow-panel backdrop-blur sm:p-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.35em] text-tide">Sprint 1</p>
            <h2 className="mt-3 font-display text-4xl text-ink">Inventario biomédico</h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">
              Primer módulo migrado a React. Consume la API versionada y deja lista la base para
              filtros, creación y edición incremental.
            </p>
          </div>

          <div className="rounded-3xl bg-ink px-5 py-4 text-white">
            <p className="text-xs uppercase tracking-[0.25em] text-blue-300">Registros visibles</p>
            <p className="mt-2 text-3xl font-semibold">{items.length}</p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="mt-6 rounded-[28px] bg-white/70 p-10 text-center text-slate-500 shadow-panel">
          Cargando inventario...
        </div>
      ) : null}

      {error ? (
        <div className="mt-6 rounded-[28px] border border-rose-200 bg-rose-50 p-6 text-rose-700 shadow-panel">
          {error}
        </div>
      ) : null}

      {!loading && !error ? (
        <div className="mt-6 grid gap-5 xl:grid-cols-2">
          {items.map((item) => (
            <article key={item.id} className="relative rounded-[24px] bg-white/85 p-4 shadow-panel sm:rounded-[28px] sm:p-6">
              <div className="flex flex-col items-start gap-3 sm:flex-row sm:justify-between sm:gap-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Equipo #{item.id}</p>
                  <h3 className="mt-1 text-lg font-bold leading-tight text-slate-900 sm:text-xl">
                    {item.nombre_equipo || 'Equipo sin nombre'}
                  </h3>
                </div>
                <span className="inline-flex items-center rounded-full bg-tide/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-tide">
                  {item.periodicidad_mantenimiento || 'Sin periodicidad'}
                </span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2 sm:gap-3">
                <InfoRow icon={<Tag size={16} strokeWidth={2.5} />} label="Marca" value={item.marca} />
                <InfoRow icon={<Boxes size={16} strokeWidth={2.5} />} label="Modelo" value={item.modelo} />
                <InfoRow icon={<Hospital size={16} strokeWidth={2.5} />} label="Área" value={item.area_nombre} className="col-span-2 sm:col-span-1" />
                <InfoRow icon={<CalendarClock size={16} strokeWidth={2.5} />} label="Ingreso" value={item.fecha_ingreso} className="col-span-2 sm:col-span-1" />
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-xs font-medium text-slate-500">
                <span className="flex items-center gap-2">
                  <span className="block h-1.5 w-1.5 rounded-full bg-slate-300"></span>
                  Serie: <strong className="text-slate-700">{item.serie || 'No registrada'}</strong>
                </span>
              </div>
            </article>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function InfoRow({
  icon,
  label,
  value,
  className = '',
}: {
  icon: ReactNode;
  label: string;
  value?: string | number;
  className?: string;
}) {
  return (
    <div className={`flex items-center gap-2 sm:gap-3 rounded-2xl bg-slate-50 px-3 py-2 sm:px-4 sm:py-3 ${className}`}>
      <div className="text-tide">{icon}</div>
      <div className="min-w-0">
        <p className="text-[10px] uppercase tracking-[0.2em] text-slate-400 sm:text-xs">{label}</p>
        <p className="mt-1 truncate text-xs font-medium text-slate-700 sm:text-sm">{value || 'Sin dato'}</p>
      </div>
    </div>
  );
}
