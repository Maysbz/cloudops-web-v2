'use client';

import { useCallback, useEffect, useState } from 'react';
import Navbar, { User } from '@/components/Navbar';
import { api } from '@/lib/api';

type Server = {
  id: number; name: string; provider: string; region: string;
  cpu: number; ram: number; storage: number; ipAddress: string; status: string;
};
type Environment = { id: number; name: string };

const fields = [
  ['name', 'Nom', 'text'], ['provider', 'Fournisseur', 'text'], ['region', 'Région', 'text'],
  ['cpu', 'CPU', 'number'], ['ram', 'RAM (Go)', 'number'], ['storage', 'Stockage (Go)', 'number'],
  ['ipAddress', 'Adresse IP', 'text'],
];

export default function ServersPage() {
  const [user, setUser] = useState<User | null>(null);
  const [servers, setServers] = useState<Server[]>([]);
  const [environments, setEnvironments] = useState<Environment[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    return api(`/servers?page=${page}&limit=10&search=${encodeURIComponent(search)}`)
      .then((result) => {
        setServers(result.data);
        setTotal(result.total);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [page, search]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    api('/environments').then(setEnvironments).catch((e: Error) => setError(e.message));
  }, []);

  async function create(event: { preventDefault(): void; currentTarget: HTMLFormElement }) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    setError('');
    try {
      await api('/servers', {
        method: 'POST',
        body: JSON.stringify({
          ...values,
          cpu: Number(values.cpu),
          ram: Number(values.ram),
          storage: Number(values.storage),
          environmentId: Number(values.environmentId),
        }),
      });
      form.reset();
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function remove(id: number) {
    if (!confirm('Supprimer ce serveur ?')) return;
    setError('');
    try {
      await api(`/servers/${id}`, { method: 'DELETE' });
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const canCreate = user?.role === 'ADMIN' || user?.role === 'DEVOPS';

  return (
    <main className="mx-auto max-w-5xl p-6">
      <Navbar onUser={setUser} />
      <h1 className="mb-4 text-2xl font-bold">Serveurs</h1>

      <input className="mb-4 rounded border p-2" placeholder="Rechercher par nom"
        value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />

      {error && <p className="mb-3 text-red-500">{error}</p>}
      {loading && <p>Chargement...</p>}

      <div className="overflow-x-auto">
        <table className="w-full text-left [&_td]:px-2 [&_th]:px-2">
          <thead>
            <tr className="border-b">
              <th>Nom</th><th>Fournisseur</th><th>Région</th><th>CPU</th>
              <th>RAM</th><th>Stockage</th><th>IP</th><th>Statut</th><th />
            </tr>
          </thead>
          <tbody>
            {servers.map((s) => (
              <tr key={s.id} className="border-b">
                <td className="py-2">{s.name}</td><td>{s.provider}</td><td>{s.region}</td>
                <td>{s.cpu}</td><td>{s.ram}</td><td>{s.storage}</td>
                <td>{s.ipAddress}</td><td>{s.status}</td>
                <td>
                  {user?.role === 'ADMIN' && (
                    <button className="text-red-500" onClick={() => remove(s.id)}>Supprimer</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="my-4 flex gap-3">
        <button disabled={page === 1} onClick={() => setPage(page - 1)}>Précédent</button>
        <span>Page {page} ({total} serveurs)</span>
        <button disabled={page * 10 >= total} onClick={() => setPage(page + 1)}>Suivant</button>
      </div>

      {canCreate && (
        <form onSubmit={create} className="grid gap-2 sm:grid-cols-2">
          <h2 className="font-bold sm:col-span-2">Nouveau serveur</h2>
          {fields.map(([name, label, type]) => (
            <input key={name} name={name} type={type} placeholder={label}
              className="rounded border p-2" required />
          ))}
          <select name="environmentId" className="rounded border bg-background p-2" required>
            {environments.map((env) => (
              <option key={env.id} value={env.id}>{env.name} (#{env.id})</option>
            ))}
          </select>
          <button className="rounded bg-blue-600 p-2 text-white sm:col-span-2">Ajouter</button>
        </form>
      )}
    </main>
  );
}