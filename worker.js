// www.giamat13.com -> giamat13.com (301); /p/<name> = one indexable page per project; everything else is static assets.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.hostname.startsWith('www.')) { u.hostname = u.hostname.slice(4); return Response.redirect(u.href, 301); }
    const m = u.pathname.match(/^\/p\/([^/]+)\/?$/);
    if (!m) return env.ASSETS.fetch(req);
    const name = decodeURIComponent(m[1]);
    const p = (await (await env.ASSETS.fetch(new URL('/projects.json', u))).json()).find((x) => x.name === name);
    if (!p) return new Response('Not found', { status: 404 });
    const d = p.description || `${p.title}, a ${p.language || 'software'} project by GIAMAT13.`;
    const link = (h, t) => `<li><a href="${esc(h)}">${t}</a></li>`;
    return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.title)} - GIAMAT13</title><meta name="description" content="${esc(d)}">
<link rel="canonical" href="https://giamat13.com/p/${encodeURIComponent(p.name)}"><link rel="icon" href="/favicon.png">
<body style="font:18px/1.5 system-ui;max-width:40rem;margin:2rem auto;padding:0 1rem"><p><a href="/">&larr; All projects</a></p>
<h1>${esc(p.title)}</h1><p>${esc(d)}</p><ul>${p.site ? link(p.site, 'Open site') : ''}${link(p.download, 'Download')}${link(p.source, 'Source on GitHub')}</ul></html>`,
      { headers: { 'content-type': 'text/html;charset=utf-8' } });
  },
};
