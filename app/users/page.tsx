'use client';

import { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import { api } from '@/lib/api';

type Account = { id: number; email: string; fullName: string; role: string };

export default function UsersPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/users').then(setAccounts).catch((e: Error) => setError(e.message));
  }, []);

  async function changeRole(id: number, role: string) {
    setError('');
    try {
      await api(`/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) });
      setAccounts(await api('/users'));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <main className="mx-auto max-w-5xl p-6">
      <Navbar />
      <h1 className="mb-4 text-2xl font-bold">Utilisateurs</h1>
      {error && <p className="mb-3 text-red-500">{error}</p>}
      {accounts.map((a) => (
        <div key={a.id} className="mb-2 flex flex-wrap items-center gap-3 rounded border p-3">
          <strong>{a.fullName}</strong>
          <span>{a.email}</span>
          <select className="ml-auto rounded border bg-background p-1" value={a.role}
            onChange={(e) => changeRole(a.id, e.target.value)}>
            <option>ADMIN</option>
            <option>DEVOPS</option>
            <option>VIEWER</option>
          </select>
        </div>
      ))}
    </main>
  );
}