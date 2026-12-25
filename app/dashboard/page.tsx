'use client';

import { useEffect, useState } from 'react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import Navbar, { User } from '@/components/Navbar';
import { api } from '@/lib/api';

type Stats = {
  totals: { projects: number; servers: number; applications: number };
  availability: number;
  openAlerts: { severity: string; count: number }[];
  averages: { type: string; value: number }[];
};
type Server = { id: number; name: string };
type Metric = { type: 'CPU' | 'RAM'; value: number; recordedAt: string };
type Point = { time: string; CPU?: number; RAM?: number };

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [servers, setServers] = useState<Server[]>([]);
  const [serverId, setServerId] = useState('');
  const [history, setHistory] = useState<Metric[]>([]);
  const [tick, setTick] = useState(0);
  const [error, setError] = useState('');

  // actualisation toutes les 10 secondes
  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 10000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    api('/servers?limit=100')
      .then((result) => {
        setServers(result.data);
        setServerId(String(result.data[0]?.id ?? ''));
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  useEffect(() => {
    api('/dashboard').then(setStats).catch((e: Error) => setError(e.message));
  }, [tick]);

  useEffect(() => {
    if (!serverId) return;
    api(`/metrics/server/${serverId}/history`)
      .then(setHistory)
      .catch((e: Error) => setError(e.message));
  }, [serverId, tick]);

  async function simulate() {
    try {
      await api(`/metrics/simulate/${serverId}`, { method: 'POST' });
      setTick((t) => t + 1);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const points = new Map<string, Point>();
  history.forEach((m) => {
    const time = new Date(m.recordedAt).toLocaleTimeString('fr-FR');
    points.set(time, { ...points.get(time), time, [m.type]: m.value });
  });

  const cards = stats
    ? [
        ['Projets', stats.totals.projects],
        ['Serveurs', stats.totals.servers],
        ['Applications', stats.totals.applications],
        ['Disponibilité', `${stats.availability} %`],
        ['Alertes ouvertes', stats.openAlerts.reduce((sum, a) => sum + a.count, 0)],
        ...stats.averages.map((a) => [`${a.type} moyen 24 h`, `${a.value} %`]),
      ]
    : [];

  return (
    <main className="mx-auto max-w-5xl p-6">
      <Navbar onUser={setUser} />
      <h1 className="mb-4 text-2xl font-bold">Tableau de bord</h1>
      {error && <p className="mb-3 text-red-500">{error}</p>}
      {!stats && !error && <p>Chargement...</p>}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cards.map(([label, value]) => (
          <div key={label} className="rounded border p-4">
            <p className="text-sm">{label}</p>
            <p className="text-2xl font-bold">{value}</p>
          </div>
        ))}
      </div>

      <div className="my-6 flex flex-wrap gap-3">
        <select className="rounded border bg-background p-2" value={serverId}
          onChange={(e) => setServerId(e.target.value)}>
          {servers.map((s) => (
            <option key={s.id} value={s.id}>{s.name} (#{s.id})</option>
          ))}
        </select>
        {(user?.role === 'ADMIN' || user?.role === 'DEVOPS') && (
          <button className="rounded bg-blue-600 px-4 text-white" onClick={simulate}>
            Simuler une mesure
          </button>
        )}
      </div>

      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={[...points.values()]}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="time" />
            <YAxis domain={[0, 100]} unit="%" />
            <Tooltip />
            <Legend />
            <Line dataKey="CPU" stroke="#3b82f6" connectNulls />
            <Line dataKey="RAM" stroke="#22c55e" connectNulls />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </main>
  );
}