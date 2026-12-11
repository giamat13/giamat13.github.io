// Builds projects.json from the GitHub API + names.json. Run: node scripts/build.mjs (needs GITHUB_TOKEN for no rate limit)
import { readFileSync, writeFileSync } from 'node:fs';
const USER = 'GIAMAT13', SITE = 'giamat13.github.io';
const h = { 'User-Agent': 'projects-site', ...(process.env.GITHUB_TOKEN && { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }) };
const api = async (p) => { const r = await fetch(`https://api.github.com/${p}`, { headers: h }); if (!r.ok) return r.status === 404 ? null : Promise.reject(new Error(`${p}: ${r.status}`)); return r.json(); };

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
out.sort((a, b) => b.pushed.localeCompare(a.pushed));
writeFileSync('projects.json', JSON.stringify(out, null, 1));
// keep the count in the static HTML (tab title, share preview, headline before JS runs) in sync
const html = readFileSync('index.html', 'utf8');
writeFileSync('index.html', html.replace(/\b\d+ (things|projects)\b/g, `${out.length} $1`));
console.log(`${out.length} projects`);
