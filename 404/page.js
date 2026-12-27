// The shared 404 page: drawing, colors and layout. Used by empty/ (every *.giamat13.com), by test/
// (test.<site>.giamat13.com) and by /worker.js (giamat13.com itself). A push that changes this folder redeploys all three.

const flat = (s) => s.replace(/\n\s*/g, '');

// one arm of the swirl behind the boot
function spiral(phase) {
  const a = [], b = [], n = 70;
  for (let i = 0; i <= n; i++) {
    const t = i / n, r = 70 + 230 * t, th = phase + 1.35 * 2 * Math.PI * t * .55, w = 17 * Math.sin(Math.PI * Math.min(1, t * 1.02)) + .5;
    a.push((300 + (r + w) * Math.cos(th)).toFixed(0) + ' ' + (300 + (r + w) * Math.sin(th)).toFixed(0));
    b.push((300 + (r - w) * Math.cos(th)).toFixed(0) + ' ' + (300 + (r - w) * Math.sin(th)).toFixed(0));
  }
  return 'M' + a.concat(b.reverse()).join('L') + 'Z';
}
const SWIRL = ['yellow', 'pink-wash', 'yellow', 'pink', 'yellow', 'pink-wash']
  .map((c, k) => `<path d="${spiral(k * Math.PI / 3)}" fill="var(--${c})"/>`).join('');

const BODY = 'M116 80C150 66 206 66 238 78C233 122 232 164 242 194C264 220 322 222 342 260C351 278 350 292 347 306L110 306C104 262 124 176 116 80Z';
const SOLE = 'M100 300H352C358 318 354 334 340 336H226L212 324H188V352H104C98 336 98 316 100 300Z';
const BOOT = flat(`
  <g fill="var(--pink)" transform="translate(11 9)"><path d="${BODY}"/><path d="${SOLE}"/></g>
  <path d="${BODY}" fill="#fff" stroke="var(--ink)" stroke-width="7" stroke-linejoin="round"/>
  <path d="M110 306C107 286 108 268 112 246C140 240 160 262 166 306Z" fill="var(--pink-wash)" stroke="var(--ink)" stroke-width="5"/>
  <path d="M270 224C262 246 264 280 276 306H347C350 292 351 278 342 260C328 234 298 226 270 224Z" fill="var(--yellow)" stroke="var(--ink)" stroke-width="5" stroke-linejoin="round"/>
  <ellipse cx="177" cy="78" rx="61" ry="13" fill="var(--ink)"/>
  <path d="${SOLE}" fill="var(--ink)" stroke="var(--ink)" stroke-width="6" stroke-linejoin="round"/>
  <g fill="none" stroke="var(--ink)" stroke-width="6" stroke-linecap="round">
    <path d="M196 118L238 128M194 148L236 158M198 178L242 190M212 206L262 212"/>
    <path d="M196 118C176 100 168 128 150 122M196 118C186 140 166 132 160 152"/>
  </g>
  <g transform="rotate(-9 150 196)">
    <rect x="128" y="176" width="42" height="38" rx="4" fill="var(--yellow)" stroke="var(--ink)" stroke-width="4"/>
    <path d="M122 184h12M122 204h12M164 184h12M164 204h12" stroke="var(--ink)" stroke-width="4" stroke-linecap="round"/>
  </g>
  <path d="M298 252q12-8 24 4" fill="none" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/>`);

