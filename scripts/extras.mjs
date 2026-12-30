// Per-project extras read from the repo's raw files (no API rate limit).
const MULTI = /multi[ -]?player|(two|2)[ -]players?\b|\bco-?op\b|online ?game|רב[ -]משתתפים|שני שחקנים|מרובה משתתפים/i;
// adds "art" (the repo's own assets/thumbnail.png, used instead of a screenshot) and "multiplayer"
export async function addExtras(p, topics = [], list = [], not = []) {
  const raw = `https://raw.githubusercontent.com/${p.source.split('github.com/')[1]}/HEAD`;
  const get = (path, method) => fetch(`${raw}/${path}`, { method, signal: AbortSignal.timeout(10000) }).catch(() => null);
  if ((await get('assets/thumbnail.png', 'HEAD'))?.ok) p.art = `${raw}/assets/thumbnail.png`; else delete p.art;
  const readme = await get('README.md').then((r) => (r?.ok ? r.text() : ''));
  if (!not.includes(p.name) && (list.includes(p.name) || topics.includes('multiplayer') || MULTI.test(`${p.name} ${p.description} ${p.categories.includes('games') ? readme : ''}`))) p.multiplayer = true; else delete p.multiplayer;
  return readme;
}

// RSS 2.0 of the 30 newest repos
export function feed(projects) {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const items = [...projects].sort((a, b) => b.created.localeCompare(a.created)).slice(0, 30).map((p) => {
    const url = `https://giamat13.com/p/${encodeURIComponent(p.name)}`;
    return `<item><title>${esc(p.title)}</title><link>${url}</link><guid>${url}</guid><pubDate>${new Date(p.created).toUTCString()}</pubDate><description>${esc(p.description)}</description></item>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>GIAMAT13 - new projects</title><link>https://giamat13.com/</link><description>New projects by GIAMAT13</description>\n${items.join('\n')}\n</channel></rss>\n`;
}

// "broken" = the live site answers with an error. Checked at night: the page itself cannot read another domain's status.
export async function checkSite(p) {
  const r = p.site && await fetch(p.site, { signal: AbortSignal.timeout(10000) }).catch(() => null);
  if (p.site && (!r || [404, 410].includes(r.status) || r.status >= 500)) p.broken = true; else delete p.broken;
  const html = r?.ok ? await r.text().catch(() => '') : '';
  // only my own pages describe the project: a store or video page would describe itself
  const own = p.site && /(^|\.)(github\.io|giamat13\.com)$/.test(new URL(p.site).hostname);
  const meta = own && html.match(/<meta[^>]+name=["']description["'][^>]*content=(["'])(.*?)\1/i);
  if (meta) p.siteDescription = meta[2].replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&'); else delete p.siteDescription;
  // the page's visible text says what it is, even when the repo has no description
  return html.replace(/<(script|style|svg)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ');
}

const STOP = new Set('the and for with you your are this that from can not all new use one into how its has have will was run see get set out a an of to in on is it or by be as at http https github com www project app web site html css javascript python file files code install license mit readme giamat giamat13 garmin monkey watch connect iq minecraft claude skill game games play google sign login password account של את על עם או זה לא כל אם יש הוא אני כדי גם רק משחק התחבר התחברות שם שלך כאן לחץ בחר הגדרות'.split(' '));
const words = (s) => (s.toLowerCase().match(/[a-z\u05d0-\u05ea][a-z0-9\u05d0-\u05ea]{1,}/g) || []).filter((w) => !STOP.has(w));

// a finer kind than the category: what a visitor who liked one would look for in another
const GENRES = [/\b(space|shooter|shoot|arcade|snake|pong|drone|racer|racing|runner|dodge|jump|parkour|bomb|asteroids?)\b|חללית|יריות/, /\b(chess|puzzle|2048|tetris|trivia|password game|maze|board game)\b|rock[ -]paper/,
  /simulat|\bsim\b|\b(flight|physics|factory|tycoon)\b|life sim/, /first.person|open.world|\bsurvival\b|three\.?js|\bunity\b|3d (game|world|village)|עולם פתוח/, /\b(learn\w*|math|kids|homework|school|study)\b|music notes|לימוד/, /calculator|converter|\bcalc\b|מחשבון/];

// returns { name: every related project, closest first }: same kind of thing (categories) and same subject (words of the name, description, README and page)
export function addSimilar(projects, texts) {
  const docs = projects.map((p) => {
    const tf = new Map();
    const add = (s, weight) => words(s).slice(0, 400).forEach((w) => tf.set(w, (tf.get(w) || 0) + weight));
    add(`${p.title} ${p.description}`, 4);
    add(texts.get(p.name) || '', 1);
    return tf;
  });
  const df = new Map();
  for (const d of docs) for (const w of d.keys()) df.set(w, (df.get(w) || 0) + 1);
  const vectors = docs.map((d) => {
    const v = new Map([...d].filter(([w]) => df.get(w) > 1 && df.get(w) < projects.length / 4).map(([w, n]) => [w, (1 + Math.log(n)) * Math.log(projects.length / df.get(w))]));
    const len = Math.hypot(...v.values()) || 1;
    for (const [w, x] of v) v.set(w, x / len);
    return v;
  });
  const cats = (p) => p.categories.filter((c) => c !== 'other');
  const genres = projects.map((p) => {
    // name, description and the opening lines say the genre; deeper text mentions words in passing
    const head = `${p.name.replace(/[-_]/g, ' ')} ${p.title} ${p.description} ${(texts.get(p.name) || '').slice(0, 400)}`.toLowerCase();
    return GENRES.map((g, i) => (g.test(head) ? i : -1)).filter((i) => i >= 0);
  });
  return Object.fromEntries(projects.map((p, i) => [p.name, projects.map((x, j) => {
      const shared = cats(p).filter((c) => cats(x).includes(c)).length;
      // someone who liked a game wants a game: never leave the project's kinds
      if (i === j || x.broken || (cats(p).length && !shared)) return null;
      let text = 0;
      for (const [w, n] of vectors[i]) text += n * (vectors[j].get(w) || 0);
      const genre = genres[i].filter((g) => genres[j].includes(g)).length / (new Set([...genres[i], ...genres[j]]).size || 1);
      const score = 0.6 * text + 0.5 * genre + 0.5 * (shared / (new Set([...cats(p), ...cats(x)]).size || 1)) + (p.language === x.language ? 0.03 : 0) + (p.multiplayer && x.multiplayer ? 0.05 : 0) + (!!p.site === !!x.site ? 0.05 : 0);
      return { name: x.name, score };
    }).filter(Boolean).sort((a, b) => b.score - a.score).map((x) => x.name)]));
}
