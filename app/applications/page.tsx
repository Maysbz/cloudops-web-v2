'use client';

import { useCallback, useEffect, useState } from 'react';
import Navbar, { User } from '@/components/Navbar';
import { api } from '@/lib/api';

type App = { id: number; name: string; version: string; status: string; server: { name: string; environment: { name: string } } };
type Server = { id: number; name: string };
const statuses = ['RUNNING', 'STOPPED', 'FAILED'];

export default function ApplicationsPage() {
  const [user, setUser] = useState<User | null>(null);
  const [apps, setApps] = useState<App[]>([]);
  const [servers, setServers] = useState<Server[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    const filter = status ? `&status=${status}` : '';
    return api(`/applications?page=${page}&search=${encodeURIComponent(search)}${filter}`)
      .then((r) => { setApps(r.data); setTotal(r.total); })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [page, search, status]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    api('/servers?limit=100').then((r) => setServers(r.data)).catch((e: Error) => setError(e.message));
  }, []);

  async function send(path: string, method: string, body?: object) {
    setError('');
    try {
      await api(path, { method, body: body && JSON.stringify(body) });
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function create(event: { preventDefault(): void; currentTarget: HTMLFormElement }) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    send('/applications', 'POST', { ...values, serverId: Number(values.serverId) });
    event.currentTarget.reset();
  }

  const canEdit = user?.role === 'ADMIN' || user?.role === 'DEVOPS';

  return (
    <main className="mx-auto max-w-5xl p-6">
      <Navbar onUser={setUser} />
      <h1 className="mb-4 text-2xl font-bold">Applications</h1>
      <div className="mb-4 flex gap-2">
        <input className="rounded border p-2" placeholder="Rechercher par nom" value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <select className="rounded border bg-background p-2" value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">Tous les statuts</option>
          {statuses.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      {error && <p className="mb-3 text-red-500">{error}</p>}
      {loading && <p>Chargement...</p>}

      {apps.map((a) => (
        <div key={a.id} className="mb-2 flex flex-wrap items-center gap-3 rounded border p-3">
          <strong>{a.name}</strong>
          <span>v{a.version}</span>
          <span>{a.server.name} ({a.server.environment.name})</span>
          {canEdit ? (
            <select className="ml-auto rounded border bg-background p-1" value={a.status}
              onChange={(e) => send(`/applications/${a.id}`, 'PATCH', { status: e.target.value })}>
              {statuses.map((s) => <option key={s}>{s}</option>)}
            </select>
          ) : (
            <span className="ml-auto">{a.status}</span>
          )}
          {user?.role === 'ADMIN' && (
            <button className="text-red-500" onClick={() => confirm('Supprimer ?') && send(`/applications/${a.id}`, 'DELETE')}>
              Supprimer
            </button>
          )}
        </div>
      ))}

      <div className="my-4 flex gap-3">
        <button disabled={page === 1} onClick={() => setPage(page - 1)}>Précédent</button>
        <span>Page {page} ({total} applications)</span>
        <button disabled={page * 10 >= total} onClick={() => setPage(page + 1)}>Suivant</button>
      </div>

      {canEdit && (
        <form onSubmit={create} className="flex flex-wrap gap-2">
          <input name="name" placeholder="Nom" className="rounded border p-2" required />
          <input name="version" placeholder="Version" className="rounded border p-2" required />
          <select name="serverId" className="rounded border bg-background p-2" required>
            {servers.map((s) => <option key={s.id} value={s.id}>{s.name} (#{s.id})</option>)}
          </select>
          <button className="rounded bg-blue-600 px-4 text-white">Ajouter</button>
        </form>
      )}
    </main>
  );
}