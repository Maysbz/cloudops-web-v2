'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export type User = { fullName: string; role: 'ADMIN' | 'DEVOPS' | 'VIEWER' };

function logout() {
  localStorage.removeItem('token');
  window.location.assign('/login');
}

export default function Navbar({ onUser }: { onUser?: (user: User) => void }) {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    api('/auth/me')
      .then((me: User) => {
        setUser(me);
        onUser?.(me);
      })
      .catch(logout);
  }, [onUser]);

  return (
    <nav className="mb-6 flex flex-wrap items-center gap-4 whitespace-nowrap border-b pb-3">      <strong>CloudOps</strong>
      <Link href="/dashboard">Tableau de bord</Link>
      <Link href="/servers">Serveurs</Link>
      <Link href="/alerts">Alertes</Link>
      <Link href="/applications">Applications</Link>
      <Link href="/projects">Projets</Link>
      {user?.role === 'ADMIN' && <Link href="/users">Utilisateurs</Link>}
      <span className="ml-auto">{user && `${user.fullName} (${user.role})`}</span>
      <button className="rounded border px-3 py-1" onClick={logout}>Déconnexion</button>
    </nav>
  );
}