// www.giamat13.com -> giamat13.com (301); /p/<name> = one indexable page per project; everything else is static assets; a missing page gets 404/page.js.
import { orMissing } from './404/page.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const LABELS = { games: 'Games', garmin: 'Garmin', minecraft: 'Minecraft', claude: 'Claude tools', pc: 'PC tools', study: 'Study', hp: 'Harry Potter', '3d': '3D', web: 'Web tools' };
const src = (t) => (/^https?:/.test(t) ? t : `/${t}`);

// ranked by the nightly script (addSimilar), closest first
async function related(p, all, u, env) {
  const names = (await (await env.ASSETS.fetch(new URL('/similar.json', u))).json())[p.name] || [];
  return names.map((n) => all.find((x) => x.name === n)).filter(Boolean);
}

// /go?to=<repo>&from=<repo>: counts the move in Google Analytics, then redirects. Only listed projects, so it is not an open redirect.
async function go(u, env) {
  const all = await (await env.ASSETS.fetch(new URL('/projects.json', u))).json();
  const to = all.find((x) => x.name === u.searchParams.get('to'));
  if (!to) return Response.redirect('https://giamat13.com/', 302);
  const target = to.site && !to.broken ? to.site : `https://giamat13.com/p/${encodeURIComponent(to.name)}`;
  const data = { from_project: u.searchParams.get('from') || '(unknown)', to_project: to.name, position: u.searchParams.get('pos') || '', to_url: target };
  const js = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
  return new Response(`<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><title>${esc(to.title)}</title>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-7V1XBDHXDW"></script>
<script>
window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}
gtag('js',new Date());gtag('config','G-7V1XBDHXDW');
let gone=false;const go=()=>{if(!gone){gone=true;location.replace(${js(target)})}};
gtag('event','project_go',{...${js(data)},from_url:document.referrer,event_callback:go});
setTimeout(go,800); // an ad blocker must not stop the visitor
</script><a href="${esc(target)}">${esc(to.title)}</a>`, { headers: { 'content-type': 'text/html;charset=utf-8' } });
}

