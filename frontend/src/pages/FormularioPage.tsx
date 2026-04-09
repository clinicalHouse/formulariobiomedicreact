import type { ReactNode } from 'react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import { useAuth } from '../authContext/AuthContext';
import { getFormularioMetadata, submitFormulario } from '../services/formularioService';
import type { Area, Responsable, Sede } from '../types/formulario';

export function FormularioPage() {
  const { token, user } = useAuth();
  const [sedes, setSedes] = useState<Sede[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [responsables, setResponsables] = useState<Responsable[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [sedeId, setSedeId] = useState('');
  const [fecha, setFecha] = useState(() => new Date().toISOString().slice(0, 10));
  const [responsableId, setResponsableId] = useState('');
  const [turno, setTurno] = useState<'AM' | 'PM'>('AM');
  const [selectedAreas, setSelectedAreas] = useState<number[]>([]);
  const [responsableQuery, setResponsableQuery] = useState('');

  useEffect(() => {
    let active = true;

    async function loadMetadata() {
      try {
        setLoading(true);
        const response = await getFormularioMetadata(token);
        if (!active) {
          return;
        }

        setSedes(response.data.sedes);
        setAreas(response.data.areas);
        setResponsables(response.data.usuarios);
        setError(null);
      } catch (requestError) {
        if (active) {
          setError(
            requestError instanceof Error ? requestError.message : 'No se pudo cargar el formulario.',
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadMetadata();
    return () => {
      active = false;
    };
  }, [token]);

  const filteredResponsables = useMemo(() => {
    const query = responsableQuery.trim().toLowerCase();
    if (!query) {
      return responsables.slice(0, 12);
    }

    return responsables
      .filter((responsable) => responsable.username.toLowerCase().includes(query))
      .slice(0, 12);
  }, [responsableQuery, responsables]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await submitFormulario(token, {
        fecha,
        responsable: Number(responsableId),
        sede_id: Number(sedeId),
        aseo_rutinario: turno,
        areas: selectedAreas,
      });

      setSuccess(response.message);
      setSelectedAreas([]);
      setResponsableId('');
      setResponsableQuery('');
      setTurno('AM');
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : 'No se pudo enviar el formulario.',
      );
    } finally {
      setSaving(false);
    }
  }

  function toggleArea(areaId: number) {
    setSelectedAreas((current) =>
      current.includes(areaId) ? current.filter((id) => id !== areaId) : [...current, areaId],
    );
  }

  return (
    <section className="space-y-6">
      <div className="rounded-[28px] bg-white/85 p-6 shadow-panel sm:p-8">
        <p className="text-sm uppercase tracking-[0.35em] text-tide">Operacion diaria</p>
        <h2 className="mt-3 font-display text-4xl text-ink">Formulario de limpieza y desinfeccion</h2>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
          Flujo para el personal operativo. Registra sede, responsable, areas y turno sobre la misma
          estructura que hoy alimenta el seguimiento administrativo.
        </p>
        <div className="mt-5 inline-flex rounded-full bg-slate-100 px-4 py-2 text-sm text-slate-600">
          Usuario activo: <span className="ml-2 font-semibold text-slate-800">{user?.username}</span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="rounded-[28px] bg-white/85 p-6 shadow-panel sm:p-8">
        {loading ? <Notice tone="neutral" message="Cargando sedes, areas y responsables..." /> : null}
        {error ? <Notice tone="error" message={error} /> : null}
        {success ? <Notice tone="success" message={success} /> : null}

        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Sede">
            <select
              value={sedeId}
              onChange={(event) => setSedeId(event.target.value)}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-tide"
              required
            >
              <option value="">Selecciona una sede</option>
              {sedes.map((sede) => (
                <option key={sede.id} value={sede.id}>
                  {sede.nombre_sede}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Fecha">
            <input
              type="date"
              value={fecha}
              onChange={(event) => setFecha(event.target.value)}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-tide"
              required
            />
          </Field>
        </div>

        <div className="mt-5">
          <Field label="Responsable">
            <input
              value={responsableQuery}
              onChange={(event) => {
                setResponsableQuery(event.target.value);
                setResponsableId('');
              }}
              placeholder="Escribe el nombre del responsable"
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-tide"
              required
            />
            <div className="mt-3 grid gap-2 rounded-2xl bg-slate-50 p-3">
              {filteredResponsables.map((responsable) => (
                <button
                  key={responsable.id}
                  type="button"
                  onClick={() => {
                    setResponsableId(String(responsable.id));
                    setResponsableQuery(responsable.username);
                  }}
                  className={`rounded-2xl px-4 py-3 text-left text-sm transition ${
                    responsableId === String(responsable.id)
                      ? 'bg-tide text-white'
                      : 'bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="block font-medium">{responsable.username}</span>
                  <span
                    className={`text-xs ${
                      responsableId === String(responsable.id) ? 'text-white/80' : 'text-slate-400'
                    }`}
                  >
                    {responsable.area || 'Sin area'}
                  </span>
                </button>
              ))}
            </div>
          </Field>
        </div>

        <div className="mt-5">
          <p className="mb-3 text-sm font-medium text-slate-700">Turno</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {(['AM', 'PM'] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setTurno(option)}
                className={`rounded-2xl px-5 py-4 text-sm font-semibold transition ${
                  turno === option ? 'bg-ink text-white' : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {option === 'AM' ? 'Manana (AM)' : 'Tarde (PM)'}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6">
          <p className="mb-3 text-sm font-medium text-slate-700">Areas a limpiar</p>
          <div className="grid gap-3 md:grid-cols-2">
            {areas.map((area) => {
              const selected = selectedAreas.includes(area.id);

              return (
                <button
                  key={area.id}
                  type="button"
                  onClick={() => toggleArea(area.id)}
                  className={`flex items-center justify-between rounded-2xl px-4 py-4 text-left text-sm transition ${
                    selected ? 'bg-tide text-white' : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="font-medium">{area.nombre_area}</span>
                  {selected ? <CheckCircle2 size={18} /> : null}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          disabled={loading || saving}
          className="mt-8 inline-flex items-center gap-2 rounded-2xl bg-ink px-6 py-4 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
        >
          <Send size={16} />
          {saving ? 'Enviando...' : 'Enviar formulario'}
        </button>
      </form>
    </section>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-slate-700">{label}</span>
      {children}
    </label>
  );
}

function Notice({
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

  return <div className={`mb-5 rounded-2xl border px-4 py-3 text-sm ${classes}`}>{message}</div>;
}
