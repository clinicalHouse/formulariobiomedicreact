import { FormEvent, useEffect, useState } from 'react';
import { CheckCircle2, Search, Send } from 'lucide-react';
import { getFormularioOptions, searchResponsables, submitFormulario } from '../services/formularioService';
import type { Area, ResponsableLookupItem, Sede } from '../types/formulario';
import logoCH from '../assets/images/logoCH.webp';

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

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
  const [responsableAllowedAreas, setResponsableAllowedAreas] = useState('');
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
      setResponsableAllowedAreas('');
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

  const [areaQuery, setAreaQuery] = useState('');

  // Filtrado de áreas basado en el responsable seleccionado y la sede seleccionada
  const allowedNames = responsableAllowedAreas
    ? responsableAllowedAreas.split(',').map((s) => normalizeText(s))
    : [];

  const selectedSedeObj = sedes.find((s) => s.id === Number(sedeId));
  const selectedSedeAreaIds = selectedSedeObj?.areas ?? [];
  const hasSedeAreaMapping = selectedSedeAreaIds.length > 0;

  const visibleAreas = areas.filter((a) => {
    // Si no hay responsable seleccionado, no mostramos áreas
    if (!responsableId) return false;
    // Si no hay sede seleccionada, no mostramos áreas
    // 1. Debe estar permitida para el responsable
    const isAllowedForResponsable = allowedNames.includes(normalizeText(a.nombre_area));

    // 2. Intersecta con sede solo si existe mapeo; si no, deja pasar áreas permitidas.
    const belongsToSede = !sedeId || !hasSedeAreaMapping || selectedSedeAreaIds.includes(a.id);

    return isAllowedForResponsable && belongsToSede;
  });

  const filteredAreas = visibleAreas.filter((a) =>
    normalizeText(a.nombre_area).includes(normalizeText(areaQuery)),
  );

  const allFilteredSelected =
    filteredAreas.length > 0 && filteredAreas.every((a) => selectedAreas.includes(a.id));

  function toggleAllFiltered() {
    if (allFilteredSelected) {
      const filteredIds = filteredAreas.map((a) => a.id);
      setSelectedAreas((current) => current.filter((id) => !filteredIds.includes(id)));
    } else {
      const newIds = [...new Set([...selectedAreas, ...filteredAreas.map((a) => a.id)])];
      setSelectedAreas(newIds);
    }
  }

  if (success) {
    return (
      <section className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center p-6 text-center">
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-blue-100 text-[#0057b4]">
          <CheckCircle2 size={48} />
        </div>
        <h2 className="mb-2 text-3xl font-bold text-slate-900">¡Reporte Enviado!</h2>
        <p className="mb-8 text-slate-600">
          La información de limpieza ha sido registrada correctamente.
        </p>
        <button
          onClick={() => window.location.reload()}
          className="w-full rounded-2xl bg-[#0057b4] px-6 py-4 font-bold text-white shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98]"
        >
          Nuevo Reporte
        </button>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-2xl px-4 py-8 sm:py-12 lg:py-20">
      <div className="mb-8 flex flex-col items-center text-center sm:mb-12">
        <div className="mb-6 flex h-28 w-28 items-center justify-center rounded-[32px] bg-white p-2 shadow-xl shadow-blue-900/5 sm:h-36 sm:w-36 sm:p-3">
          <img src={logoCH} alt="Clinical House" className="h-[85%] w-[85%] object-contain" />
        </div>
        <h1 className="mb-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
          Control de <span className="text-[#0057b4]">Limpieza</span>
        </h1>
        <p className="max-w-md text-base leading-relaxed text-slate-600 sm:text-lg">
          Registro diario de aseo y desinfección de áreas biomédicas.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-3xl bg-white/95 p-5 shadow-panel backdrop-blur-sm sm:rounded-[32px] sm:p-10">
        {loading ? <PublicNotice tone="neutral" message="Cargando opciones..." /> : null}
        {error ? <PublicNotice tone="error" message={error} /> : null}
        {success ? <PublicNotice tone="success" message={success} /> : null}

        <div className="grid gap-6 sm:grid-cols-2">
          {/* Sede Selection */}
          <label className="group block">
            <span className="mb-3 block text-xs font-bold uppercase tracking-wider text-slate-500 group-focus-within:text-tide transition-colors">
              Sede Hospitalaria
            </span>
            <select
              value={sedeId}
              onChange={(event) => {
                setSedeId(event.target.value);
                setSelectedAreas([]);
              }}
              className="w-full h-14 rounded-2xl border-2 border-slate-100 bg-slate-50/50 px-5 text-base font-medium text-slate-700 outline-none focus:border-[#0057b4] focus:bg-white transition-all appearance-none cursor-pointer sm:text-sm sm:h-16"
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

          {/* Date Picker */}
          <label className="group block">
            <span className="mb-3 block text-xs font-bold uppercase tracking-wider text-slate-500 group-focus-within:text-tide transition-colors">
              Fecha del Reporte
            </span>
            <input
              type="date"
              value={fecha}
              readOnly
              disabled
              className="w-full h-14 rounded-2xl border-2 border-slate-100 bg-slate-100/50 px-5 text-base font-bold text-slate-400 outline-none cursor-not-allowed transition-all sm:text-sm sm:h-16"
              required
            />
          </label>
        </div>

        {/* Responsable Search */}
        <div className="mt-8 relative z-50">
          <label className="group block">
            <span className="mb-3 block text-xs font-bold uppercase tracking-wider text-slate-500 group-focus-within:text-tide transition-colors">
              Responsable de la Limpieza
            </span>
            <div className="relative">
              <Search className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#0057b4] transition-colors" size={20} />
              <input
                value={responsableQuery}
                onChange={(event) => {
                  setResponsableQuery(event.target.value);
                  setResponsableId('');
                  setResponsableAllowedAreas('');
                }}
                placeholder="Busca por tu nombre o usuario..."
                className="w-full h-14 rounded-2xl border-2 border-slate-100 bg-slate-50/50 pl-14 pr-5 text-base font-medium text-slate-800 outline-none focus:border-[#0057b4] focus:bg-white transition-all sm:text-sm sm:h-16"
                required
              />
            </div>
          </label>

          {/* Search Results */}
          {(searching || (responsables.length > 0 && !responsableId)) && (
            <div className="absolute left-0 right-0 top-[90px] mt-2 overflow-hidden rounded-2xl border-2 border-[#0057b4]/20 bg-white shadow-2xl shadow-[#0057b4]/10 animate-in fade-in slide-in-from-top-2 duration-200">
              {searching ? (
                <div className="px-5 py-4 text-sm text-slate-400 italic">Buscando coincidencias...</div>
              ) : (
                <div className="max-h-48 overflow-y-auto divide-y divide-slate-50">
                  {responsables.map((responsable) => (
                    <button
                      key={responsable.id}
                      type="button"
                      onClick={() => {
                        setResponsableId(String(responsable.id));
                        setResponsableQuery(responsable.username);
                        setResponsableAllowedAreas(responsable.area); // Vital: guardamos las áreas permitidas
                        setResponsables([]);
                        setSelectedAreas([]); // Limpiar selección previa
                      }}
                      className="w-full px-5 py-4 text-left text-base font-bold text-slate-700 hover:bg-[#0057b4] hover:text-white transition-colors sm:text-sm group flex justify-between items-center"
                    >
                      <span>{responsable.username}</span>
                      <span className="text-xs font-normal text-slate-400 group-hover:text-blue-100 transition-colors bg-slate-100 group-hover:bg-blue-800/50 px-2 py-1 rounded-full">Verificado</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Turno Selection */}
        <div className="mt-10">
          <p className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-500">Turno de Ejecución</p>
          <div className="grid gap-4 grid-cols-2">
            {(['AM', 'PM'] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setTurno(option)}
                className={`flex h-14 items-center justify-center rounded-2xl border-2 text-sm font-bold transition-all active:scale-[0.98] sm:h-16 ${
                  turno === option 
                  ? 'border-[#0057b4] bg-[#0057b4] text-white shadow-lg shadow-blue-900/10' 
                  : 'border-slate-100 bg-slate-50/50 text-slate-600 hover:bg-slate-50 hover:border-slate-200'
                }`}
              >
                {option === 'AM' ? 'Mañana (AM)' : 'Tarde (PM)'}
              </button>
            ))}
          </div>
        </div>

        {/* Areas Checklist */}
        <div className="mt-10">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Áreas a Limpiar</p>
              <p className="text-sm text-slate-400 mt-1">Selecciona todos los espacios higienizados.</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  type="text"
                  placeholder="Filtrar áreas..."
                  value={areaQuery}
                  onChange={e => setAreaQuery(e.target.value)}
                  className="h-14 w-full rounded-2xl border-2 border-slate-100 bg-slate-50/50 pl-11 pr-4 text-base font-medium outline-none transition-all focus:border-[#0057b4] focus:bg-white sm:text-sm"
                />
              </div>
              <button
                type="button"
                onClick={toggleAllFiltered}
                className="h-14 whitespace-nowrap rounded-2xl bg-blue-50/80 px-6 text-sm font-bold text-[#0057b4] transition-colors hover:bg-blue-100 active:bg-blue-200"
              >
                {allFilteredSelected ? 'Quitar todos' : 'Marcar todos'}
              </button>
            </div>
          </div>

          <div key={responsableId || 'empty'} className="grid gap-3 sm:grid-cols-2 animate-in fade-in slide-in-from-top-2 duration-500 fill-mode-both">
            {responsableId ? (
              filteredAreas.length > 0 ? (
                filteredAreas.map((area) => {
                  const selected = selectedAreas.includes(area.id);

                  return (
                    <button
                      key={area.id}
                      type="button"
                      onClick={() => toggleArea(area.id)}
                      className={`group flex items-center justify-between rounded-2xl border-2 py-4 pl-5 pr-4 text-left transition-all duration-300 ${
                        selected 
                        ? 'border-[#0057b4] bg-[#0057b4] text-white shadow-lg shadow-blue-900/10 scale-[1.02]' 
                        : 'border-[#0057b4]/10 bg-blue-50/30 text-slate-700 hover:bg-blue-50 hover:border-[#0057b4]/30 hover:shadow-md'
                      }`}
                    >
                      <span className={`text-sm font-bold truncate pr-2 leading-snug transition-colors ${selected ? 'text-white' : 'text-[#0057b4] group-hover:text-ink'}`}>
                        {area.nombre_area}
                      </span>
                      <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-all duration-300 ${
                        selected ? 'bg-white border-transparent text-[#0057b4] shadow-sm scale-110' : 'border-[#0057b4]/20 bg-white group-hover:border-[#0057b4]/50'
                      }`}>
                        {selected ? <CheckCircle2 size={14} strokeWidth={3} /> : null}
                      </div>
                    </button>
                  );
                })
              ) : (
                <div className="col-span-full py-10 text-center text-sm text-slate-400 bg-slate-50/50 rounded-2xl border-2 border-dashed border-slate-100">
                  {!sedeId
                    ? 'Selecciona una sede para ver las áreas disponibles.'
                    : areaQuery
                      ? `No se encontraron áreas con "${areaQuery}"`
                      : hasSedeAreaMapping
                        ? 'No tienes áreas asignadas en el sistema.'
                        : 'La sede no tiene áreas asociadas todavía.'}
                </div>
              )
            ) : (
              <div className="col-span-full py-12 px-6 text-center bg-blue-50/50 rounded-3xl border-2 border-dashed border-blue-100/50 flex flex-col items-center gap-3">
                <div className="h-10 w-10 bg-blue-100 text-[#0057b4] rounded-full flex items-center justify-center">
                  <Search size={20} />
                </div>
                <p className="text-sm font-medium text-blue-700/80">
                  Por favor, selecciona primero al Responsable de la limpieza para ver las áreas asignadas.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Submit Section */}
        <div className="mt-12 flex flex-col items-center gap-5">
          <button
            type="submit"
            disabled={loading || saving || !responsableId || selectedAreas.length === 0}
            className="w-full h-16 sm:h-16 inline-flex items-center justify-center gap-3 rounded-2xl bg-ink px-10 text-base font-bold text-white transition-all hover:bg-slate-800 hover:scale-[1.01] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 shadow-xl shadow-ink/20"
          >
            {saving ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            ) : (
              <Send size={20} />
            )}
            {saving ? 'Procesando Envío...' : 'Firmar y Enviar Reporte'}
          </button>
          <p className="text-[10px] uppercase font-bold tracking-[0.2em] text-slate-400 opacity-80">Datos protegidos • Clinical House Biomedical</p>
        </div>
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