const css = (extra) => flat(`
  :root{color-scheme:light;--paper:#FBFBF8;--ink:#233B7E;--ink-soft:#4D5F96;--pink:#FF48B0;--pink-wash:#FFBFE1;--yellow:#FFF3A0}
  *{box-sizing:border-box}
  body{margin:0;min-height:100vh;min-height:100svh;background:var(--paper);color:var(--ink);font:400 1.125rem/1.55 Onest,Heebo,system-ui,sans-serif;overflow-x:hidden}
  main{max-width:1120px;min-height:100vh;min-height:100svh;margin:auto;padding:28px;display:grid;grid-template-columns:1fr 1fr;gap:0 24px;align-items:center}
  h1{position:relative;isolation:isolate;margin:0;font:400 clamp(5.5rem,17vw,12rem)/1 "Dela Gothic One",Impact,sans-serif;letter-spacing:-.02em}
  h1::before{content:"404";position:absolute;inset:0;z-index:-1;color:var(--pink);transform:translate(.05em,.045em)}
  p{margin:20px 0 0;max-width:34ch;overflow-wrap:anywhere}
  .key{position:relative;display:block;color:inherit;text-decoration:none;text-align:center;-webkit-tap-highlight-color:transparent}
  .key:focus-visible{outline:3px solid var(--pink);outline-offset:4px;border-radius:24px}
  .art{position:relative;display:block;width:min(100%,520px);margin:auto;aspect-ratio:1}
  .art svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
  .boot{padding:17%;animation:bob 4s ease-in-out infinite}
  .swirl{animation:turn 40s linear infinite}
  ${extra}
  .label{position:relative;display:inline-block;margin-top:-34px;padding:12px 24px 13px;border:3px solid var(--ink);border-radius:14px;background:#fff;box-shadow:6px 6px 0 var(--pink);transform:rotate(-2deg)}
  .label b{display:block;font:700 1.6rem/1.25 Heebo,Onest,sans-serif}
  .label span{display:block;font:500 1.05rem/1.4 Heebo,Onest,sans-serif;color:var(--ink-soft)}
  .key:hover .label{background:var(--yellow)}
  .go .swirl{animation:turn .7s linear infinite}
  .go .art{transition:transform .75s cubic-bezier(.6,0,.9,.4),opacity .75s ease-in;transform:rotate(540deg) scale(.05);opacity:0}
  @keyframes bob{50%{transform:translateY(-10px) rotate(-3deg)}}
  @keyframes turn{to{transform:rotate(360deg)}}
  @media(max-width:760px){
    main{grid-template-columns:1fr;align-content:center;gap:4px;padding:24px 20px 36px;text-align:center}
    p{margin:12px auto 0}
    .art{width:min(88vw,46svh)}
  }
  @media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}`);

// title, home (where the boot takes you), text (the line under 404), hint (small Hebrew line on the label);
// optional: tag (html above the 404), style (extra css), script (extra js)
export const page = ({ title, home, text, hint, tag = '', style = '', script = '' }) => flat(`
  <!doctype html><html lang="en"><head><meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="noindex"><meta name="theme-color" content="#FBFBF8">
  <title>${title} - GIAMAT13</title>
  <link rel="icon" href="https://giamat13.com/favicon.png">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Dela+Gothic+One&family=Heebo:wght@500;700&family=Onest:wght@400;500;700&display=swap">
  <style>${css(style)}</style></head><body><main>
  <div>${tag}<h1>404</h1><p>${text}</p></div>
  <a class="key" href="${home}">
    <span class="art">
      <svg class="swirl" viewBox="0 0 600 600" aria-hidden="true">${SWIRL}</svg>
      <svg class="boot" viewBox="70 40 310 330" aria-hidden="true">${BOOT}</svg>
    </span>
    <span class="label" lang="he" dir="rtl"><b>זה מפתח מעבר</b><span>${hint}</span></span>
  </a></main>
  <script>${script}
    var k=document.querySelector(".key");
    k.addEventListener("click",function(e){
      if(e.metaKey||e.ctrlKey||e.shiftKey||matchMedia("(prefers-reduced-motion:reduce)").matches)return;
      e.preventDefault();
      k.classList.add("go");
      setTimeout(function(){location.href=k.href},700)
    });
    addEventListener("pageshow",function(){k.classList.remove("go")});
  </script></body></html>`);

export const headers = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' };

// The page for a missing address inside an existing site: the boot leads to that site's own home page.
export const missingPage = (host) => {
  const name = host.replace(/\.?giamat13\.com$/, '');
  return page({
    title: '404',
    home: `https://${host}/`,
    text: 'There is no page at <b id="host">this address</b>.',
    hint: name ? `נוגעים בו ומגיעים לדף הבית של <bdi>${name}</bdi>` : 'נוגעים בו ומגיעים לדף הבית',
    style: '.label{max-width:100%}.label span{overflow-wrap:anywhere}',
    script: 'var a=location.pathname;try{a=decodeURI(a)}catch(e){}a=location.hostname+a;document.getElementById("host").textContent=a.length>90?a.slice(0,90)+"…":a;',
  });
};

// Swaps a site's bare 404 for ours. Only for a person opening a page: a site's own 404 page, API answers,
// files, scripts and every other answer go back exactly as they are.
export const orMissing = (request, r) => {
  if (r.status !== 404 || request.method !== 'GET') return r;
  if (!(request.headers.get('accept') || '').includes('text/html')) return r;
  if (/html|json/i.test(r.headers.get('content-type') || '')) return r;
  const host = new URL(request.url).hostname.replace(/[^a-z0-9.-]/g, '');
  return new Response(missingPage(host), { status: 404, headers });
};
