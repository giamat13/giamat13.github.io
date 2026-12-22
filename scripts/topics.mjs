// Mirrors each project's categories and multiplayer tag to its GitHub topics.
// topics.json remembers which topics the script added: only those are ever removed, and they do not feed detection.
import { TOPICS } from './categories.mjs';

export const wanted = (p) => [...p.categories.map((c) => TOPICS[c]), p.multiplayer && 'multiplayer'].filter(Boolean);

export function plan(current, managed, desired) {
  const own = current.filter((t) => !managed.includes(t));
  const next = [...new Set([...own, ...desired])].slice(0, 20); // GitHub's limit
  return { next, managed: next.filter((t) => !own.includes(t)), changed: [...next].sort().join() !== [...current].sort().join() };
}

export async function syncTopics(projects, repos, state, user, token) {
  const byName = new Map(projects.map((p) => [p.name, p]));
  let done = 0, failed = 0;
  for (const r of repos) {
    const p = byName.get(r.name);
    if (!p || r.archived || r.owner.login.toLowerCase() !== user.toLowerCase()) continue;
    const { next, managed, changed } = plan(r.topics, state[r.name] || [], wanted(p));
    if (changed) {
      const res = await fetch(`https://api.github.com/repos/${r.full_name}/topics`, {
        method: 'PUT', headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json' }, body: JSON.stringify({ names: next }),
      }).catch(() => null);
      if (!res?.ok) { failed++; continue; }
      done++;
    }
    if (managed.length) state[r.name] = managed; else delete state[r.name];
  }
  console.log(`topics: ${done} updated, ${failed} failed`);
  return state;
}
