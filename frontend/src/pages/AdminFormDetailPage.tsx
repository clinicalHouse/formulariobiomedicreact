import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, User, MapPin, Clock, Calendar, CheckSquare, MessageSquare, PenTool, Upload } from 'lucide-react';
import { useAuth } from '../authContext/AuthContext';
import { getAdminFormDetail, submitFormReviewWithSignature, getUserSignatures } from '../services/adminFormsService';
import { getImageUrl } from '../api/apiClient';
import type { AdminFormDetail, UserSignatureItem } from '../types/adminForms';

export function AdminFormDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { token } = useAuth();
  
  const [form, setForm] = useState<AdminFormDetail | null>(null);
  const [signatures, setSignatures] = useState<UserSignatureItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [observaciones, setObservaciones] = useState('');
  const [selectedSignature, setSelectedSignature] = useState('');
  const [signatureFile, setSignatureFile] = useState<File | null>(null);

  useEffect(() => {
    let active = true;

    async function loadData() {
      if (!id) return;
      try {
        setLoading(true);
        const [formRes, sigRes] = await Promise.all([
          getAdminFormDetail(token, Number(id)),
          getUserSignatures(token)
        ]);

        if (!active) return;
        
        setForm(formRes.data);
        const sigList = sigRes.data.items || [];
        setSignatures(sigList);
        setObservaciones(formRes.data.supervisor_observaciones || '');
        
        // Auto-seleccionar firma si no hay una ya guardada en el form
        if (!formRes.data.supervisor_firma && sigList.length > 0) {
          setSelectedSignature(sigList[0].ruta_firma);
        } else {
          setSelectedSignature(formRes.data.supervisor_firma || '');
        }
        
        setError(null);
      } catch (requestError) {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : 'No se pudo cargar el detalle.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadData();
    return () => { active = false; };
  }, [id, token]);

  async function handleReviewSubmit(isCompleted: boolean) {
    if (!id) return;
    setSaving(true);
    setError(null);

    const formData = new FormData();
    formData.append('id', String(id));
    formData.append('estado', isCompleted ? 'COMPLETADO' : 'PENDIENTE');
    formData.append('observaciones', observaciones);
    formData.append('firma_existente', selectedSignature);
    if (signatureFile) {
      formData.append('firma_archivo', signatureFile);
    }

    try {
      await submitFormReviewWithSignature(token, formData);
      
      // Reload form
      const formRes = await getAdminFormDetail(token, Number(id));
      setForm(formRes.data);
      setSignatureFile(null);
      alert('Formulario actualizado con éxito');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Error al guardar revisión');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Cargando detalle del formulario...</div>;
  }

  if (error || !form) {
    return (
      <div className="p-8">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-700">
          {error || 'Formulario no encontrado'}
        </div>
        <button onClick={() => navigate(-1)} className="mt-4 inline-flex items-center gap-2 text-sm text-slate-600 hover:text-ink">
          <ArrowLeft size={16} /> Volver
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <button 
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-slate-50"
        >
          <ArrowLeft size={16} /> Volver
        </button>
        <div className={`rounded-full px-4 py-1 text-xs font-bold uppercase tracking-widest ${
          form.estado === 'PENDIENTE' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
        }`}>
          {form.estado}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Info Column */}
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-[28px] bg-white p-6 shadow-panel sm:p-8">
            <h2 className="font-display text-2xl text-ink">Información del Registro</h2>
            <div className="mt-6 grid gap-6 sm:grid-cols-2">
              <DetailItem icon={<Calendar size={18}/>} label="Fecha de Registro" value={formatDate(form.fecha)} />
              <DetailItem icon={<Clock size={18}/>} label="Enviado el" value={formatDateTime(form.created_at)} />
              <DetailItem icon={<User size={18}/>} label="Responsable" value={form.responsable.nombre} />
              <DetailItem icon={<MapPin size={18}/>} label="Sede" value={form.sede.nombre} />
              <DetailItem icon={<MapPin size={18}/>} label="Área" value={form.area.nombre} />
              <DetailItem icon={<CheckSquare size={18}/>} label="Turno" value={form.turno === 'AM' ? 'Mañana (AM)' : 'Tarde (PM)'} />
            </div>
          </section>

          {form.estado === 'COMPLETADO' && (
             <section className="rounded-[28px] bg-emerald-50/50 p-6 shadow-panel border border-emerald-100 sm:p-8">
                <h3 className="font-semibold text-emerald-900">Detalles de la Revisión</h3>
                <div className="mt-4 space-y-4">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-emerald-600 font-bold">Observaciones del Supervisor</p>
                    <p className="mt-1 text-slate-700 leading-relaxed italic">"{form.supervisor_observaciones || 'Sin observaciones'}"</p>
                  </div>
                   {form.supervisor_firma && (
                    <div>
                        <p className="text-xs uppercase tracking-wider text-emerald-600 font-bold mb-2">Firma Digital</p>
                        <div className="inline-block rounded-xl bg-white p-2 border border-emerald-100">
                            <img src={getImageUrl(form.supervisor_firma)} alt="Firma Supervisor" className="max-h-24 object-contain" />
                        </div>
                    </div>
                  )}
                </div>
             </section>
          )}
        </div>

        {/* Action Column */}
        <div className="space-y-6">
          <section className="rounded-[28px] bg-white p-6 shadow-panel">
            <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
              <MessageSquare size={18} className="text-tide" />
              Revisión y Firma
            </h3>
            
            <div className="mt-6 space-y-5">
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Observaciones
                </label>
                <textarea
                  value={observaciones}
                  onChange={(e) => setObservaciones(e.target.value)}
                  placeholder="Añade comentarios sobre el estado del formulario..."
                  className="w-full min-h-[120px] rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm outline-none focus:border-tide transition-all"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Seleccionar Firma
                </label>
                {signatures.length === 0 ? (
                  <div className="rounded-2xl border border-amber-100 bg-amber-50 p-4 text-xs text-amber-700 leading-relaxed">
                    No tienes firmas guardadas. Puedes subir una nueva abajo o contactar a sistemas.
                  </div>
                ) : (
                  <div className="grid gap-2">
                    {signatures.map((sig) => (
                      <button
                        key={sig.id}
                        type="button"
                        onClick={() => {
                          setSelectedSignature(sig.ruta_firma);
                          setSignatureFile(null); // Clear file if selecting existing
                        }}
                        className={`group relative overflow-hidden rounded-2xl border-2 p-2 transition-all ${
                          selectedSignature === sig.ruta_firma && !signatureFile
                          ? 'border-tide bg-tide/5' 
                          : 'border-slate-100 hover:border-slate-200 bg-white'
                        }`}
                      >
                        <img 
                          src={getImageUrl(sig.ruta_firma)} 
                          alt={`Firma ${sig.id}`} 
                          className="h-16 w-full object-contain mix-blend-multiply transition-opacity group-hover:opacity-80" 
                        />
                        {selectedSignature === sig.ruta_firma && !signatureFile && (
                           <div className="absolute right-2 top-2 rounded-full bg-tide p-1 text-white">
                              <CheckSquare size={10} />
                           </div>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Subir Nueva Firma
                </label>
                <div className="relative group">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setSignatureFile(file);
                        setSelectedSignature(''); // Clear selection if uploading new
                      }
                    }}
                    className="absolute inset-0 z-10 w-full opacity-0 cursor-pointer"
                  />
                  <div className={`flex items-center gap-3 rounded-2xl border-2 border-dashed p-4 text-sm transition-all ${
                    signatureFile 
                    ? 'border-tide bg-tide/5 text-tide' 
                    : 'border-slate-200 text-slate-400 group-hover:border-slate-300'
                  }`}>
                    <Upload size={18} />
                    <span>{signatureFile ? signatureFile.name : 'Seleccionar archivo de imagen'}</span>
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={() => handleReviewSubmit(true)}
                  disabled={saving || (!selectedSignature && !signatureFile)}
                  className="w-full flex items-center justify-center gap-2 rounded-2xl bg-ink px-6 py-4 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-slate-200"
                >
                  <Save size={18} />
                  {saving ? 'Guardando...' : 'Marcar como Completado'}
                </button>
                
                {form.estado === 'COMPLETADO' && (
                   <button
                    onClick={() => handleReviewSubmit(false)}
                    disabled={saving}
                    className="mt-3 w-full border border-slate-200 text-slate-500 hover:bg-slate-50 text-xs font-medium py-2 rounded-xl transition"
                   >
                     Revertir a Pendiente
                   </button>
                )}
              </div>
            </div>
          </section>

          <section className="rounded-[28px] bg-slate-900 p-6 text-white shadow-panel">
             <div className="flex items-center gap-3 text-white/60 mb-4">
                <PenTool size={18} />
                <span className="text-xs uppercase tracking-widest font-bold">Ayuda</span>
             </div>
             <p className="text-sm leading-relaxed text-slate-300">
               La firma digital seleccionada será estampada en el documento PDF final y el estado cambiará a completado para el dashboard operativo.
             </p>
          </section>
        </div>
      </div>
    </div>
  );
}

function DetailItem({ icon, label, value }: { icon: React.ReactNode, label: string, value: string }) {
  return (
    <div className="flex gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100 hover:border-tide/20 transition-colors">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-tide shadow-sm">
        {icon}
      </div>
      <div>
        <dt className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{label}</dt>
        <dd className="mt-1 text-sm font-bold text-slate-900">{value}</dd>
      </div>
    </div>
  );
}

function formatDate(value: string) {
  const date = new Date(value);
  if (isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('es-CO', { dateStyle: 'long' }).format(date);
}

function formatDateTime(value: string) {
  const date = new Date(value);
  if (isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('es-CO', { dateStyle: 'short', timeStyle: 'short' }).format(date);
}
