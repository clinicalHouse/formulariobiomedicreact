import { useEffect, useState, FormEvent } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Building2, MapPin } from 'lucide-react';
import { useAuth } from '../authContext/AuthContext';
import { getAdminSedeDetail, createAdminSede, updateAdminSede } from '../services/adminService';

export function AdminSedeFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { token } = useAuth();
  const isEdit = Boolean(id);

  const [nombre, setNombre] = useState('');
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isEdit) {
      async function loadSede() {
        try {
          const res = await getAdminSedeDetail(token, Number(id));
          setNombre(res.data.nombre_sede);
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Error al cargar sede');
        } finally {
          setLoading(false);
        }
      }
      loadSede();
    }
  }, [id, token, isEdit]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);

    try {
      if (isEdit) {
        await updateAdminSede(token, Number(id), nombre);
      } else {
        await createAdminSede(token, nombre);
      }
      navigate('/admin/sedes');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar sede');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="p-8 text-center text-slate-500">Cargando formulario de sede...</div>;

  return (
    <div className="max-w-2xl space-y-6">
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
        <section className="rounded-[32px] bg-white p-8 shadow-panel border border-slate-100">
           <div className="flex items-center gap-3 text-tide mb-8">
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
              <p className="text-[11px] text-slate-400 mt-2 px-1">
                Este nombre aparecerá en los listados de selección de formulario y reportes.
              </p>
           </div>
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
