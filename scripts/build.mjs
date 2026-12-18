// Builds projects.json from the GitHub API + names.json. Run: node scripts/build.mjs (needs GITHUB_TOKEN for no rate limit)
import { readFileSync, writeFileSync } from 'node:fs';
const USER = 'GIAMAT13', SITE = 'giamat13.github.io';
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

const repos = [];
for (let p = 1; ; p++) {
  const page = await api(`users/${USER}/repos?type=owner&per_page=100&page=${p}`);
  repos.push(...page);
  if (page.length < 100) break;
}

const out = [];
for (const r of repos) {
  if (r.fork || r.private || r.name.toLowerCase() === SITE) continue;
  const rel = await api(`repos/${USER}/${r.name}/releases/latest`);
  const asset = rel?.assets?.[0];
  const download = asset ? asset.browser_download_url : `${r.html_url}/archive/refs/heads/${r.default_branch}.zip`;
  out.push({
    name: r.name, title: t.names?.[r.name] ?? r.name.replace(/[-_]/g, ' '),
    description: r.description ?? '', language: r.language ?? '',
    site: r.has_pages ? `https://${USER.toLowerCase()}.github.io/${r.name}/` : null,
    download, release: !!asset, source: r.html_url, pushed: r.pushed_at,
  });
}
// resolve in parallel batches
for (let i = 0; i < out.length; i += 16) await Promise.all(out.slice(i, i + 16).map(async (p) => { if (p.site) p.site = await resolveSite(p.site); }));
out.sort((a, b) => b.pushed.localeCompare(a.pushed));
writeFileSync('projects.json', JSON.stringify(out, null, 1));
// keep the count in the static HTML (tab title, share preview, headline before JS runs) in sync
const html = readFileSync('index.html', 'utf8');
writeFileSync('index.html', html.replace(/\b\d+ (things|projects)\b/g, `${out.length} $1`));
console.log(`${out.length} projects`);
