import { useEffect, useState } from 'react';
import { Building2, Plus, Edit, Trash2, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../authContext/AuthContext';
import { getAdminSedes, deleteAdminSede } from '../services/adminService';

interface SedeItem {
  id: number;
  nombre_sede: string;
}

export function AdminSedesPage() {
  const { token } = useAuth();
  const [items, setItems] = useState<SedeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadSedes() {
    try {
      setLoading(true);
      const res = await getAdminSedes(token);
      setItems(res.data.items);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar sedes');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSedes();
  }, [token]);

  async function handleDelete(id: number, name: string) {
    if (!confirm(`¿Estás seguro de que deseas eliminar la sede "${name}"? Esta acción podría fallar si hay registros asociados.`)) {
      return;
    }

    try {
      await deleteAdminSede(token, id);
      await loadSedes();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error al eliminar sede');
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-[28px] bg-white p-6 shadow-panel sm:p-8">
        <div className="inline-flex rounded-full bg-tide/10 p-3 text-tide">
          <Building2 size={22} />
        </div>
        <p className="mt-5 text-sm uppercase tracking-[0.35em] text-tide">Maestros Globales</p>
        <h2 className="mt-3 font-display text-4xl text-ink">Gestión de Sedes</h2>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
          Administre las ubicaciones físicas (clínicas, centros médicos, oficinas) donde opera el sistema.
        </p>
        <div className="mt-6">
          <Link
            to="/admin/sedes/nuevo"
            className="inline-flex items-center gap-2 rounded-2xl bg-tide px-5 py-3 text-sm font-semibold text-white transition hover:bg-ink shadow-lg shadow-tide/20"
          >
            <Plus size={18} />
            <span>Crear Nueva Sede</span>
          </Link>
        </div>
      </div>

      <div className="rounded-[28px] bg-white p-6 shadow-panel">
        {loading ? (
          <div className="p-12 text-center text-slate-400">Cargando sedes...</div>
        ) : error ? (
          <div className="p-12 text-center text-rose-500 bg-rose-50 rounded-2xl border border-rose-100">{error}</div>
        ) : (
          <div className="overflow-x-auto">
             <table className="w-full border-separate border-spacing-y-3">
               <thead>
                 <tr className="text-left text-xs uppercase tracking-[0.2em] text-slate-400">
                    <th className="px-6 pb-2">ID</th>
                    <th className="px-6 pb-2">Nombre de Sede</th>
                    <th className="px-6 pb-2 text-right">Acciones</th>
                 </tr>
               </thead>
               <tbody>
                  {items.map((item) => (
                    <tr key={item.id} className="bg-slate-50 group hover:bg-slate-100 transition-colors">
                      <td className="px-6 py-5 rounded-l-2xl text-sm text-slate-400 font-mono">#{item.id}</td>
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-white rounded-lg text-slate-400 group-hover:text-tide transition-colors">
                             <MapPin size={16} />
                          </div>
                          <span className="font-bold text-slate-800">{item.nombre_sede}</span>
                        </div>
                      </td>
                      <td className="px-6 py-5 rounded-r-2xl text-right space-x-2">
                        <Link
                          to={`/admin/sedes/editar/${item.id}`}
                          className="inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-bold text-slate-600 shadow-sm border border-slate-200 hover:border-tide hover:text-tide transition-all"
                        >
                          <Edit size={14} /> Editar
                        </Link>
                        <button
                          onClick={() => handleDelete(item.id, item.nombre_sede)}
                          className="inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-bold text-rose-600 shadow-sm border border-slate-200 hover:bg-rose-50 hover:border-rose-200 transition-all"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
               </tbody>
             </table>
             {items.length === 0 && <div className="p-12 text-center text-slate-400 italic">No hay sedes registradas todavía.</div>}
          </div>
        )}
      </div>
    </div>
  );
}
