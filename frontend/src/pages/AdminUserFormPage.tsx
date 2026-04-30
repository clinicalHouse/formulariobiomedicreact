import { useEffect, useState, FormEvent } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, User, Shield, Map, Key, UserPlus } from 'lucide-react';
import { useAuth } from '../authContext/AuthContext';
import { isSystemUser } from '../types/auth';
import { getAdminUserDetail, createAdminUser, updateAdminUser } from '../services/adminService';
import { getAdminAreas } from '../services/adminService';
import type { AdminUserItem, AreaItem } from '../types/admin';

export function AdminUserFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { token } = useAuth();
  const isEdit = Boolean(id);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rol, setRol] = useState('operativo');
  const [selectedAreas, setSelectedAreas] = useState<string[]>([]);
  const [allAreas, setAllAreas] = useState<AreaItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = isSystemUser(useAuth().user);
  const userAreas = useAuth().user?.area?.split(',').map(a => a.trim()).filter(Boolean) || [];

  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        setLoading(true);
        const areasRes = await getAdminAreas(token);
        if (!active) return;
        
        let availableAreas = areasRes.data.items;
        // Si es supervisor, filtrar áreas
        if (!isAdmin) {
          availableAreas = availableAreas.filter(a => userAreas.includes(a.nombre_area));
          setRol('operativo'); // Forzar rol operativo para supervisores
        }
        setAllAreas(availableAreas);

        if (isEdit) {
          const userRes = await getAdminUserDetail(token, Number(id));
          if (!active) return;
          setUsername(userRes.data.username);
          setRol(userRes.data.rol);
          const areasStr = userRes.data.area || '';
          setSelectedAreas(areasStr.split(',').map((a: string) => a.trim()).filter(Boolean));
        }
        setError(null);
      } catch (requestError) {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : 'Error al cargar datos del usuario.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadData();
    return () => { active = false; };
  }, [id, token, isEdit]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);

    const payload = {
      username,
      rol,
      area: selectedAreas.join(', '),
      ...(password ? { password } : {}),
    };

    try {
      if (isEdit) {
        await updateAdminUser(token, Number(id), payload);
      } else {
        await createAdminUser(token, payload);
      }
      navigate('/admin/usuarios');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Error al guardar usuario.');
    } finally {
      setSaving(false);
    }
  }

  function toggleArea(areaName: string) {
    setSelectedAreas(current => 
      current.includes(areaName) 
        ? current.filter(a => a !== areaName) 
        : [...current, areaName]
    );
  }

  if (loading) {
     return <div className="p-8 text-center text-slate-500 font-medium">Cargando formulario de usuario...</div>;
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center gap-4">
        <button 
          onClick={() => navigate('/admin/usuarios')}
          className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-slate-50"
        >
          <ArrowLeft size={16} /> Volver
        </button>
        <h2 className="font-display text-3xl text-ink">
          {isEdit ? 'Editar Usuario' : 'Crear Nuevo Usuario'}
        </h2>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-6 md:grid-cols-5">
        <div className="md:col-span-3 space-y-6">
          <section className="rounded-[28px] bg-white p-6 shadow-panel sm:p-8">
             <div className="flex items-center gap-3 text-tide mb-6">
                <User size={20} />
                <h3 className="font-semibold text-slate-800">Credenciales Básicas</h3>
             </div>
             
             <div className="space-y-5">
                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Nombre de Usuario
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-tide transition-all"
                    placeholder="ej: john.doe"
                  />
                </div>

                {rol !== 'operativo' ? (
                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                    {isEdit ? 'Nueva Contraseña (dejar vacío para mantener)' : 'Contraseña'}
                  </label>
                  <div className="relative">
                    <Key className="absolute left-4 top-3.5 text-slate-400" size={18} />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required={!isEdit}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none focus:border-tide transition-all"
                      placeholder="••••••••"
                    />
                  </div>
                </div>
                ) : (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3">
                  <p className="text-sm text-emerald-700 font-medium">
                    <span className="font-bold">ℹ Operativos no requieren contraseña.</span>{' '}
                    Este usuario solo llenará formularios usando su nombre.
                  </p>
                </div>
                )}

                {isAdmin && (
                  <div>
                    <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                      Rol en el Sistema
                    </label>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {[
                        { id: 'operativo', label: 'Operativo', desc: 'Solo llena formularios' },
                        { id: 'supervisor', label: 'Supervisor', desc: 'Dashboard y revisión' },
                        { id: 'admin', label: 'Admin', desc: 'Gestión total' }
                      ].map((role) => (
                         <button
                          key={role.id}
                          type="button"
                          onClick={() => setRol(role.id)}
                          className={`flex flex-col items-center justify-center p-4 rounded-2xl transition-all border-2 ${
                            rol === role.id 
                            ? 'bg-ink text-white border-ink shadow-lg' 
                            : 'bg-slate-50 text-slate-600 border-transparent hover:bg-slate-100'
                          }`}
                         >
                           <span className="text-sm font-bold capitalize">{role.label}</span>
                           <span className={`text-[10px] mt-1 ${rol === role.id ? 'text-white/70' : 'text-slate-400'}`}>
                             {role.desc}
                           </span>
                         </button>
                      ))}
                    </div>
                  </div>
                )}
             </div>
          </section>

          {error && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              {error}
            </div>
          )}
        </div>

        <div className="md:col-span-2 space-y-6">
          <section className="rounded-[28px] bg-white p-6 shadow-panel">
             <div className="flex items-center gap-3 text-tide mb-6">
                <Map size={20} />
                <h3 className="font-semibold text-slate-800">Asignación de Áreas</h3>
             </div>
             
             <div className="max-h-[400px] overflow-y-auto pr-2 space-y-2">
                {allAreas.map((area) => (
                  <button
                    key={area.id}
                    type="button"
                    onClick={() => toggleArea(area.nombre_area)}
                    className={`w-full flex items-center justify-between rounded-2xl px-4 py-3 text-left text-sm transition-all ${
                      selectedAreas.includes(area.nombre_area)
                        ? 'bg-tide/10 text-tide border border-tide/30'
                        : 'bg-slate-50 text-slate-600 border border-transparent hover:bg-slate-100'
                    }`}
                  >
                    <span>{area.nombre_area}</span>
                    {selectedAreas.includes(area.nombre_area) && <Shield size={14} />}
                  </button>
                ))}
             </div>
             
             <p className="mt-4 text-[10px] text-slate-400 italic">
               * El usuario podrá ver y gestionar formularios solo de las áreas seleccionadas.
             </p>
          </section>

          <button
            type="submit"
            disabled={saving}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-tide px-6 py-4 text-sm font-semibold text-white transition hover:bg-ink shadow-lg shadow-tide/20"
          >
            {saving ? (
              'Guardando...'
            ) : (
              <>
                {isEdit ? <Save size={18} /> : <UserPlus size={18} />}
                {isEdit ? 'Actualizar Usuario' : 'Crear Usuario'}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
