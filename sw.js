// Network-first catalogue and HTML; versioned thumbnails are cached on demand.
const CACHE='giamat13-catalog-v2-1';
const SHELL=['/','/api/catalog','/search.mjs','/catalog.mjs','/catalog.css','/home-v2.js','/eggs.js','/favicon.png','/manifest.webmanifest','/icon-192.png','/icon-512.png'];
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(CACHE);
  await c.addAll(SHELL);
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith('giamat13-catalog-')&&key!==CACHE)await caches.delete(key);
  await self.clients.claim();
})()));
const cacheable=r=>r.ok&&r.type!=='opaque';
async function networkFirst(req,key=req){
  const cache=await caches.open(CACHE);
  try{
    const response=await fetch(req);
    if(cacheable(response))try{await cache.put(key,response.clone())}catch{}
    return response;
  }catch{
    const saved=await cache.match(key);
    return saved||new Response('Offline: connect to the internet and try again.',{status:503,headers:{'content-type':'text/plain;charset=utf-8'}});
  }
}
self.addEventListener('fetch',e=>{
  const req=e.request,u=new URL(req.url);
  if(req.method!=='GET'||u.origin!==self.location.origin)return;
  if(req.mode==='navigate'&&u.pathname==='/'){e.respondWith(networkFirst(req,'/'));return}
  // Do not cache project or analytics redirects, API responses, or arbitrary URLs.
  if(SHELL.includes(u.pathname)||['/api/search-index','/projects.json'].includes(u.pathname)){e.respondWith(networkFirst(req,u.pathname));return}
  if(u.pathname.startsWith('/thumbs/')&&u.searchParams.has('v')){
    e.respondWith((async()=>{const c=await caches.open(CACHE);const old=await c.match(req);if(old)return old;const result=await networkFirst(req);const thumbs=(await c.keys()).filter(x=>new URL(x.url).pathname.startsWith('/thumbs/'));for(const key of thumbs.slice(0,Math.max(0,thumbs.length-120)))await c.delete(key);return result})());
  }
});
