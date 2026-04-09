import { FormEvent, useEffect, useState } from 'react';
import { CheckCircle2, Search, Send } from 'lucide-react';
import { getFormularioOptions, searchResponsables, submitFormulario } from '../services/formularioService';
import type { Area, ResponsableLookupItem, Sede } from '../types/formulario';

export function FormularioPage() {
  const [sedes, setSedes] = useState<Sede[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [responsables, setResponsables] = useState<ResponsableLookupItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searching, setSearching] = useState(false);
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

    async function loadOptions() {
      try {
        setLoading(true);
        const response = await getFormularioOptions();
        if (!active) {
          return;
        }

        setSedes(response.data.sedes);
        setAreas(response.data.areas);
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

    void loadOptions();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function lookupResponsables() {
      if (responsableQuery.trim().length < 2) {
        setResponsables([]);
        return;
      }

      try {
        setSearching(true);
        const response = await searchResponsables(responsableQuery);
        if (active) {
          setResponsables(response.data.items);
        }
      } catch {
        if (active) {
          setResponsables([]);
        }
      } finally {
        if (active) {
          setSearching(false);
        }
      }
    }

    void lookupResponsables();

    return () => {
      active = false;
    };
  }, [responsableQuery]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await submitFormulario({
        fecha,
        responsable: Number(responsableId),
        sede_id: Number(sedeId),
        aseo_rutinario: turno,
        areas: selectedAreas,
      });

      setSuccess(response.message);
      setResponsableId('');
      setResponsableQuery('');
      setSelectedAreas([]);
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
    <section className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div className="rounded-[28px] bg-white/90 p-6 shadow-panel sm:p-8">
        <p className="text-sm uppercase tracking-[0.35em] text-tide">Formulario publico</p>
        <h1 className="mt-3 font-display text-4xl text-ink">Limpieza y desinfeccion</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
          Este flujo ya no requiere login como el formulario actual. La API publica solo expone sedes,
          areas y una busqueda limitada de responsables, sin tokens ni datos sensibles.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-[28px] bg-white/90 p-6 shadow-panel sm:p-8">
        {loading ? <PublicNotice tone="neutral" message="Cargando opciones del formulario..." /> : null}
        {error ? <PublicNotice tone="error" message={error} /> : null}
        {success ? <PublicNotice tone="success" message={success} /> : null}

        <div className="grid gap-5 md:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">Sede</span>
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
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">Fecha</span>
            <input
              type="date"
              value={fecha}
              onChange={(event) => setFecha(event.target.value)}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-tide"
              required
            />
          </label>
        </div>

        <div className="mt-5">
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">Buscar responsable</span>
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-3.5 text-slate-400" size={18} />
              <input
                value={responsableQuery}
                onChange={(event) => {
                  setResponsableQuery(event.target.value);
                  setResponsableId('');
                }}
                placeholder="Escribe al menos 2 letras"
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 outline-none focus:border-tide"
                required
              />
            </div>
          </label>

          <div className="mt-3 grid gap-2 rounded-2xl bg-slate-50 p-3">
            {searching ? (
              <div className="rounded-2xl bg-white px-4 py-3 text-sm text-slate-500">Buscando responsables...</div>
            ) : null}

            {!searching &&
              responsables.map((responsable) => (
                <button
                  key={responsable.id}
                  type="button"
                  onClick={() => {
                    setResponsableId(String(responsable.id));
                    setResponsableQuery(responsable.username);
                    setResponsables([]);
                  }}
                  className={`rounded-2xl px-4 py-3 text-left text-sm transition ${
                    responsableId === String(responsable.id)
                      ? 'bg-tide text-white'
                      : 'bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {responsable.username}
                </button>
              ))}
          </div>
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

function PublicNotice({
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