function page(p, all, others) {
  const d = p.description || `${p.title}, a ${p.language || 'software'} project by GIAMAT13.`;
  const img = p.art || p.thumb;
  const btn = (h, t, main) => `<a class="btn${main ? ' main' : ''}" href="${esc(h)}">${t}</a>`;
  const tags = [...(p.categories || []).filter((c) => LABELS[c]).map((c) => `<a class="t-${c}" href="/?cat=${c}">${LABELS[c]}</a>`), ...[['new', 'New', Date.now() - Date.parse(p.created) < 14 * 864e5], ['multiplayer', 'Multiplayer', p.multiplayer], ['featured', 'Featured', p.featured]].filter((t) => t[2]).map(([c, label]) => `<a class="t-${c}" href="/?cat=${c}">${label}</a>`), p.fork ? `<a class="t-fork" href="${esc(p.fork)}" title="Original source code">FORK</a>` : ''].join('');
  const more = others.slice(0, 3).map((x) => `<a class="card" href="/p/${encodeURIComponent(x.name)}">${x.thumb ? `<img src="${esc(src(x.thumb))}" alt="" loading="lazy">` : ''}<b>${esc(x.title)}</b><span>${esc(x.description || x.language)}</span></a>`).join('');
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.title)} - GIAMAT13</title><meta name="description" content="${esc(d)}">
<meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(d)}">
<meta property="og:image" content="${esc(new URL(img ? src(img) : '/og.png', 'https://giamat13.com/').href)}"><meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="https://giamat13.com/p/${encodeURIComponent(p.name)}"><link rel="icon" href="/favicon.png">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Dela+Gothic+One&family=Onest:wght@400;500;700&display=swap">
<style>
*{box-sizing:border-box}body{margin:0 auto;max-width:46rem;padding:24px 18px 64px;background:#FBFBF8;color:#233B7E;font:400 1.0625rem/1.6 Onest,system-ui,sans-serif}
a{color:inherit}h1,h2{font-family:"Dela Gothic One",Impact,sans-serif;font-weight:400;line-height:1.15;overflow-wrap:anywhere}
h1{font-size:clamp(2rem,8vw,3.5rem);margin:32px 0 8px}h2{font-size:1.4rem;margin:56px 0 12px}
.tags{display:flex;flex-wrap:wrap;gap:8px}.tags>*{padding:2px 12px;border-radius:999px;border:2px solid transparent;font-size:.9rem;text-decoration:none}.tags>.t-new{background:#C2185B;color:#fff;text-transform:uppercase;letter-spacing:.08em}.tags>.t-multiplayer{background:#1565C0;color:#fff;border-radius:4px}.tags>.t-featured{background:#FFD54F;color:#3E2723;border-color:#B8860B}.tags>.t-games{background:#6A1B9A;color:#fff;border-radius:999px 4px}.tags>.t-garmin{background:#111;color:#4FC3F7;border-radius:4px;font-family:monospace}.tags>.t-minecraft{background:#4E7D32;color:#fff;border-radius:0;border-color:#6D4C41;border-bottom-width:4px}.tags>.t-claude{background:#F6E3D7;color:#8A3B1C;border-color:#D97757}.tags>.t-pc{background:#ECEFF1;color:#263238;border-color:#546E7A;border-radius:4px}.tags>.t-study{background:#FFF8E1;color:#5D4037;border-color:#8D6E63;border-style:dashed}.tags>.t-hp{background:#740001;color:#FFD700;border-color:#D3A625;border-style:double;border-width:3px;font-family:Georgia,serif}.tags>.t-3d{background:#FF8A65;color:#2D1208;border-color:#BF360C;box-shadow:2px 2px 0 #BF360C;border-radius:4px}.tags>.t-fork{background:#24292F;color:#fff;border-radius:4px}.tags>.t-web{background:#E0F7FA;color:#006064;border-color:#00838F}
.hero{display:block;width:100%;margin:24px 0;border:2px solid #233B7E;border-radius:14px;box-shadow:6px 6px 0 #FF48B0}
.acts{display:flex;flex-wrap:wrap;gap:12px}.btn{padding:9px 20px;border:2px solid #233B7E;border-radius:999px;text-decoration:none;font-weight:500}.btn.main{background:#233B7E;color:#fff}
.more{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px}
.card{display:flex;flex-direction:column;gap:4px;padding:10px;border:2px solid #C9D0E6;border-radius:14px;text-decoration:none}.card:hover{background:#FFF3A0}
.card img{width:100%;aspect-ratio:8/5;object-fit:cover;border-radius:8px}.card span{font-size:.9rem;color:#4D5F96;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
</style>
<p><a href="/">&larr; All projects</a></p>
<h1>${esc(p.title)}</h1><div class="tags">${tags}</div>
${img ? `<img class="hero" src="${esc(src(img))}" alt="Screenshot of ${esc(p.title)}">` : ''}
<p>${esc(d)}</p>
<div class="acts">${p.site && !p.broken ? btn(p.site, 'Open site', 1) : ''}${btn(p.download, 'Download', !p.site || p.broken)}${btn(p.source, 'Source on GitHub')}</div>
${more ? `<h2>More like this</h2><div class="more">${more}</div>` : ''}</html>`;
}

// GET /api/more?project=<repo> or ?url=<live site address> -> every related project, closest first: [{ name, title, description, url, image }]. url goes through /go; the game draws it its own way
async function more(u, env) {
  const all = await (await env.ASSETS.fetch(new URL('/projects.json', u))).json();
  const name = u.searchParams.get('project'), url = u.searchParams.get('url') || '';
  const bare = (s) => s.replace(/^https?:\/\//, '').replace(/(index\.html)?\/*$/, '').toLowerCase();
  // the longest matching site wins, so a project under a shared domain beats the domain's root
  const p = name ? all.find((x) => x.name === name) : all.filter((x) => x.site && `${bare(url)}/`.startsWith(`${bare(x.site)}/`)).sort((a, b) => b.site.length - a.site.length)[0];
  const list = p ? (await related(p, all, u, env)).map((x, i) => {
    const img = x.art || x.thumb;
    const link = `https://giamat13.com/go?${new URLSearchParams({ to: x.name, from: p.name, pos: i + 1 })}`;
    return { name: x.name, title: x.title, description: x.description, url: link, image: img ? new URL(src(img), 'https://giamat13.com/').href : null };
  }) : [];
  return Response.json(list, { headers: { 'access-control-allow-origin': '*', 'cache-control': 'public, max-age=3600' } });
}

async function route(req, env) {
  const u = new URL(req.url);
  if (u.hostname.startsWith('www.')) { u.hostname = u.hostname.slice(4); return Response.redirect(u.href, 301); }
  if (u.pathname === '/api/more') return more(u, env);
  if (u.pathname === '/go') return go(u, env);
  const m = u.pathname.match(/^\/p\/([^/]+)\/?$/);
  if (!m) return env.ASSETS.fetch(req);
  const name = decodeURIComponent(m[1]);
  const all = await (await env.ASSETS.fetch(new URL('/projects.json', u))).json();
  const p = all.find((x) => x.name === name);
  if (!p) return new Response('Not found', { status: 404 });
  return new Response(page(p, all, await related(p, all, u, env)), { headers: { 'content-type': 'text/html;charset=utf-8' } });
}

export default {
  async fetch(req, env) { return orMissing(req, await route(req, env)); },
};
