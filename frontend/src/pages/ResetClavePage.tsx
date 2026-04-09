import { FormEvent, useState } from 'react';
import { LockKeyhole, Search } from 'lucide-react';
import { useAuth } from '../authContext/AuthContext';
import { searchResetUsers, updateResetUser } from '../services/adminFormsService';
import type { ResetUserItem } from '../types/adminForms';

export function ResetClavePage() {
  const { token } = useAuth();
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<ResetUserItem[]>([]);
  const [selectedUser, setSelectedUser] = useState<ResetUserItem | null>(null);
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await searchResetUsers(token, query);
      setItems(response.data.items);
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : 'No se pudo buscar el usuario.',
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedUser) {
      setError('Debes seleccionar un usuario.');
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await updateResetUser(token, {
        user_id: selectedUser.id,
        new_username: newUsername,
        new_password: newPassword,
      });

      setSuccess(response.message);
      setItems([]);
      setSelectedUser(null);
      setNewUsername('');
      setNewPassword('');
      setQuery('');
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : 'No se pudieron actualizar los datos.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-6">
      <div className="rounded-[28px] bg-white/85 p-6 shadow-panel sm:p-8">
        <div className="inline-flex rounded-full bg-tide/10 p-3 text-tide">
          <LockKeyhole size={22} />
        </div>
        <p className="mt-5 text-sm uppercase tracking-[0.35em] text-tide">Admin / Supervisor</p>
        <h2 className="mt-3 font-display text-4xl text-ink">Resetear clave</h2>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
          Modulo para buscar usuarios permitidos por tu alcance y actualizar nombre de usuario o contrasena.
        </p>
      </div>

      {error ? <ResetNotice tone="error" message={error} /> : null}
      {success ? <ResetNotice tone="success" message={success} /> : null}

      <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <div className="rounded-[28px] bg-white/85 p-6 shadow-panel">
          <form onSubmit={handleSearch} className="space-y-4">
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">Buscar usuario</span>
              <div className="flex gap-3">
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  className="flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-tide"
                  placeholder="Escribe nombre de usuario"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-2 rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  <Search size={16} />
                  Buscar
                </button>
              </div>
            </label>
          </form>

          <div className="mt-6 space-y-3">
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedUser(item);
                  setNewUsername(item.username);
                  setNewPassword('');
                  setError(null);
                }}
                className={`w-full rounded-2xl px-4 py-4 text-left text-sm transition ${
                  selectedUser?.id === item.id ? 'bg-tide text-white' : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="block font-medium">{item.username}</span>
                <span className={`text-xs ${selectedUser?.id === item.id ? 'text-white/80' : 'text-slate-400'}`}>
                  {item.rol} · {item.area || 'Sin area'}
                </span>
              </button>
            ))}

            {!loading && items.length === 0 ? (
              <div className="rounded-2xl bg-slate-50 px-4 py-4 text-sm text-slate-500">
                Busca un usuario para empezar.
              </div>
            ) : null}
          </div>
        </div>

        <div className="rounded-[28px] bg-white/85 p-6 shadow-panel">
          <h3 className="text-xl font-semibold text-slate-900">Actualizar datos</h3>
          <p className="mt-2 text-sm text-slate-500">
            {selectedUser ? `Usuario seleccionado: ${selectedUser.username}` : 'Selecciona un usuario desde la izquierda.'}
          </p>

          <form onSubmit={handleUpdate} className="mt-6 space-y-4">
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">Nuevo nombre de usuario</span>
              <input
                value={newUsername}
                onChange={(event) => setNewUsername(event.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-tide"
                placeholder="Dejar igual si no cambia"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">Nueva contrasena</span>
              <input
                type="password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition focus:border-tide"
                placeholder="Solo si deseas cambiarla"
              />
            </label>

            <button
              type="submit"
              disabled={saving || !selectedUser}
              className="inline-flex items-center gap-2 rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
            >
              <LockKeyhole size={16} />
              {saving ? 'Guardando...' : 'Actualizar datos'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

function ResetNotice({
  tone,
  message,
}: {
  tone: 'error' | 'success';
  message: string;
}) {
  const classes =
    tone === 'error'
      ? 'border-rose-200 bg-rose-50 text-rose-700'
      : 'border-emerald-200 bg-emerald-50 text-emerald-700';

  return <div className={`rounded-2xl border px-4 py-4 text-sm ${classes}`}>{message}</div>;
}
