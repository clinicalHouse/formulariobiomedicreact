import { useEffect, useState, FormEvent } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, User, Shield, Map, Key, UserPlus, Building2, Check } from 'lucide-react';
import { useAuth } from '../authContext/AuthContext';
import { isSystemUser } from '../types/auth';
import { getAdminUserDetail, createAdminUser, updateAdminUser, getAdminAreas, getAdminSedes } from '../services/adminService';
import type { AdminUserItem, AreaItem } from '../types/admin';

type SedeItem = { id: number; nombre_sede: string };

export function AdminUserFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { token } = useAuth();
  const isEdit = Boolean(id);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rol, setRol] = useState('operativo');
  const [selectedAreas, setSelectedAreas] = useState<string[]>([]);
  const [selectedSedes, setSelectedSedes] = useState<string[]>([]);
  const [allAreas, setAllAreas] = useState<AreaItem[]>([]);
  const [allSedes, setAllSedes] = useState<SedeItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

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
        // Si es supervisor, filtrar áreas a las que tiene acceso
        if (!isAdmin) {
          availableAreas = availableAreas.filter(a => userAreas.includes(a.nombre_area));
          setRol('operativo'); // Forzar rol operativo para supervisores
        }
        setAllAreas(availableAreas);

        // Cargar sedes (solo admin puede verlas desde el API exclusivo)
        if (isAdmin) {
          try {
            const sedesRes = await getAdminSedes(token);
            if (active) setAllSedes(sedesRes.data.items);
          } catch {
            // Si falla cargar sedes, no bloquear el formulario
          }
        }

        if (isEdit) {
          const userRes = await getAdminUserDetail(token, Number(id));
          if (!active) return;
          setUsername(userRes.data.username);
          setRol(userRes.data.rol);
          const areasStr = userRes.data.area || '';
          setSelectedAreas(areasStr.split(',').map((a: string) => a.trim()).filter(Boolean));
          const sedesStr = userRes.data.sede || '';
          setSelectedSedes(sedesStr.split(',').map((s: string) => s.trim()).filter(Boolean));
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
    setSuccess(null);

    // Validaciones del lado del cliente
    if (selectedAreas.length === 0 && rol === 'operativo') {
      setError('Debes seleccionar al menos un área para el usuario operativo.');
      setSaving(false);
      return;
    }

    const payload = {
      username,
      rol,
      area: selectedAreas.join(', '),
      ...(password ? { password } : {}),
      sede: selectedSedes.join(', '),
    };

    try {
      if (isEdit) {
        await updateAdminUser(token, Number(id), payload);
      } else {
        await createAdminUser(token, payload);
      }
      setSuccess(isEdit ? 'Usuario actualizado correctamente.' : 'Usuario creado exitosamente.');
      setTimeout(() => navigate('/admin/usuarios'), 1200);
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

  function toggleSede(sedeName: string) {
    setSelectedSedes(current => 
      current.includes(sedeName) 
        ? current.filter(s => s !== sedeName) 
        : [...current, sedeName]
    );
  }

  if (loading) {
     return <div className="p-8 text-center text-slate-500 font-medium">Cargando formulario de usuario...</div>;
  }

  const needsPassword = rol !== 'operativo';

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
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

      <form onSubmit={handleSubmit} className="space-y-6">

        {/* === SECCIÓN 1: Rol del Sistema (solo admin) === */}
        {isAdmin && (
          <section className="rounded-[28px] bg-white p-6 shadow-panel sm:p-8">
            <div className="flex items-center gap-3 text-tide mb-5">
              <Shield size={20} />
              <h3 className="font-semibold text-slate-800">Paso 1 — Rol en el Sistema</h3>
            </div>
            <p className="text-sm text-slate-500 mb-4">
              Define el nivel de acceso del usuario. Esto determina qué módulos podrá usar.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                { id: 'operativo', label: 'Operativo', desc: 'Solo llena formularios', icon: '📋' },
                { id: 'supervisor', label: 'Supervisor', desc: 'Dashboard, revisión y gestión', icon: '👁️' },
                { id: 'admin', label: 'Admin', desc: 'Gestión total del sistema', icon: '⚙️' }
              ].map((role) => (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => { setRol(role.id); if (role.id === 'operativo') setPassword(''); }}
                  className={`flex flex-col items-center justify-center p-5 rounded-2xl transition-all border-2 ${
                    rol === role.id 
                    ? 'bg-ink text-white border-ink shadow-lg scale-[1.02]' 
                    : 'bg-slate-50 text-slate-600 border-transparent hover:bg-slate-100 hover:border-slate-200'
                  }`}
                >
                  <span className="text-2xl mb-2">{role.icon}</span>
                  <span className="text-sm font-bold">{role.label}</span>
                  <span className={`text-[10px] mt-1 leading-tight text-center ${rol === role.id ? 'text-white/70' : 'text-slate-400'}`}>
                    {role.desc}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Si es supervisor creando, mostrar aviso de rol fijo */}
        {!isAdmin && (
          <div className="rounded-2xl border border-blue-200 bg-blue-50 px-5 py-4">
            <p className="text-sm text-blue-700">
              <span className="font-bold">Creando usuario Operativo</span> — Como supervisor, puedes crear usuarios operativos asignados a tus áreas.
            </p>
          </div>
        )}

        {/* === SECCIÓN 2: Credenciales === */}
        <section className="rounded-[28px] bg-white p-6 shadow-panel sm:p-8">
          <div className="flex items-center gap-3 text-tide mb-5">
            <User size={20} />
            <h3 className="font-semibold text-slate-800">
              {isAdmin ? 'Paso 2 — ' : ''}Nombre de Usuario
              {needsPassword ? ' y Contraseña' : ''}
            </h3>
          </div>
           
          <div className="grid gap-5 sm:grid-cols-2">
            <div className={needsPassword ? '' : 'sm:col-span-2'}>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Nombre de Usuario
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-tide focus:bg-white transition-all"
                placeholder="ej: MARIA GARCIA"
              />
              <p className="mt-1.5 text-[10px] text-slate-400">
                {needsPassword
                  ? 'Este nombre se usará para iniciar sesión en el dashboard.'
                  : 'Este nombre aparecerá en los formularios que llene el operativo.'}
              </p>
            </div>

            {needsPassword ? (
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  {isEdit ? 'Nueva Contraseña (vacío = mantener)' : 'Contraseña'}
                </label>
                <div className="relative">
                  <Key className="absolute left-4 top-3.5 text-slate-400" size={18} />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required={!isEdit}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none focus:border-tide focus:bg-white transition-all"
                    placeholder="••••••••"
                  />
                </div>
                <p className="mt-1.5 text-[10px] text-slate-400">
                  Requerida para acceder al dashboard de {rol}.
                </p>
              </div>
            ) : (
              <div className="sm:col-span-2">
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3">
                  <p className="text-sm text-emerald-700 font-medium">
                    <span className="font-bold">ℹ Los operativos no requieren contraseña.</span>{' '}
                    Solo llenan formularios seleccionando su nombre.
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* === SECCIÓN 3: Áreas === */}
        <section className="rounded-[28px] bg-white p-6 shadow-panel sm:p-8">
          <div className="flex items-center gap-3 text-tide mb-2">
            <Map size={20} />
            <h3 className="font-semibold text-slate-800">
              {isAdmin ? 'Paso 3 — ' : ''}Asignación de Áreas
            </h3>
          </div>
          <p className="text-sm text-slate-500 mb-5">
            {rol === 'operativo'
              ? 'Selecciona las áreas donde este usuario podrá llenar formularios.'
              : 'Selecciona las áreas que este usuario podrá supervisar.'
            }
          </p>

          {selectedAreas.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-2">
              {selectedAreas.map(name => (
                <span key={name} className="inline-flex items-center gap-1.5 rounded-full bg-tide/10 px-3 py-1.5 text-xs font-bold text-tide border border-tide/20">
                  <Check size={12} />
                  {name}
                </span>
              ))}
            </div>
          )}

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 max-h-[320px] overflow-y-auto pr-1">
            {allAreas.map((area) => (
              <button
                key={area.id}
                type="button"
                onClick={() => toggleArea(area.nombre_area)}
                className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm transition-all border ${
                  selectedAreas.includes(area.nombre_area)
                    ? 'bg-tide/10 text-tide border-tide/30 shadow-sm'
                    : 'bg-slate-50 text-slate-600 border-transparent hover:bg-slate-100 hover:border-slate-200'
                }`}
              >
                <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-all ${
                  selectedAreas.includes(area.nombre_area)
                    ? 'bg-tide border-tide text-white'
                    : 'border-slate-300 bg-white'
                }`}>
                  {selectedAreas.includes(area.nombre_area) && <Check size={12} strokeWidth={3} />}
                </span>
                <span className="leading-tight">{area.nombre_area}</span>
              </button>
            ))}
          </div>

          {allAreas.length === 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
              No hay áreas disponibles. Contacta al administrador del sistema.
            </div>
          )}
        </section>

        {/* === SECCIÓN 4: Sede (solo admin) === */}
        {isAdmin && allSedes.length > 0 && (
          <section className="rounded-[28px] bg-white p-6 shadow-panel sm:p-8">
            <div className="flex items-center gap-3 text-tide mb-2">
              <Building2 size={20} />
              <h3 className="font-semibold text-slate-800">Paso 4 — Asignación de Sedes (Opcional)</h3>
            </div>
            <p className="text-sm text-slate-500 mb-5">
              Selecciona las sedes que este usuario podrá vigilar y gestionar.
            </p>

            {selectedSedes.length > 0 && (
              <div className="mb-4 flex flex-wrap gap-2">
                {selectedSedes.map(name => (
                  <span key={name} className="inline-flex items-center gap-1.5 rounded-full bg-tide/10 px-3 py-1.5 text-xs font-bold text-tide border border-tide/20">
                    <Check size={12} />
                    {name}
                  </span>
                ))}
              </div>
            )}

            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 max-h-[320px] overflow-y-auto pr-1">
              {allSedes.map((sede) => (
                <button
                  key={sede.id}
                  type="button"
                  onClick={() => toggleSede(sede.nombre_sede)}
                  className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm transition-all border ${
                    selectedSedes.includes(sede.nombre_sede)
                      ? 'bg-tide/10 text-tide border-tide/30 shadow-sm font-bold'
                      : 'bg-slate-50 text-slate-600 border-transparent hover:bg-slate-100 hover:border-slate-200'
                  }`}
                >
                  <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-all ${
                    selectedSedes.includes(sede.nombre_sede)
                      ? 'bg-tide border-tide text-white'
                      : 'border-slate-300 bg-white'
                  }`}>
                    {selectedSedes.includes(sede.nombre_sede) && <Check size={12} strokeWidth={3} />}
                  </span>
                  <Building2 size={14} className={selectedSedes.includes(sede.nombre_sede) ? 'text-tide' : 'text-slate-400'} />
                  <span className="leading-tight">{sede.nombre_sede}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* === Mensajes === */}
        {error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 font-medium animate-pulse">
            ⚠️ {error}
          </div>
        )}
        {success && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 font-medium">
            ✅ {success}
          </div>
        )}

        {/* === Botón de enviar === */}
        <button
          type="submit"
          disabled={saving}
          className="w-full flex items-center justify-center gap-2 rounded-2xl bg-tide px-6 py-4 text-sm font-semibold text-white transition hover:bg-ink hover:scale-[1.01] active:scale-95 shadow-lg shadow-tide/20 disabled:opacity-60 disabled:cursor-not-allowed"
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
      </form>
    </div>
  );
}
