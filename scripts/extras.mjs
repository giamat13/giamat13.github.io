// Per-project extras read from the repo's raw files (no API rate limit).
const MULTI = /multi[ -]?player|(two|2)[ -]players?\b|\bco-?op\b|online ?game|רב[ -]משתתפים|שני שחקנים|מרובה משתתפים/i;
// adds "art" (the repo's own assets/thumbnail.png, used instead of a screenshot) and "multiplayer"
export async function addExtras(p, topics = [], list = []) {
  const raw = `https://raw.githubusercontent.com/${p.source.split('github.com/')[1]}/HEAD`;
  const get = (path, method) => fetch(`${raw}/${path}`, { method, signal: AbortSignal.timeout(10000) }).catch(() => null);
  if ((await get('assets/thumbnail.png', 'HEAD'))?.ok) p.art = `${raw}/assets/thumbnail.png`; else delete p.art;
  const readme = p.categories.includes('games') ? await get('README.md').then((r) => (r?.ok ? r.text() : '')) : '';
  if (list.includes(p.name) || topics.includes('multiplayer') || MULTI.test(`${p.name} ${p.description} ${readme}`)) p.multiplayer = true; else delete p.multiplayer;
}
