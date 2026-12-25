'use client';

import { useCallback, useEffect, useState } from 'react';
import Navbar, { User } from '@/components/Navbar';
import { api } from '@/lib/api';

type Alert = { id: number; message: string; severity: string; status: string; serverId: number; createdAt: string };
type Rule = { id: number; metric: string; threshold: number; severity: string; serverId: number };
type Server = { id: number; name: string };

export default function AlertsPage() {
  const [user, setUser] = useState<User | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [rules, setRules] = useState<Rule[]>([]);
  const [servers, setServers] = useState<Server[]>([]);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    return Promise.all([api(`/alerts${status ? `?status=${status}` : ''}`), api('/alert-rules')])
      .then(([alertList, ruleList]) => {
        setAlerts(alertList);
        setRules(ruleList);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [status]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    api('/servers?limit=100').then((r) => setServers(r.data)).catch((e: Error) => setError(e.message));
  }, []);

  async function send(path: string, options: RequestInit) {
    setError('');
    try {
      await api(path, options);
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function createRule(event: { preventDefault(): void; currentTarget: HTMLFormElement }) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    send('/alert-rules', {
      method: 'POST',
      body: JSON.stringify({
        ...values,
        threshold: Number(values.threshold),
        serverId: Number(values.serverId),
      }),
    });
  }

  const canManage = user?.role === 'ADMIN' || user?.role === 'DEVOPS';

  return (
    <main className="mx-auto max-w-5xl p-6">
      <Navbar onUser={setUser} />
      <h1 className="mb-4 text-2xl font-bold">Alertes</h1>

      <select className="mb-4 rounded border bg-background p-2" value={status}
        onChange={(e) => setStatus(e.target.value)}>
        <option value="">Toutes</option>
        <option value="OPEN">Ouvertes</option>
        <option value="ACKNOWLEDGED">Acquittées</option>
        <option value="RESOLVED">Résolues</option>
      </select>

      {error && <p className="mb-3 text-red-500">{error}</p>}
      {loading && <p>Chargement...</p>}
      {!loading && alerts.length === 0 && <p>Aucune alerte.</p>}

      {alerts.map((a) => (
        <div key={a.id} className="mb-2 flex flex-wrap items-center gap-3 rounded border p-3">
          <strong>{a.severity}</strong>
          <span>{a.message} (serveur #{a.serverId})</span>
          <span>{new Date(a.createdAt).toLocaleString('fr-FR')}</span>
          <span className="ml-auto">{a.status}</span>
          {canManage && a.status === 'OPEN' && (
            <button className="rounded border px-2" onClick={() => send(`/alerts/${a.id}/acknowledge`, { method: 'PATCH' })}>
              Acquitter
            </button>
          )}
          {canManage && a.status !== 'RESOLVED' && (
            <button className="rounded border px-2" onClick={() => send(`/alerts/${a.id}/resolve`, { method: 'PATCH' })}>
              Résoudre
            </button>
          )}
        </div>
      ))}

      <h2 className="mt-6 mb-2 font-bold">Règles de seuil</h2>
      {rules.map((r) => (
        <p key={r.id}>Serveur #{r.serverId} : {r.metric} ≥ {r.threshold}% ({r.severity})</p>
      ))}

      {canManage && (
        <form onSubmit={createRule} className="mt-4 flex flex-wrap gap-2">
          <select name="serverId" className="rounded border bg-background p-2" required>
            {servers.map((s) => <option key={s.id} value={s.id}>{s.name} (#{s.id})</option>)}
          </select>
          <select name="metric" className="rounded border bg-background p-2">
            <option>CPU</option>
            <option>RAM</option>
          </select>
          <input name="threshold" type="number" min="0" max="100" placeholder="Seuil %"
            className="rounded border p-2" required />
          <select name="severity" className="rounded border bg-background p-2">
            <option>LOW</option>
            <option>MEDIUM</option>
            <option>HIGH</option>
            <option>CRITICAL</option>
          </select>
          <button className="rounded bg-blue-600 px-4 text-white">Ajouter la règle</button>
        </form>
      )}
    </main>
  );
}