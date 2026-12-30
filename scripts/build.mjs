// Builds projects.json from the GitHub API + names.json. Run: node scripts/build.mjs (needs GITHUB_TOKEN for no rate limit)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { categorize } from './categories.mjs';
import { syncTopics } from './topics.mjs';
import { addExtras, addSimilar, checkSite, feed } from './extras.mjs';
import { buildSearchData } from '../search.mjs';
import { summarize } from './summary.mjs';
const USER = 'GIAMAT13';
const h = { 'User-Agent': 'projects-site', ...(process.env.GITHUB_TOKEN && { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }) };
const api = async (p) => { const r = await fetch(`https://api.github.com/${p}`, { headers: h }); if (!r.ok) return r.status === 404 ? null : Promise.reject(new Error(`${p}: ${r.status}`)); return r.json(); };

// A moved project leaves a redirect page on its github.io URL (HTTP redirect, <meta refresh> or location.replace);
// link straight to the new address. Any failure keeps the github.io URL.
const JS_REDIR = /location\.(?:replace|assign)\(\s*['"](https?:\/\/[^'"]+)['"]|location\.href\s*=\s*['"](https?:\/\/[^'"]+)['"]/;
const META_REDIR = /<meta[^>]+http-equiv=["']?refresh["']?[^>]*content=["'][^"']*url=\s*(https?:\/\/[^"'\s>]+)/i;
async function resolveSite(url) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(10000), headers: { 'User-Agent': 'projects-site' } });
    if (!r.ok) return url;
    const o = new URL(url);
    const to = (u) => { const n = new URL(u); return n.origin !== o.origin ? n.origin + (n.pathname === '/' ? '/' : n.pathname) : url; };
    if (new URL(r.url).origin !== o.origin) return to(r.url);
    const body = (await r.text()).slice(0, 20000);
    const m = body.match(JS_REDIR) || body.match(META_REDIR);
    return m ? to(m[1] || m[2]) : url;
  } catch { return url; }
}

const t = JSON.parse(readFileSync('names.json', 'utf8'));
const { repos: overrides, add = {}, remove = {}, featured = [], multiplayer = [], notMultiplayer = [] } = JSON.parse(readFileSync('categories.json', 'utf8'));

const ME = [USER.toLowerCase()]; // add more login names here if you commit from other accounts
const MIN_SHARE = 0.1; // someone else's repo is listed only if my commits are at least this share of all commits

const repos = [];
for (let p = 1; ; p++) {
  const page = await api(`users/${USER}/repos?type=owner&per_page=100&page=${p}`);
  repos.push(...page.filter((r) => !r.private));
  if (page.length < 100) break;
}

// the list endpoint does not say what a fork was forked from
for (const [i, r] of repos.entries()) if (r.fork) repos[i] = (await api(`repos/${r.full_name}`)) ?? r;

// repos of other people / organisations where I committed
// The search API returns at most 1000 commits per query and my own repos alone have far more, so they are excluded
// (all listed above); while the rest still does not fit, the orgs found are excluded too (all their repos are listed below).
const seen = new Set(repos.map((r) => r.full_name.toLowerCase()));
const cand = new Set(), orgs = new Set(); // orgs are found by themselves from my commits, no list to maintain
// whatever was listed last time stays a candidate, so a failed or partial search never drops a project
for (const p of existsSync('projects.json') ? JSON.parse(readFileSync('projects.json', 'utf8')) : []) cand.add(p.source.replace('https://github.com/', ''));
for (const me of ME) for (;;) {
  const q = [`author:${me}`, ...[USER, ...orgs].map((o) => `-user:${o}`)].join('+');
  const known = orgs.size;
  let total = 0;
  for (let p = 1; p <= 10; p++) {
    const res = await api(`search/commits?q=${q}&per_page=100&page=${p}`).catch((e) => console.warn(`search incomplete: ${e.message}`));
    for (const c of res?.items ?? []) { cand.add(c.repository.full_name); if (c.repository.owner.type === 'Organization') orgs.add(c.repository.owner.login); }
    total = res?.total_count ?? total;
    if (!res || res.items.length < 100) break;
    await new Promise((r) => setTimeout(r, 2500)); // search API: 30 requests/minute
  }
  if (total <= 1000 || orgs.size === known) break;
}
// an org I committed in: all its public repos are candidates, kept by the share rule
for (const org of orgs) for (let p = 1; ; p++) {
  const page = (await api(`orgs/${org}/repos?type=public&per_page=100&page=${p}`)) ?? [];
  for (const r of page) if (!r.fork) cand.add(r.full_name);
  if (page.length < 100) break;
}
for (const full of cand) {
  if (seen.has(full.toLowerCase()) || ME.includes(full.split('/')[0].toLowerCase())) continue;
  const [r, con] = await Promise.all([api(`repos/${full}`), api(`repos/${full}/contributors?per_page=100`)]);
  if (!r || r.private || !con?.length || seen.has(r.full_name.toLowerCase())) continue; // a renamed repo answers under its new name
  const mine = con.filter((c) => ME.includes(c.login.toLowerCase())).reduce((n, c) => n + c.contributions, 0);
  if (mine / con.reduce((n, c) => n + c.contributions, 0) >= MIN_SHARE) { repos.push(r); seen.add(r.full_name.toLowerCase()); }
}

