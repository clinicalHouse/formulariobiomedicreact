import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { ClipboardCheck, Clock3, Eye, ListFilter, Users, Building2, MapPin, Activity, ShieldCheck, UserCheck, AlertCircle, BarChart3, Trophy, CheckCircle2, X } from 'lucide-react';
import { useAuth } from '../authContext/AuthContext';
import { getAdminStats, resolveResetRequest } from '../services/adminService';
import { getDashboardCharts } from '../services/dashboardService';
import type { ChartAreaItem, TopResponsableItem } from '../types/dashboard';

const PIE_COLORS = ['#0057b4','#00a67e','#f59e0b','#ef4444','#8b5cf6','#ec4899','#14b8a6','#f97316','#6366f1','#84cc16','#06b6d4','#e11d48','#a855f7','#22c55e','#eab308','#3b82f6'];

export interface PendingResetItem {
  id: number;
  usuario_id: number;
  username: string;
  rol: string;
  area: string | null;
  created_at: string;
}

interface AdminStats {
  kpis: { total_usuarios: number; total_sedes: number; total_areas: number; usuarios_por_rol: Array<{ rol: string; total: number }>; };
  chart: Array<{ dia: string; total: number }>;
  recent_activity: Array<{ id: number; fecha: string; username: string; nombre_area: string; nombre_sede: string }>;
  pending_resets?: PendingResetItem[];
}

function PieChart({ slices, size = 180 }: { slices: { label: string; value: number; color: string }[]; size?: number }) {
  const total = slices.reduce((s, d) => s + d.value, 0);
  if (total === 0) return <div className="text-sm text-slate-400 italic text-center py-8">Sin datos</div>;
  let cum = 0;
  const segments = slices.map(s => { const start = cum; cum += (s.value / total) * 360; return `${s.color} ${start}deg ${cum}deg`; });
  return (
    <div className="flex flex-col items-center gap-4">
      <div style={{ width: size, height: size, borderRadius: '50%', background: `conic-gradient(${segments.join(',')})`, boxShadow: '0 8px 32px rgba(0,0,0,0.10)' }} />
      <div className="flex flex-wrap justify-center gap-2 max-w-xs">
        {slices.map(s => (
          <span key={s.label} className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
            <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: s.color }} />{s.label} ({s.value})
          </span>
        ))}
      </div>
    </div>
  );
}

