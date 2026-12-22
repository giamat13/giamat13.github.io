// www.giamat13.com -> giamat13.com (301); /p/<name> = one indexable page per project; everything else is static assets.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const LABELS = { games: 'Games', garmin: 'Garmin', minecraft: 'Minecraft', claude: 'Claude tools', ai: 'AI', pc: 'PC tools', study: 'Study', hp: 'Harry Potter', '3d': '3D', web: 'Web tools' };
const src = (t) => (/^https?:/.test(t) ? t : `/${t}`);

// picked by the nightly script (addSimilar)
const related = (p, all) => (p.similar || []).map((n) => all.find((x) => x.name === n)).filter(Boolean);

function page(p, all) {
  const d = p.description || `${p.title}, a ${p.language || 'software'} project by GIAMAT13.`;
  const img = p.art || p.thumb;
  const btn = (h, t, main) => `<a class="btn${main ? ' main' : ''}" href="${esc(h)}">${t}</a>`;
  const tags = [...(p.categories || []).filter((c) => LABELS[c]).map((c) => `<a href="/?cat=${c}">${LABELS[c]}</a>`), ...(p.multiplayer ? ['<span>Multiplayer</span>'] : [])].join('');
  const more = related(p, all).map((x) => `<a class="card" href="/p/${encodeURIComponent(x.name)}">${x.thumb ? `<img src="${esc(src(x.thumb))}" alt="" loading="lazy">` : ''}<b>${esc(x.title)}</b><span>${esc(x.description || x.language)}</span></a>`).join('');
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
.tags{display:flex;flex-wrap:wrap;gap:8px}.tags>*{padding:2px 12px;border-radius:999px;background:#FFBFE1;font-size:.9rem;text-decoration:none}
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

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.hostname.startsWith('www.')) { u.hostname = u.hostname.slice(4); return Response.redirect(u.href, 301); }
    const m = u.pathname.match(/^\/p\/([^/]+)\/?$/);
    if (!m) return env.ASSETS.fetch(req);
    const name = decodeURIComponent(m[1]);
    const all = await (await env.ASSETS.fetch(new URL('/projects.json', u))).json();
    const p = all.find((x) => x.name === name);
    if (!p) return new Response('Not found', { status: 404 });
    return new Response(page(p, all), { headers: { 'content-type': 'text/html;charset=utf-8' } });
  },
};