const topicState = existsSync('topics.json') ? JSON.parse(readFileSync('topics.json', 'utf8')) : {};
const ownTopics = (r) => (r.topics ?? []).filter((t) => !topicState[r.name]?.includes(t)); // without the ones the script added

const out = [];
for (const r of repos) {
  const rel = await api(`repos/${r.full_name}/releases/latest`);
  const assets = (rel?.assets ?? []).map(({ name, browser_download_url }) => ({ name, url: browser_download_url }));
  const home = /^https?:\/\//.test(r.homepage?.trim() ?? '') ? r.homepage.trim() : r.homepage?.trim() ? `https://${r.homepage.trim()}` : '';
  const download = assets.length ? assets[0].url : `${r.html_url}/archive/refs/heads/${r.default_branch}.zip`;
  out.push({
    name: r.name, title: t.names?.[r.name] ?? r.name.replace(/[-_]/g, ' '),
    description: r.description ?? '', language: r.language ?? '',
    categories: categorize({ name: r.name, description: r.description ?? '', language: r.language ?? '', topics: ownTopics(r) }, overrides, add, remove),
    // the repo's About > Website wins; otherwise the GitHub Pages URL (checked for redirects below)
    site: home || (r.has_pages ? `https://${r.owner.login.toLowerCase()}.github.io/${r.name}/` : null), fromHome: !!home && !/\.github\.io(\/|$)/.test(home),
    download, release: !!assets.length, ...((featured.includes(r.name) || ownTopics(r).includes('featured')) && { featured: true }), ...(assets.length && { assets }), source: r.html_url, ...(r.source && { fork: r.source.html_url }), pushed: r.pushed_at, created: r.created_at,
  });
}
const texts = new Map(out.map((p) => [p.name, '']));
const readmes = new Map();
const topicsOf = new Map(repos.map((r) => [r.name, ownTopics(r)]));
for (let i = 0; i < out.length; i += 16) await Promise.all(out.slice(i, i + 16).map(async (p) => { const readme = await addExtras(p, topicsOf.get(p.name), multiplayer, notMultiplayer); readmes.set(p.name, readme); texts.set(p.name, readme); }));
// resolve in parallel batches
for (let i = 0; i < out.length; i += 16) await Promise.all(out.slice(i, i + 16).map(async (p) => { if (p.site && !p.fromHome) p.site = await resolveSite(p.site); }));
for (let i = 0; i < out.length; i += 16) await Promise.all(out.slice(i, i + 16).map(async (p) => { texts.set(p.name, `${texts.get(p.name)} ${await checkSite(p)}`); }));
const manual = existsSync('descriptions.json') ? JSON.parse(readFileSync('descriptions.json', 'utf8')) : {};
const summaries = {};
for (const p of out) {
  const s = summarize(p, readmes.get(p.name), manual, p.siteDescription);
  if (s) summaries[p.name] = s;
  delete p.siteDescription;
  delete p.fromHome;
  // Reuse the README and visible site text already retrieved for similar.json.
  // The directory's own site lists every project; indexing it would match unrelated queries.
  p.search = buildSearchData(p, p.name.toLowerCase() === 'giamat13.github.io' ? '' : texts.get(p.name), topicsOf.get(p.name));
}
// its own file: the home page does not need it
writeFileSync('summaries.json', JSON.stringify(summaries, null, 1));
writeFileSync('similar.json', JSON.stringify(addSimilar(out, texts)));
if (process.env.TOPICS_TOKEN) writeFileSync('topics.json', JSON.stringify(await syncTopics(out, repos, topicState, USER, process.env.TOPICS_TOKEN), null, 1));
out.sort((a, b) => b.pushed.localeCompare(a.pushed));
writeFileSync('projects.json', JSON.stringify(out, null, 1));
// keep the count in the static HTML (tab title, share preview, headline before JS runs) in sync
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// crawlable copy of the list for Google (client JS replaces it on load)
const ssr = `<!--ssr--><ul>${out.map((p) => `<li><a href="/p/${encodeURIComponent(p.name)}">${esc(p.title)}</a>${p.description ? ` - ${esc(p.description)}` : ''}</li>`).join('')}</ul><!--/ssr-->`;
const html = readFileSync('index.html', 'utf8')
  .replace(/\b\d+ (things|projects)\b/g, `${out.length} $1`)
  .replace(/<!--ssr-->[\s\S]*?<!--\/ssr-->|(?<=id="root">)(?=<\/main>)/, ssr);
writeFileSync('index.html', html);
writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['', ...out.map((p) => `p/${encodeURIComponent(p.name)}`)].map((u) => `<url><loc>https://giamat13.com/${u}</loc></url>`).join('')}</urlset>\n`);
writeFileSync('feed.xml', feed(out));
console.log(`${out.length} projects`);