function RankingTable({ items }: { items: TopResponsableItem[] }) {
  if (items.length === 0) return <p className="text-sm text-slate-400 italic py-4">Sin datos</p>;
  const max = items[0]?.total || 1;
  const medals = ['🥇','🥈','🥉'];
  return (
    <div className="space-y-2.5">
      {items.map((r, i) => (
        <div key={r.username} className="flex items-center gap-3">
          <span className="w-8 text-center text-lg">{medals[i] || <span className="text-xs font-bold text-slate-400">{i+1}</span>}</span>
          <div className="flex-1 min-w-0">
            <div className="flex justify-between items-baseline mb-1">
              <span className="text-sm font-bold text-slate-800 truncate">{r.username}</span>
              <span className="text-xs font-mono text-slate-500 shrink-0 ml-2">{r.completados}/{r.total}</span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full rounded-full bg-gradient-to-r from-[#0057b4] to-[#00a67e] transition-all duration-700" style={{ width: `${(r.total / max) * 100}%` }} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function SuperadminDashboard() {
  const { token } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [chartAreas, setChartAreas] = useState<ChartAreaItem[]>([]);
  const [chartEstado, setChartEstado] = useState({ pendientes: 0, completados: 0 });
  const [topResp, setTopResp] = useState<TopResponsableItem[]>([]);

  useEffect(() => {
    async function loadAll() {
      try {
        setLoading(true);
        const [statsRes, chartsRes] = await Promise.all([getAdminStats(token), getDashboardCharts(token)]);
        setStats(statsRes.data);
        setChartAreas(chartsRes.data.por_area);
        setChartEstado(chartsRes.data.por_estado);
        setTopResp(chartsRes.data.top_responsables);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error al cargar estadísticas');
      } finally { setLoading(false); }
    }
    loadAll();
  }, [token]);

  const handleResolve = async (id: number) => {
    if (!confirm('¿Marcar como resuelto?')) return;
    try {
      const res = await resolveResetRequest(token, id);
      if (res.ok) {
        setStats(prev => {
          if (!prev) return prev;
          return {
            ...prev,
            pending_resets: prev.pending_resets?.filter(r => r.id !== id)
          };
        });
      } else {
        alert(res.message || 'Error al resolver');
      }
    } catch (err) {
      alert('Error de conexión al resolver');
    }
  };

  if (loading) return <div className="p-8 text-center text-slate-500 animate-pulse">Cargando centro de mando de sistemas...</div>;
  if (error) return <div className="p-8 text-rose-600 bg-rose-50 rounded-2xl border border-rose-200 m-6">{error}</div>;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col gap-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-tide/10 text-tide text-xs font-bold w-fit uppercase tracking-wider"><ShieldCheck size={14} /> Acceso Superadmin</div>
        <h1 className="text-4xl font-display text-ink">Dashboard de Sistemas</h1>
        <p className="text-slate-500 max-w-2xl">Gestión global de infraestructura, usuarios y salud de la plataforma Clinical House.</p>
      </div>

      {/* Notificación de Restablecimientos Pendientes */}
      {stats?.pending_resets && stats.pending_resets.length > 0 && (
        <div className="rounded-[28px] border border-amber-200 bg-amber-50 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-panel">
          <div className="flex gap-4">
            <div className="p-3 bg-amber-100 text-amber-700 rounded-2xl h-fit">
              <AlertCircle size={24} className="animate-bounce" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-lg">
                Restablecimientos de clave solicitados ({stats.pending_resets.length})
              </h3>
              <p className="text-sm text-slate-500 mt-1">
                Hay usuarios solicitando cambio de contraseña.
              </p>
              <div className="flex flex-wrap gap-2 mt-3">
                {stats.pending_resets.map(item => (
                  <div key={item.id} className="inline-flex items-center gap-1.5 bg-white border border-slate-200 pl-2.5 pr-1.5 py-1 rounded-lg">
                    <span className="text-[11px] font-bold text-slate-700">
                      {item.username} ({item.rol})
                    </span>
                    <button 
                      onClick={() => handleResolve(item.id)}
                      className="text-slate-400 hover:text-rose-600 transition-colors rounded-full p-0.5 hover:bg-rose-50"
                      title="Quitar notificación"
                    >
                      <X size={14} strokeWidth={3} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <a
            href="/reset-clave"
            className="shrink-0 rounded-2xl bg-amber-600 text-white px-5 py-3 text-sm font-semibold transition hover:bg-amber-700 text-center shadow-lg shadow-amber-600/10"
          >
            Ir a Restablecer Claves
          </a>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard icon={<Users className="text-blue-600" />} title="Usuarios Totales" value={stats?.kpis.total_usuarios || 0} subtitle="Cuentas activas" />
        <StatCard icon={<Building2 className="text-indigo-600" />} title="Sedes" value={stats?.kpis.total_sedes || 0} subtitle="Localizaciones" />
        <StatCard icon={<MapPin className="text-violet-600" />} title="Áreas" value={stats?.kpis.total_areas || 0} subtitle="Áreas de limpieza" />
        <StatCard icon={<Activity className="text-emerald-600" />} title="Actividad 30d" value={stats?.chart.reduce((acc, c) => acc + Number(c.total), 0) || 0} subtitle="Formularios recibidos" />
      </div>

      {/* Pie Charts Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-[32px] p-8 shadow-panel border border-slate-100">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-6">Estado de Formularios</h3>
          <PieChart slices={[
            { label: 'Completados', value: chartEstado.completados, color: '#00a67e' },
            { label: 'Pendientes', value: chartEstado.pendientes, color: '#f59e0b' },
          ]} size={160} />
        </div>
        <div className="bg-white rounded-[32px] p-8 shadow-panel border border-slate-100">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-6">Distribución por Área</h3>
          <PieChart slices={chartAreas.slice(0, 10).map((a, i) => ({ label: a.area, value: a.total, color: PIE_COLORS[i % PIE_COLORS.length] }))} size={160} />
        </div>
        <div className="bg-white rounded-[32px] p-8 shadow-panel border border-slate-100">
          <div className="flex items-center gap-2 mb-6">
            <Trophy size={18} className="text-amber-500" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">Top 10 Responsables</h3>
          </div>
          <RankingTable items={topResp} />
        </div>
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
                <div key={idx} className="bg-tide/20 hover:bg-tide transition-all rounded-t-sm flex-1 group relative cursor-pointer"
                  style={{ height: `${(Number(day.total) / (Math.max(...stats.chart.map(d => Number(d.total))) || 1)) * 100}%` }}>
                  <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-ink text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 shadow-xl font-bold">{day.dia}: {day.total}</div>
                </div>
              ))}
              {(!stats?.chart || stats.chart.length === 0) && <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm italic">Sin datos recientes</div>}
            </div>
          </section>

          <section className="bg-white rounded-[32px] p-8 shadow-panel border border-slate-100">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-slate-800">Actividad Reciente</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-xs font-bold text-slate-400 uppercase tracking-widest border-b border-slate-50">
                    <th className="pb-4">Fecha</th><th className="pb-4">Usuario</th><th className="pb-4">Área / Sede</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {stats?.recent_activity.map(row => (
                    <tr key={row.id} className="group hover:bg-slate-50 transition-colors">
                      <td className="py-4 text-sm text-slate-600">{row.fecha}</td>
                      <td className="py-4 text-sm font-bold text-slate-900">{row.username}</td>
                      <td className="py-4 text-sm text-slate-500">{row.nombre_area} <span className="opacity-50 mx-1">•</span> {row.nombre_sede}</td>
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
                    <div className="flex justify-between text-xs font-bold uppercase tracking-widest text-white/60"><span>{r.rol}</span><span>{r.total}</span></div>
                    <div className="h-1.5 bg-white/10 rounded-full overflow-hidden"><div className="h-full bg-white rounded-full" style={{ width: `${(r.total / stats.kpis.total_usuarios) * 100}%` }} /></div>
                  </div>
                ))}
              </div>
            </div>
            <div className="absolute -right-10 -bottom-10 text-white/5 rotate-12"><UserCheck size={160} /></div>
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

function StatCard({ icon, title, value, subtitle }: { icon: ReactNode; title: string; value: number | string; subtitle: string }) {
  return (
    <div className="bg-white p-6 rounded-[28px] shadow-panel border border-slate-100 hover:scale-[1.02] transition-transform duration-300">
      <div className="flex items-center gap-4">
        <div className="p-3 bg-slate-50 rounded-2xl">{icon}</div>
        <div>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{title}</p>
          <div className="flex items-baseline gap-2"><span className="text-2xl font-display text-ink">{value}</span></div>
          <p className="text-[10px] text-slate-400 mt-1">{subtitle}</p>
        </div>
      </div>
    </div>
  );
}

function QuickAction({ icon, label, href, disabled }: { icon: ReactNode; label: string; href: string; disabled?: boolean }) {
  return (
    <a href={disabled ? undefined : href}
      className={`flex items-center gap-3 p-4 rounded-2xl transition-all ${disabled ? 'opacity-50 cursor-not-allowed bg-slate-50 text-slate-400' : 'bg-slate-50 text-slate-700 hover:bg-tide hover:text-white hover:translate-x-1'}`}>
      {icon}<span className="text-sm font-bold">{label}</span>
    </a>
  );
}

