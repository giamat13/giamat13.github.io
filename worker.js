// www.giamat13.com -> giamat13.com (301); /p/<name> = one indexable page per project; everything else is static assets; a missing page gets 404/page.js.
import { orMissing } from './404/page.js';
import { browserEvidence, runtimePlatforms, PLATFORMS } from './search.mjs';
import { downloadable } from './catalog.mjs';
import { cut } from './scripts/summary.mjs';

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

const jsonScript=value=>JSON.stringify(value).replace(/</g,'\\u003c');
const safeUrl=value=>{try{const u=new URL(value);return ['https:','http:'].includes(u.protocol)?u.href:''}catch{return ''}};
const btn=(h,t,main=false)=>safeUrl(h)?`<a class="btn${main?' main':''}" href="${esc(safeUrl(h))}">${esc(t)}</a>`:'';
function page(p, all, others, s = {}) {
  const intro = p.description || s.short || `${p.title}, a ${p.language || 'software'} project by GIAMAT13.`;
  const d = p.description || cut(intro, 160);
  const img = p.art || p.thumb;
  const platform=runtimePlatforms(p), browser=browserEvidence(p), live=!!safeUrl(p.site)&&!p.broken;
  const tags = [...(p.categories || []).filter(c=>LABELS[c]).map(c=>`<a class="tag t-${c}" data-category="${c}" href="/?cat=${c}">${LABELS[c]}</a>`), ...[['new','New',Date.now()-Date.parse(p.created)<14*864e5],['multiplayer','Multiplayer',p.multiplayer],['featured','Featured',p.featured]].filter(t=>t[2]).map(([c,label])=>`<a class="tag t-${c}" data-category="${c}" href="/?cat=${c}">${label}</a>`),p.fork&&safeUrl(p.fork)?`<a class="tag t-fork" href="${esc(safeUrl(p.fork))}">FORK</a>`:''].join('');
  const relatedItems=others.slice(0,6);
  const more=relatedItems.map(x=>{const visual=x.art||x.thumb;return `<a class="card" href="/p/${encodeURIComponent(x.name)}">${visual?`<img src="${esc(src(visual))}" alt="" width="320" height="200" loading="lazy" decoding="async">`:`<div class="related-placeholder" aria-hidden="true">${esc(x.title.slice(0,2).toUpperCase())}</div>`}<b dir="auto">${esc(x.title)}</b><span dir="auto">${esc(x.description||x.language)}</span></a>`}).join('');
  const canonical=`https://giamat13.com/p/${encodeURIComponent(p.name)}`;
  const date=x=>{const n=new Date(x);return Number.isNaN(n.getTime())?'—':n.toISOString().slice(0,10)};
  const info={name:p.name,title:p.title,description:p.description,source:p.source,site:p.site,broken:!!p.broken,release:!!p.release,assets:p.assets||[],download:p.download,platform,browser,created:p.created,pushed:p.pushed};
  const structured={'@context':'https://schema.org','@type':'CreativeWork',name:p.title,description:d,url:canonical,dateCreated:p.created,dateModified:p.pushed,author:{'@type':'Person',name:'GIAMAT13',url:'https://giamat13.com/'},...(img&&{image:new URL(src(img),'https://giamat13.com/').href})};
  const files=(p.assets||[]).filter(a=>safeUrl(a.url));
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.title)} - GIAMAT13</title><meta name="description" content="${esc(d)}">
<meta property="og:type" content="website"><meta property="og:url" content="${esc(canonical)}"><meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(d)}">
<meta property="og:image" content="${esc(new URL(img ? src(img) : '/og.png', 'https://giamat13.com/').href)}"><meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${esc(canonical)}"><link rel="icon" href="/favicon.png"><link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#233B7E"><script type="application/ld+json">${jsonScript(structured)}</script>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Dela+Gothic+One&family=Heebo:wght@400;500;700;900&family=Onest:wght@400;500;700&display=swap"><link rel="stylesheet" href="/detail.css">
<script>try{var p=JSON.parse(localStorage.getItem('g13:theme'));if(['light','dark','system'].includes(p))document.documentElement.dataset.theme=p;var l=JSON.parse(localStorage.getItem('g13:language'));if(l==='he'){document.documentElement.lang='he';document.documentElement.dir='rtl'}}catch{}</script>
</head><body><a class="skip-link" href="#main" data-i18n="skip">Skip to projects</a>
<header class="detail-nav"><a href="/" data-i18n="back">← All projects</a><div class="preferences"><button id="detail-language" type="button">עברית</button><select id="detail-theme" aria-label="Theme"><option value="light" data-i18n="light">Light</option><option value="dark" data-i18n="dark">Dark</option><option value="system" data-i18n="system">System</option></select></div></header>
<main id="main" tabindex="-1"><div class="detail-top"><div><h1 dir="auto">${esc(p.title)}</h1><div class="tags">${tags}</div></div><button id="detail-favorite" type="button" aria-pressed="false" class="favorite" aria-label="Save to favorites">♡</button></div>
${img?`<img class="hero" src="${esc(src(img))}" alt="${esc('Screenshot of '+p.title)}" width="800" height="500" decoding="async" fetchpriority="high">`:''}
<p class="intro" dir="auto">${esc(intro)}</p>
${live?`<p class="status" data-i18n="${browser?'playVerified':'webUnknown'}">${browser?'Browser use documented':'Website only; browser play not confirmed'}</p>`:p.broken?'<p class="status" data-i18n="websiteUnavailable">Website currently flagged unavailable</p>':''}
<div class="actions">
${live?`<a class="btn main" data-i18n="open" href="${esc(safeUrl(p.site))}">Open site</a>`:''}
${!files.length&&safeUrl(p.download)?`<a class="btn${live?'':' main'}" data-i18n="${p.release?'download':'zip'}" href="${esc(safeUrl(p.download))}">${p.release?'Download':'Source ZIP'}</a>`:''}
${safeUrl(p.source)?`<a class="btn" href="${esc(safeUrl(p.source))}" data-i18n="github">Source on GitHub</a>`:''}
<button type="button" class="btn" id="detail-share" data-i18n="share">Share project</button><span id="detail-status" role="status"></span>
</div>
<dl class="facts"><div><dt data-i18n="created">Created</dt><dd><time datetime="${esc(p.created)}">${date(p.created)}</time></dd></div><div><dt data-i18n="updated">Updated</dt><dd><time datetime="${esc(p.pushed)}">${date(p.pushed)}</time></dd></div><div><dt>Language</dt><dd>${esc(p.language||'—')}</dd></div><div><dt data-i18n="platform">Platforms</dt><dd>${platform.map(x=>esc(PLATFORMS[x])).join(' · ')||'—'}</dd></div></dl>
${files.length?`<section class="detail-section" id="downloads"><h2 data-i18n="allDownloads">All downloads</h2><p id="recommended-download" hidden></p><ul class="asset-list">${files.filter(downloadable).map(a=>`<li>${btn(a.url,a.name)}</li>`).join('')}</ul>${files.some(a=>!downloadable(a))?`<details><summary>Other release files</summary><ul class="asset-list">${files.filter(a=>!downloadable(a)).map(a=>`<li>${btn(a.url,a.name)}</li>`).join('')}</ul></details>`:''}</section>`:''}
<section class="detail-section"><h2 data-i18n="about">About this project</h2><p id="readme-state" data-i18n="loading"${s.about?' hidden':''}>Loading project information…</p><div id="readme-summary" class="readme-text" dir="auto"${s.about?'':' hidden'}>${esc(s.about||'')}</div><a id="readme-link" href="${esc(safeUrl(p.source)||'/')}" data-i18n="readme">README on GitHub</a></section>
<section class="detail-section" id="how-section" hidden><h2 data-i18n="how">How to use</h2><p id="how-text" class="readme-text" dir="auto"></p></section>
<section class="detail-section" id="gallery-section" hidden><h2 data-i18n="gallery">Gallery</h2><div id="gallery" class="gallery"></div></section>
<section class="detail-section" id="video-section" hidden><h2 data-i18n="videos">Demo videos</h2><div id="videos" class="actions"></div></section>
<section class="detail-section"><h2 data-i18n="release">Latest release</h2><p id="release-state" data-i18n="loading">Loading project information…</p><div id="release-info" hidden><h3 id="release-version" dir="auto"></h3><p id="release-date"></p><h3 data-i18n="changes">Release notes</h3><p id="release-notes" class="readme-text" dir="auto"></p></div>${safeUrl(p.source)?`<a href="${esc(safeUrl(p.source).replace(/\/$/,'')+'/releases')}" data-i18n="releasePage">View releases on GitHub</a>`:''}</section>
${more?`<section class="detail-section"><h2 data-i18n="more">More like this</h2><div class="more">${more}</div></section>`:''}
</main><script type="application/json" id="project-data">${jsonScript(info)}</script><script type="module" src="/detail.mjs"></script></body></html>`;
}

// The UI can load display metadata first and the existing keyword data separately.
// Both are projections of the nightly output: no new enrichment process or external service.
async function catalogData(u,env,index=false){
  const all=await (await env.ASSETS.fetch(new URL('/projects.json',u))).json();
  const result=index?all.map(p=>[p.source,p.search?.keywords||[]]):all.map(p=>({...p,...(p.search?{search:{topics:p.search.topics||[],platforms:p.search.platforms||[]}}:{})}));
  return Response.json(result,{headers:{'cache-control':'public, max-age=120, stale-while-revalidate=300'}});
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
  if(u.pathname==='/api/catalog')return catalogData(u,env);
  if(u.pathname==='/api/search-index')return catalogData(u,env,true);
  if (u.pathname === '/api/more') return more(u, env);
  if (u.pathname === '/go') return go(u, env);
  const m = u.pathname.match(/^\/p\/([^/]+)\/?$/);
  if (!m) return env.ASSETS.fetch(req);
  let name;try{name=decodeURIComponent(m[1])}catch{return new Response('Not found',{status:404})}
  const all = await (await env.ASSETS.fetch(new URL('/projects.json', u))).json();
  const p = all.find((x) => x.name === name);
  if (!p) return new Response('Not found', { status: 404 });
  // written by the nightly script; the page still works without it
  const summaries = await env.ASSETS.fetch(new URL('/summaries.json', u)).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  return new Response(page(p, all, await related(p, all, u, env), summaries[p.name]), { headers: { 'content-type': 'text/html;charset=utf-8' } });
}

export default {
  async fetch(req, env) { return orMissing(req, await route(req, env)); },
};

