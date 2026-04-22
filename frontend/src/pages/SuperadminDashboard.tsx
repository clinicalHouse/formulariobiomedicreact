import { useEffect, useState } from 'react';
import { Users, Building2, MapPin, Activity, ShieldCheck, UserCheck, AlertCircle, BarChart3 } from 'lucide-react';
import { useAuth } from '../authContext/AuthContext';
import { getAdminStats } from '../services/adminService';

interface AdminStats {
  kpis: {
    total_usuarios: number;
    total_sedes: number;
    total_areas: number;
    usuarios_por_rol: Array<{ rol: string; total: number }>;
  };
  chart: Array<{ dia: string; total: number }>;
  recent_activity: Array<{ id: number; fecha: string; username: string; nombre_area: string; nombre_sede: string }>;
}

export function SuperadminDashboard() {
  const { token } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadStats() {
      try {
        setLoading(true);
        const res = await getAdminStats(token);
        setStats(res.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error al cargar estadísticas');
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, [token]);

  if (loading) return <div className="p-8 text-center text-slate-500 animate-pulse">Cargando centro de mando de sistemas...</div>;
  if (error) return <div className="p-8 text-rose-600 bg-rose-50 rounded-2xl border border-rose-200 m-6">{error}</div>;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col gap-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-tide/10 text-tide text-xs font-bold w-fit uppercase tracking-wider">
          <ShieldCheck size={14} /> Acceso Superadmin
        </div>
        <h1 className="text-4xl font-display text-ink">Dashboard de Sistemas</h1>
        <p className="text-slate-500 max-w-2xl">Gestión global de infraestructura, usuarios y salud de la plataforma Clinical House.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          icon={<Users className="text-blue-600" />} 
          title="Usuarios Totales" 
          value={stats?.kpis.total_usuarios || 0} 
          subtitle="Cuentas activas"
        />
        <StatCard 
          icon={<Building2 className="text-indigo-600" />} 
          title="Sedes" 
          value={stats?.kpis.total_sedes || 0} 
          subtitle="Localizaciones"
        />
        <StatCard 
          icon={<MapPin className="text-violet-600" />} 
          title="Áreas" 
          value={stats?.kpis.total_areas || 0} 
          subtitle="Áreas de limpieza"
        />
        <StatCard 
          icon={<Activity className="text-emerald-600" />} 
          title="Actividad 30d" 
          value={stats?.chart.reduce((acc, curr) => acc + Number(curr.total), 0) || 0} 
          subtitle="Formularios recibidos"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <section className="bg-white rounded-[32px] p-8 shadow-panel border border-slate-100">
            <div className="flex items-center justify-between mb-8">
               <div className="flex items-center gap-3">
                 <div className="p-2 bg-slate-100 rounded-xl"><BarChart3 size={20} className="text-slate-600" /></div>
                 <h2 className="text-xl font-bold text-slate-800">Tendencia de Envío</h2>
               </div>
               <span className="text-xs font-medium text-slate-400">Últimos 30 días</span>
            </div>
            
            <div className="h-48 flex items-end gap-2 pb-2">
              {stats?.chart.map((day, idx) => (
                <div 
                  key={idx} 
                  className="bg-tide/20 hover:bg-tide transition-all rounded-t-sm flex-1 group relative cursor-pointer"
                  style={{ height: `${(Number(day.total) / (Math.max(...stats.chart.map(d => Number(d.total))) || 1)) * 100}%` }}
                >
                  <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-ink text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 shadow-xl font-bold">
                    {day.dia}: {day.total}
                  </div>
                </div>
              ))}
              {(!stats?.chart || stats.chart.length === 0) && (
                <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm italic">Sin datos recientes</div>
              )}
            </div>
          </section>

          <section className="bg-white rounded-[32px] p-8 shadow-panel border border-slate-100">
             <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-slate-800">Actividad Reciente</h2>
                <button className="text-tide text-sm font-bold hover:underline">Ver todo</button>
             </div>
             <div className="overflow-x-auto">
               <table className="w-full text-left">
                 <thead>
                   <tr className="text-xs font-bold text-slate-400 uppercase tracking-widest border-b border-slate-50">
                     <th className="pb-4">Fecha</th>
                     <th className="pb-4">Usuario</th>
                     <th className="pb-4">Área / Sede</th>
                   </tr>
                 </thead>
                 <tbody className="divide-y divide-slate-50">
                   {stats?.recent_activity.map((row) => (
                     <tr key={row.id} className="group hover:bg-slate-50 transition-colors">
                       <td className="py-4 text-sm text-slate-600">{row.fecha}</td>
                       <td className="py-4 text-sm font-bold text-slate-900">{row.username}</td>
                       <td className="py-4 text-sm text-slate-500">
                         {row.nombre_area} <span className="opacity-50 mx-1">•</span> {row.nombre_sede}
                       </td>
                     </tr>
                   ))}
                 </tbody>
               </table>
             </div>
          </section>
        </div>

        <div className="space-y-8">
           <section className="bg-ink text-white rounded-[32px] p-8 shadow-2xl shadow-ink/30 relative overflow-hidden">
             <div className="relative z-10">
               <h3 className="text-lg font-bold mb-6">Distribución de Roles</h3>
               <div className="space-y-4">
                 {stats?.kpis.usuarios_por_rol.map((r, i) => (
                   <div key={i} className="space-y-1">
                      <div className="flex justify-between text-xs font-bold uppercase tracking-widest text-white/60">
                        <span>{r.rol}</span>
                        <span>{r.total}</span>
                      </div>
                      <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-white rounded-full" 
                          style={{ width: `${(r.total / stats.kpis.total_usuarios) * 100}%` }}
                        />
                      </div>
                   </div>
                 ))}
               </div>
             </div>
             <div className="absolute -right-10 -bottom-10 text-white/5 rotate-12">
                <UserCheck size={160} />
             </div>
           </section>

           <section className="bg-white rounded-[32px] p-8 shadow-panel border border-slate-100">
              <h3 className="text-lg font-bold text-slate-800 mb-6">Acciones del Sistema</h3>
              <div className="grid grid-cols-1 gap-3">
                 <QuickAction icon={<Users size={18} />} label="Gestión de Usuarios" href="/admin/usuarios" />
                 <QuickAction icon={<Building2 size={18} />} label="Maestros de Sedes" href="/admin/sedes" />
                 <QuickAction icon={<MapPin size={18} />} label="Maestros de Áreas" href="/admin/areas" />
                 <QuickAction icon={<AlertCircle size={18} />} label="Auditoría de Errores" href="#" disabled />
              </div>
           </section>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, title, value, subtitle }: { icon: React.ReactNode; title: string; value: number | string; subtitle: string }) {
  return (
    <div className="bg-white p-6 rounded-[28px] shadow-panel border border-slate-100 hover:scale-[1.02] transition-transform duration-300">
      <div className="flex items-center gap-4">
        <div className="p-3 bg-slate-50 rounded-2xl">{icon}</div>
        <div>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{title}</p>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-display text-ink">{value}</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">{subtitle}</p>
        </div>
      </div>
    </div>
  );
}

function QuickAction({ icon, label, href, disabled }: { icon: React.ReactNode; label: string; href: string; disabled?: boolean }) {
  return (
    <a 
      href={disabled ? undefined : href}
      className={`flex items-center gap-3 p-4 rounded-2xl transition-all ${
        disabled 
          ? 'opacity-50 cursor-not-allowed bg-slate-50 text-slate-400' 
          : 'bg-slate-50 text-slate-700 hover:bg-tide hover:text-white hover:translate-x-1'
      }`}
    >
      {icon}
      <span className="text-sm font-bold">{label}</span>
    </a>
  );
}
