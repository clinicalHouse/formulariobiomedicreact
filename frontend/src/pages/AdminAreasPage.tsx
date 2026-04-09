import { FormEvent, useEffect, useState } from 'react';
import { Building2, Plus } from 'lucide-react';
import { useAuth } from '../authContext/AuthContext';
import { createArea, getAdminAreas } from '../services/adminService';
import type { AreaItem } from '../types/admin';

export function AdminAreasPage() {
  const { token } = useAuth();
  const [items, setItems] = useState<AreaItem[]>([]);
  const [nombreArea, setNombreArea] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadAreas() {
      try {
        setLoading(true);
        const response = await getAdminAreas(token);
        if (!active) {
          return;
        }

        setItems(response.data.items);
        setError(null);
      } catch (requestError) {
        if (active) {
          setError(
            requestError instanceof Error ? requestError.message : 'No se pudo cargar el modulo de areas.',
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadAreas();

    return () => {
      active = false;
    };
  }, [token]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await createArea(token, nombreArea);
      setItems((current) => [...current, response.data]);
      setSuccess(response.message);
      setNombreArea('');
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : 'No se pudo crear el area.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-6">
      <div className="rounded-[28px] bg-white/85 p-6 shadow-panel sm:p-8">
        <div className="inline-flex rounded-full bg-tide/10 p-3 text-tide">
          <Building2 size={22} />
        </div>
        <p className="mt-5 text-sm uppercase tracking-[0.35em] text-tide">Admin sistemas</p>
        <h2 className="mt-3 font-display text-4xl text-ink">Areas</h2>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
          Listado global de areas y formulario para crear nuevas, igual que el modulo administrativo actual.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-[28px] bg-white/85 p-6 shadow-panel">
          {loading ? <AreaNotice tone="neutral" message="Cargando areas..." /> : null}
          {error ? <AreaNotice tone="error" message={error} /> : null}

          {!loading && !error ? (
            <div className="overflow-x-auto">
              <table className="min-w-full border-separate border-spacing-y-3">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-[0.2em] text-slate-400">
                    <th className="px-4">ID</th>
                    <th className="px-4">Nombre area</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id} className="bg-slate-50 text-sm text-slate-700">
                      <td className="rounded-l-2xl px-4 py-4">{item.id}</td>
                      <td className="rounded-r-2xl px-4 py-4 font-medium text-slate-900">{item.nombre_area}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {items.length === 0 ? <AreaNotice tone="neutral" message="No hay areas registradas." /> : null}
            </div>
          ) : null}
        </div>

        <div className="rounded-[28px] bg-white/85 p-6 shadow-panel">
          <h3 className="text-xl font-semibold text-slate-900">Crear nueva area</h3>
          <p className="mt-2 text-sm text-slate-500">Modulo administrativo exclusivo para sistemas.</p>

          {success ? <AreaNotice tone="success" message={success} /> : null}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">Nombre del area</span>
              <input
                value={nombreArea}
                onChange={(event) => setNombreArea(event.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-tide"
                placeholder="Ej. Consultorio 8"
                required
              />
            </label>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
            >
              <Plus size={16} />
              {saving ? 'Guardando...' : 'Crear area'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

function AreaNotice({
  tone,
  message,
}: {
  tone: 'neutral' | 'error' | 'success';
  message: string;
}) {
  const classes =
    tone === 'error'
      ? 'border-rose-200 bg-rose-50 text-rose-700'
      : tone === 'success'
        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
        : 'border-slate-200 bg-slate-50 text-slate-600';

  return <div className={`mb-4 rounded-2xl border px-4 py-4 text-sm ${classes}`}>{message}</div>;
}
