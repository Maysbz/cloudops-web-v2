'use client';

import { useCallback, useEffect, useState } from 'react';
import Navbar, { User } from '@/components/Navbar';
import { api } from '@/lib/api';

type Project = { id: number; name: string; environments: { id: number; name: string }[] };
type Person = { id: number; fullName: string };
type Team = { id: number; members: { user: Person }[] };

export default function ProjectsPage() {
  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [team, setTeam] = useState<Team | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    return api(`/projects?page=${page}&search=${encodeURIComponent(search)}`)
      .then((r) => { setProjects(r.data); setTotal(r.total); })
      .catch((e: Error) => setError(e.message));
  }, [page, search]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (user?.role === 'ADMIN') api('/users').then(setPeople).catch((e: Error) => setError(e.message));
  }, [user]);

  async function showTeam(id: number) {
    try {
      setTeam(await api(`/projects/${id}`));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function send(path: string, method: string, body?: object) {
    setError('');
    try {
      await api(path, { method, body: body && JSON.stringify(body) });
      await load();
      if (team) await showTeam(team.id);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function create(event: { preventDefault(): void; currentTarget: HTMLFormElement }) {
    event.preventDefault();
    send('/projects', 'POST', Object.fromEntries(new FormData(event.currentTarget)));
    event.currentTarget.reset();
  }

  function rename(p: Project) {
    const name = prompt('Nouveau nom', p.name);
    if (name) send(`/projects/${p.id}`, 'PATCH', { name });
  }

  function addEnvironment(projectId: number) {
    const name = prompt("Nom de l'environnement (dev, staging, prod)");
    if (name) send('/environments', 'POST', { name, projectId });
  }

  const canEdit = user?.role === 'ADMIN' || user?.role === 'DEVOPS';
  const isAdmin = user?.role === 'ADMIN';

  return (
    <main className="mx-auto max-w-5xl p-6">
      <Navbar onUser={setUser} />
      <h1 className="mb-4 text-2xl font-bold">Projets</h1>
      <input className="mb-4 rounded border p-2" placeholder="Rechercher par nom" value={search}
        onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
      {error && <p className="mb-3 text-red-500">{error}</p>}

      {projects.map((p) => (
        <div key={p.id} className="mb-2 rounded border p-3">
          <div className="flex flex-wrap items-center gap-3">
            <strong>{p.name}</strong>
            <span>{p.environments.map((e) => e.name).join(', ') || 'Aucun environnement'}</span>
            <span className="ml-auto" />
            <button onClick={() => showTeam(p.id)}>Équipe</button>
            {canEdit && <button onClick={() => addEnvironment(p.id)}>+ Environnement</button>}
            {canEdit && <button onClick={() => rename(p)}>Renommer</button>}
            {isAdmin && (
              <button className="text-red-500" onClick={() => confirm('Supprimer ?') && send(`/projects/${p.id}`, 'DELETE')}>
                Supprimer
              </button>
            )}
          </div>

          {team?.id === p.id && (
            <div className="mt-3 border-t pt-3">
              {team.members.length === 0 && <p>Aucun membre.</p>}
              {team.members.map((m) => (
                <p key={m.user.id}>
                  {m.user.fullName}{' '}
                  {isAdmin && (
                    <button className="text-red-500" onClick={() => send(`/projects/${p.id}/members/${m.user.id}`, 'DELETE')}>
                      Retirer
                    </button>
                  )}
                </p>
              ))}
              {isAdmin && (
                <select className="mt-2 rounded border bg-background p-1" value=""
                  onChange={(e) => send(`/projects/${p.id}/members`, 'POST', { userId: Number(e.target.value) })}>
                  <option value="">Ajouter un membre...</option>
                  {people.map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}
                </select>
              )}
            </div>
          )}
        </div>
      ))}

      <div className="my-4 flex gap-3">
        <button disabled={page === 1} onClick={() => setPage(page - 1)}>Précédent</button>
        <span>Page {page} ({total} projets)</span>
        <button disabled={page * 10 >= total} onClick={() => setPage(page + 1)}>Suivant</button>
      </div>

      {canEdit && (
        <form onSubmit={create} className="flex gap-2">
          <input name="name" placeholder="Nom du projet" className="rounded border p-2" required />
          <button className="rounded bg-blue-600 px-4 text-white">Créer</button>
        </form>
      )}
    </main>
  );
}