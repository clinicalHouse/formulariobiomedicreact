import { useEffect, useState, FormEvent } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Building2, MapPin, Plus, Trash2, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../authContext/AuthContext';
import { 
  getAdminSedeDetail, 
  createAdminSede, 
  updateAdminSede, 
  getAdminAreas, 
  createArea 
} from '../services/adminService';

interface AreaItem {
  id: number;
  nombre_area: string;
}

export function AdminSedeFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { token } = useAuth();
  const isEdit = Boolean(id);

  const [nombre, setNombre] = useState('');
  const [allAreas, setAllAreas] = useState<AreaItem[]>([]);
  const [associatedAreas, setAssociatedAreas] = useState<AreaItem[]>([]);
  const [selectedAreaId, setSelectedAreaId] = useState('');
  const [newAreaName, setNewAreaName] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [creatingArea, setCreatingArea] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [areaError, setAreaError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        setLoading(true);
        const areasRes = await getAdminAreas(token);
        if (!active) return;
        setAllAreas(areasRes.data.items);

        if (isEdit) {
          const res = await getAdminSedeDetail(token, Number(id));
          if (!active) return;
          setNombre(res.data.nombre_sede);
          setAssociatedAreas(res.data.areas || []);
        }
        setError(null);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Error al cargar los datos');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadData();
    return () => { active = false; };
  }, [id, token, isEdit]);

  function handleAttachArea() {
    if (!selectedAreaId) return;
    const areaId = Number(selectedAreaId);
    
    if (associatedAreas.some(a => a.id === areaId)) {
      setAreaError('El área ya está asociada a esta sede.');
      return;
    }

    const areaObj = allAreas.find(a => a.id === areaId);
    if (areaObj) {
      setAssociatedAreas(current => [...current, areaObj]);
      setSelectedAreaId('');
      setAreaError(null);
    }
  }

  async function handleCreateAndIncludeArea(e: FormEvent) {
    e.preventDefault();
    const nameTrimmed = newAreaName.trim();
    if (!nameTrimmed) return;

    const existingMaster = allAreas.find(
      a => a.nombre_area.toLowerCase() === nameTrimmed.toLowerCase()
    );

    if (existingMaster) {
      if (associatedAreas.some(a => a.id === existingMaster.id)) {
        setAreaError('El área ya está asociada a esta sede.');
      } else {
        setAssociatedAreas(current => [...current, existingMaster]);
        setNewAreaName('');
        setAreaError(null);
      }
      return;
    }

    try {
      setCreatingArea(true);
      setAreaError(null);
      
      const res = await createArea(token, nameTrimmed);
      const newAreaObj: AreaItem = {
        id: res.data.id,
        nombre_area: res.data.nombre_area
      };

      setAllAreas(current => [...current, newAreaObj]);
      setAssociatedAreas(current => [...current, newAreaObj]);
      setNewAreaName('');
    } catch (err) {
      setAreaError(err instanceof Error ? err.message : 'Error al crear área.');
    } finally {
      setCreatingArea(false);
    }
  }

  function handleDetachArea(areaId: number) {
    setAssociatedAreas(current => current.filter(a => a.id !== areaId));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);

    const areaIds = associatedAreas.map(a => a.id);

    try {
      if (isEdit) {
        await updateAdminSede(token, Number(id), nombre, areaIds);
      } else {
        await createAdminSede(token, nombre, areaIds);
      }
      navigate('/admin/sedes');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar sede');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="p-8 text-center text-slate-500 font-medium">Cargando formulario de sede...</div>;

  const availableForSelect = allAreas.filter(
    area => !associatedAreas.some(a => a.id === area.id)
  );

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center gap-4">
        <button 
          onClick={() => navigate('/admin/sedes')}
          className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-slate-50 border border-slate-200"
        >
          <ArrowLeft size={16} /> Volver
        </button>
        <h2 className="font-display text-3xl text-ink">
          {isEdit ? 'Editar Sede' : 'Nueva Sede'}
        </h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="rounded-[32px] bg-white p-6 shadow-panel border border-slate-100 sm:p-8">
           <div className="flex items-center gap-3 text-tide mb-6">
              <div className="p-2 bg-tide/10 rounded-xl"><Building2 size={20} /></div>
              <h3 className="font-bold text-slate-800 tracking-tight">Identificación de Ubicación</h3>
           </div>
           
           <div className="space-y-1">
              <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1 mb-2">
                Nombre de la Sede
              </label>
              <div className="relative">
                <MapPin className="absolute left-4 top-4 text-slate-400" size={20} />
                <input
                  type="text"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  required
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-4 pl-12 pr-4 text-sm font-medium outline-none focus:border-tide focus:ring-4 focus:ring-tide/5 transition-all"
                  placeholder="ej: Clínica Central San Mateo"
                />
              </div>
           </div>
        </section>

        <section className="rounded-[32px] bg-white p-6 shadow-panel border border-slate-100 sm:p-8 space-y-6">
          <div className="flex items-center gap-3 text-tide">
            <div className="p-2 bg-tide/10 rounded-xl">
              <CheckCircle2 size={20} />
            </div>
            <h3 className="font-bold text-slate-800 tracking-tight">Áreas en esta Sede</h3>
          </div>

          <p className="text-sm text-slate-500">
            Define qué áreas biomédicas existen dentro de esta sede física. Solo estas áreas estarán disponibles para reportes de limpieza en esta ubicación.
          </p>

          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Áreas asociadas actualmente</h4>
            {associatedAreas.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-400">
                Ninguna área asociada a esta sede. Utiliza los controles de abajo para agregar áreas.
              </div>
            ) : (
              <div className="flex flex-wrap gap-2 p-1 border border-slate-100 rounded-2xl max-h-[200px] overflow-y-auto bg-slate-50/50 p-3">
                {associatedAreas.map((area) => (
                  <span 
                    key={area.id} 
                    className="inline-flex items-center gap-2 rounded-xl bg-white border border-slate-200/80 pl-3 pr-2 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-rose-200"
                  >
                    <span>{area.nombre_area}</span>
                    <button
                      type="button"
                      onClick={() => handleDetachArea(area.id)}
                      className="rounded-lg p-0.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                      title="Quitar área de esta sede"
                    >
                      <Trash2 size={13} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 pt-2 border-t border-slate-100">
            <div className="space-y-3">
              <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Adjuntar Área Existente
              </label>
              <div className="flex gap-2">
                <select
                  value={selectedAreaId}
                  onChange={(e) => setSelectedAreaId(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-medium outline-none focus:border-tide focus:bg-white transition"
                >
                  <option value="">-- Selecciona un área --</option>
                  {availableForSelect.map(a => (
                    <option key={a.id} value={a.id}>{a.nombre_area}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAttachArea}
                  disabled={!selectedAreaId}
                  className="inline-flex items-center justify-center rounded-xl bg-slate-800 hover:bg-tide px-4 text-xs font-bold text-white transition disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Adjuntar
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Crear e Incluir Nueva Área
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Nombre de nueva área (ej: Consultorio 3)"
                  value={newAreaName}
                  onChange={(e) => setNewAreaName(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-medium outline-none focus:border-tide focus:bg-white transition"
                />
                <button
                  type="button"
                  onClick={handleCreateAndIncludeArea}
                  disabled={creatingArea || !newAreaName.trim()}
                  className="inline-flex items-center justify-center rounded-xl bg-tide hover:bg-ink px-4 text-xs font-bold text-white transition disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {creatingArea ? 'Creando...' : 'Crear y Agregar'}
                </button>
              </div>
            </div>
          </div>

          {areaError && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-700 font-medium">
              <AlertCircle size={14} />
              <span>{areaError}</span>
            </div>
          )}
        </section>

        {error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 font-medium">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full flex items-center justify-center gap-2 rounded-2xl bg-tide px-6 py-4 text-sm font-bold text-white transition hover:bg-ink shadow-xl shadow-tide/20 disabled:opacity-50"
        >
          {saving ? 'Guardando...' : (
            <>
              <Save size={20} />
              <span>{isEdit ? 'Guardar Cambios' : 'Crear Sede'}</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}
