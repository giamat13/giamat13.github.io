// Home interaction; classic script so eggs.js can keep using the original globals.
const $=id=>document.getElementById(id);
let since=Date.now()-14*864e5;
try{let prev=sessionStorage.getItem('since');if(prev===null){prev=localStorage.getItem('visit')||'';sessionStorage.setItem('since',prev);localStorage.setItem('visit',Date.now())}if(+prev)since=Math.min(since,+prev)}catch{}
const isNew=p=>Date.parse(p.created)>since;
let data=[],live=false,cat='',shownNow=[],searchEngine=null,platformLabels={},rankedNow=[],suggestAt=-1,suggestionsDismissed=false;
let catalog=null,intentLabels={},locale='en',viewMode='grid',favoritesOnly=false,visibleLimit=30,matchMap=new Map(),lastState='',searchTimer,installPrompt;
const seen=()=>catalog?.recent()||[];
const CATS={games:['Games','משחקים משחק'],garmin:['Garmin','גרמין שעון'],minecraft:['Minecraft','מיינקראפט'],claude:['Claude tools','כלים קלוד'],pc:['PC tools','כלי מחשב'],study:['Study','לימודים'],hp:['Harry Potter','הארי פוטר'],'3d':['3D','תלת מימד הדפסה'],web:['Web tools','כלי ווב אינטרנט'],other:['Other','אחר']};
const catsOf=p=>p.categories||['other'];
const TAGS={new:['New','חדש חדשים',isNew],multiplayer:['Multiplayer','רב משתתפים',p=>searchEngine?.traits(p).multiplayer||p.multiplayer],featured:['Featured','מומלץ',p=>p.featured]};
const has=(p,id)=>TAGS[id]?!!TAGS[id][2](p):catsOf(p).includes(id);
const norm=s=>String(s??'').normalize('NFD').replace(/[\p{M}'"׳״’]/gu,'').replace(/[-_־]/g,' ').toLowerCase();
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const tr=k=>catalog?.t(k,locale)||k;
const label=k=>catalog?.categoryLabel(k,locale)||k;
const day=d=>new Date(d).toLocaleDateString(locale==='he'?'he-IL':'en-US',{month:'short',day:'numeric',year:'numeric'});
const btn=(h,t,main)=>`<a class="btn${main?' main':''}" href="${esc(h)}">${esc(t)}</a>`;
const GENRES={racing:'racing',flight:'flight',puzzle:'puzzle',survival:'survival',horror:'horror',space:'space'};
const QUICK=[['browse','games without download'],['mobile','for mobile'],['pc','desktop tools'],['friends','games with friends'],['newest',''],['favorites','']];
let genreSets=new Map(),searchModule=null,indexState='initial',indexPromise=null,metadataFor=null;
const known=(p)=>searchEngine.traits(p);
function highlight(value,reasons){
  const text=String(value||''),keys=[...new Set((reasons||[]).map(r=>r.word).filter(w=>typeof w==='string'&&w.length>1&&w.length<80))].slice(0,6);
  if(!keys.length)return esc(text);
  const pattern=new RegExp(keys.map(w=>w.replace(/[.*+?^\${}()|[\]\\]/g,'\\$&')).join('|'),'giu');
  let out='',i=0;for(const m of text.matchAll(pattern)){out+=esc(text.slice(i,m.index))+'<mark>'+esc(m[0])+'</mark>';i=m.index+m[0].length}return out+esc(text.slice(i));
}
function download(p){
  if(p.assets?.length){
    const recommended=catalog.recommendedAsset(p.assets,catalog.devicePlatform());
    if(p.assets.length===1&&catalog.downloadable(p.assets[0]))return btn(p.assets[0].url,tr('download'),!known(p).live);
    return `<details class="downloads"><summary class="btn${!known(p).live?' main':''}">${tr('download')}</summary><div class="download-menu">${recommended?`<a href="${esc(recommended.url)}"><b>${tr('recommendedDownload')}</b><br>${esc(recommended.name)}</a>`:''}${p.assets.filter(a=>a!==recommended).map(a=>`<a href="${esc(a.url)}" dir="auto">${esc(a.name)}</a>`).join('')}</div></details>`;
  }
  return p.download?btn(p.download,p.release?tr('download'):tr('zip'),!known(p).live):'';
}
function reasonLine(r){
  if(!r||!r.intent?.normalized)return '';
  const reasons=(r.reasons||[]).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,2);
  const texts=reasons.map(x=>`${tr(x.kind==='typo'?'matchTypo':x.kind==='related'?'matchRelated':x.field==='title'?'matchTitle':x.field==='description'?'matchDesc':x.field==='metadata'?'matchMetadata':'matchContent')}: <bdi>${esc(x.word)}</bdi>`);
  if(!texts.length&&r.intent.filters.length)texts.push(r.intent.filters.map(id=>esc(intentLabels[id]?.[locale==='he'?1:0]||id)).join(' · '));
  return texts.length?`<p class="why-match">${texts.join(' · ')}</p>`:'';
}
function row(p){
  const traits=known(p),fav=catalog.favorites().includes(p.name),r=matchMap.get(p.name),reasons=r?.reasons;
  const thumb=p.art||p.thumb,src=thumb?(/^(https?:|\/)/.test(thumb)?thumb:'/'+thumb):'';
  const status=traits.web?tr('playVerified'):p.broken?tr('websiteUnavailable'):traits.live?tr('webUnknown'):'';
  const primary=traits.live?btn(p.site,tr('open'),1):'';
  return `<li class="row${traits.live?' live':''}" data-project="${esc(p.name)}">
  <div class="name">${src?`<img class="thumb" src="${esc(src)}" alt="" loading="lazy" decoding="async" width="160" height="100">`:`<div class="tile-placeholder" aria-hidden="true">${esc((p.title||p.name).slice(0,2).toUpperCase())}</div>`}<div>
    <div class="name-title"><h3><a href="/p/${encodeURIComponent(p.name)}" dir="auto"><span>${highlight(p.title,reasons)}</span></a></h3><button type="button" class="fav-button" data-favorite="${esc(p.name)}" aria-pressed="${fav}" aria-label="${esc(fav?tr('saved'):tr('save'))}" title="${esc(fav?tr('saved'):tr('save'))}">${fav?'♥':'♡'}</button></div>
    <div>${p.fork?`<a class="tag t-fork" href="${esc(p.fork)}" title="Original source">FORK</a>`:''}${Object.keys(TAGS).filter(t=>has(p,t)).map(t=>`<b class="tag t-${t}">${label(t)}</b>`).join('')}${catsOf(p).filter(c=>CATS[c]&&c!=='other').map(c=>`<b class="tag t-${c}">${label(c)}</b>`).join('')}</div>
    ${p.description?`<p dir="auto">${highlight(p.description,reasons)}</p>`:''}
    ${status?`<p class="status-line ${traits.web?'good':'warn'}">${esc(status)}</p>`:''}
    ${reasonLine(r)}
    <div class="meta-line">${esc(p.language||'—')} · ${esc(day(p.pushed))}</div>
  </div></div><span class="lang">${esc(p.language||'—')}</span><time class="when" datetime="${esc(p.pushed)}">${esc(day(p.pushed))}</time>
  <div class="acts">${primary}${download(p)}<a class="src" href="${esc(p.source)}">${tr('source')}</a></div></li>`;
}
const resultsList=ps=>`<ul class="rows">${ps.map(row).join('')}</ul>`;
const section=(title,ps)=>ps.length?`<section class="collection month"><h2>${esc(title)}</h2>${resultsList(ps)}</section>`:'';
const chip=q=>`<button type="button" class="search-alt" data-query="${esc(q)}" dir="auto">${esc(q)}</button>`;
function writeUrl(){
  const u=new URLSearchParams(location.search);
  for(const [k,v] of [['q',$('q').value.trim()],['cat',cat],['live',live?'1':''],['sort',$('sort').value==='auto'?'':$('sort').value],['lang',$('lang').value],['platform',$('platform').value],['players',$('players').value],['genre',$('genre').value],['fav',favoritesOnly?'1':''],['new','']])v?u.set(k,v):u.delete(k);
  history.replaceState(null,'',(String(u)?'?'+u:location.pathname)+location.hash);
}
function hideSuggestions(){$('suggestions').hidden=true;$('q').setAttribute('aria-expanded','false');$('q').removeAttribute('aria-activedescendant');suggestAt=-1}
function showSuggestions(){
  const q=$('q'),box=$('suggestions');
  if(!catalog||document.activeElement!==q||suggestionsDismissed){hideSuggestions();return}
  const text=q.value.trim();suggestAt=-1;
  if(!text){
    const queries=[...new Set([...catalog.popularQueries(),...catalog.recentQueries()])].slice(0,8);
    if(!queries.length){hideSuggestions();return}
    box.innerHTML=`<div class="suggest-label">${tr('recentSearch')}</div>${queries.map((v,i)=>`<button role="option" id="suggest-${i}" aria-selected="false" tabindex="-1" type="button" data-query="${esc(v)}"><span dir="auto">${esc(v)}</span><span aria-hidden="true">↗</span></button>`).join('')}<button type="button" class="suggest-clear" data-clear-history>${tr('clearHistory')}</button>`;
  }else{
    if(!rankedNow.length){hideSuggestions();return}
    box.innerHTML=rankedNow.slice(0,6).map((p,i)=>`<a id="suggest-${i}" data-project-link="${esc(p.name)}" role="option" aria-selected="false" tabindex="-1" href="/p/${encodeURIComponent(p.name)}"><span><b dir="auto">${esc(p.title)}</b><small dir="auto">${esc([catsOf(p).map(label).join(', '),p.description||p.language].filter(Boolean).join(' · '))}</small></span><span class="suggest-arrow" aria-hidden="true">↗</span></a>`).join('');
  }
  box.hidden=false;q.setAttribute('aria-expanded','true');q.removeAttribute('aria-activedescendant');
}
function pickSuggestion(i){
  const items=[...$('suggestions').querySelectorAll('[role="option"]')];if(!items.length)return;
  suggestAt=(i+items.length)%items.length;items.forEach((a,n)=>a.setAttribute('aria-selected',String(n===suggestAt)));
  $('q').setAttribute('aria-activedescendant',items[suggestAt].id);items[suggestAt].scrollIntoView({block:'nearest'});
}
function setLive(v){live=!!v;$('seg').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.k==='site')===live)))}
function clearFilters(keepQuery=false){
  if(!keepQuery){$('q').value='';$('sort').value='auto'}
  for(const id of ['lang','platform','players','genre'])$(id).value='';
  cat='';setLive(false);favoritesOnly=false;visibleLimit=30;render();
}
function updateLanguage(){
  locale=catalog.language();catalog.applyPreferences();
  document.documentElement.dataset.view=viewMode;
  document.querySelectorAll('[data-i18n]').forEach(e=>{e.textContent=tr(e.dataset.i18n)});
  document.querySelectorAll('[data-i18n-aria]').forEach(e=>e.setAttribute('aria-label',tr(e.dataset.i18nAria)));
  $('h').textContent=locale==='he'?`${data.length} דברים שיצרתי`:`${data.length} things\nI made`;
  $('h').style.whiteSpace='pre-line';$('h').dataset.text=$('h').textContent;
  $('q').placeholder=tr('placeholder');$('language-toggle').textContent=locale==='he'?'English':'עברית';
  $('theme-mode').value=catalog.theme();
  $('view-grid').setAttribute('aria-pressed',String(viewMode==='grid'));$('view-list').setAttribute('aria-pressed',String(viewMode==='list'));
  $('favorites-toggle').setAttribute('aria-pressed',String(favoritesOnly));
  $('discover-buttons').innerHTML=QUICK.map(([id,q])=>`<button class="quick-chip" type="button" data-quick="${id}" data-query="${esc(q)}">${tr(id)}</button>`).join('');
  const l=$('lang').value,pl=$('platform').value;const cnt={};
  for(const p of data)if(p.language)cnt[p.language]=(cnt[p.language]||0)+1;
  $('lang').innerHTML=`<option value="">${tr('languages')}</option>`+Object.entries(cnt).sort((a,b)=>b[1]-a[1]).map(([x,n])=>`<option value="${esc(x)}">${esc(x)} (${n})</option>`).join('');
  $('platform').innerHTML=`<option value="">${tr('platforms')}</option>`+Object.entries(platformLabels).map(([id,name])=>`<option value="${id}">${esc(name)} (${data.filter(p=>searchEngine.platforms(p).includes(id)).length})</option>`).join('');
  $('lang').value=l;$('platform').value=pl;
  $('news-text').textContent=`${data.filter(isNew).length} ${tr('news')}`;
}
function render(){
  if(!searchEngine||!catalog)return;
  const q=$('q').value.trim(),l=$('lang').value,platform=$('platform').value,sort=$('sort').value,players=$('players').value,genre=$('genre').value;
  if((q||genre)&&indexState==='initial')ensureIndex();
  if(q||genre)$('action-status').textContent=indexState==='loading'?tr('indexLoading'):indexState==='failed'?tr('indexUnavailable'):'';
  else $('action-status').textContent='';
  const state=JSON.stringify([q,l,platform,sort,players,genre,cat,live,favoritesOnly]);if(state!==lastState){visibleLimit=30;lastState=state}
  writeUrl();$('favorites-toggle').setAttribute('aria-pressed',String(favoritesOnly));
  const favs=new Set(catalog.favorites()), counts=catalog.openCounts();
  const isFiltered=!!(cat||live||l||platform||players||genre||favoritesOnly);
  const results=searchEngine.search(q);matchMap=new Map(results.map(x=>[x.p.name,x]));
  if(genre&&!genreSets.has(genre))genreSets.set(genre,new Set(searchEngine.search(GENRES[genre]||genre,{partial:true}).map(r=>r.p.name)));
  const allowed=p=>(!live||known(p).live)&&(!l||p.language===l)&&(!platform||searchEngine.platforms(p).includes(platform))&&(!players||known(p)[players])&&(!genre||(known(p).game&&genreSets.get(genre)?.has(p.name)))&&(!favoritesOnly||favs.has(p.name));
  const base=results.map(x=>x.p).filter(allowed);
  $('cats').innerHTML=[['',['All']],...Object.entries(TAGS),...Object.entries(CATS)].map(([id])=>`<button type="button" data-c="${id}" aria-pressed="${cat===id}">${id?label(id):tr('all')} <small>${id?base.filter(p=>has(p,id)).length:base.length}</small></button>`).join('');
  const shown=base.filter(p=>!cat||has(p,cat));rankedNow=[...shown];showSuggestions();
  $('news-btn').setAttribute('aria-pressed',String(cat==='new'));
  if(sort==='old')shown.sort((a,b)=>String(a.pushed).localeCompare(String(b.pushed)));
  else if(sort==='name')shown.sort((a,b)=>a.title.localeCompare(b.title,locale,{sensitivity:'base'}));
  else if(sort==='popular')shown.sort((a,b)=>(counts[b.name]||0)-(counts[a.name]||0)||String(b.pushed).localeCompare(String(a.pushed)));
  else if(sort==='new'||!q)shown.sort((a,b)=>String(b.pushed).localeCompare(String(a.pushed)));
  shownNow=shown;$('count').textContent=catalog.labelCount(shown.length,data.length,locale);
  const help=$('search-help'),intent=searchEngine.parseQuery(q),corrections=q?searchEngine.corrections(q):[];
  const pills=intent.filters.map(id=>`<span class="intent-pill">${esc(intentLabels[id]?.[locale==='he'?1:0]||id)}</span>`).join('');
  help.hidden=!pills&&!corrections.length;help.innerHTML=(pills?`<span>${tr('applied')}:</span>${pills}`:'')+(corrections.length?`<span>${tr('didYouMean')}</span>${corrections.map(chip).join('')}`:'');
  if(!shown.length){
    const matched=results.map(r=>r.p);
    const related=q&&intent.terms.length?searchEngine.search(intent.terms.join(' '),{partial:true}).filter(x=>!matchMap.has(x.p.name)).map(x=>x.p):[];
    const fallback=matched.length?matched:related.length?related:data.filter(p=>p.featured);
    const heading=matched.length?tr('outside'):related.length?tr('related'):tr('exploreMore');
    $('root').innerHTML=`<div class="empty"><p>${tr('nomatch')} ${q?`<b dir="auto">${esc(q)}</b>`:''}.</p>${isFiltered?`<button type="button" data-clear-filters>${tr('clearFilters')}</button> `:''}<button id="clear" type="button">${tr('clear')}</button></div>${section(heading,fallback.slice(0,6))}`;return;
  }
  const home=!q&&!isFiltered&&(sort==='auto'||sort==='new'), used=new Set(), parts=[];
  const collect=(title,ps,limit=4)=>{
    const list=ps.filter(p=>p&&!used.has(p.name)).slice(0,limit);list.forEach(p=>used.add(p.name));if(list.length)parts.push(section(title,list));
  };
  if(home){
    collect(tr('featured'),shown.filter(p=>p.featured),4);
    collect(tr('recent'),seen().map(n=>data.find(p=>p.name===n)),4);
    const rankInterest=catalog.preferenceRanker(data);const preferred=shown.filter(p=>!seen().includes(p.name)&&!favs.has(p.name)&&!p.broken).map(p=>({p,s:rankInterest(p)})).sort((a,b)=>b.s-a.s);
    if(seen().length||favs.size)collect(tr('recommended'),preferred.filter(x=>x.s>0).map(x=>x.p),4);
    collect(tr('popularHere'),shown.filter(p=>(counts[p.name]||0)>1).sort((a,b)=>counts[b.name]-counts[a.name]),4);
    collect(tr('justAdded'),shown.filter(p=>Date.now()-Date.parse(p.created)<7*864e5),4);
    collect(tr('gems'),shown.filter(p=>p.site&&!p.broken&&!seen().includes(p.name)&&!p.featured).sort((a,b)=>String(a.pushed).localeCompare(String(b.pushed))),3);
  }
  const main=home?shown.filter(p=>!used.has(p.name)):shown;
  parts.push(section(favoritesOnly?tr('favorites'):q&&sort==='auto'?tr('bestMatches'):tr('allProjects'),main.slice(0,visibleLimit)));
  if(main.length>visibleLimit)parts.push(`<div class="more-projects"><button id="load-more" class="btn" type="button">${tr('loadMore')} (${main.length-visibleLimit})</button></div>`);
  $('root').innerHTML=parts.join('');
}
function applyQuery(q){$('q').value=q;suggestionsDismissed=true;if(q)catalog.rememberQuery(q);render();}
function remember(p){if(p)catalog?.rememberProject(p.name);return p}
function quickAction(id,q){
  clearFilters();
  if(id==='favorites'){favoritesOnly=true;render()}
  else if(id==='newest'){$('sort').value='new';cat='new';render()}
  else if(id==='mobile'){applyQuery('projects for mobile')}
  else if(id==='pc'){applyQuery('tools for computer')}
  else applyQuery(q);
  $('bar').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
}
function clickQuery(e){
  const b=e.target.closest('[data-query]');if(b&&!b.dataset.quick){applyQuery(b.dataset.query);hideSuggestions()}
}
function installControls(){
  $('q').addEventListener('input',()=>{suggestionsDismissed=false;render();clearTimeout(searchTimer);searchTimer=setTimeout(()=>{const q=$('q').value.trim();if(q){catalog.rememberQuery(q);gtag('event','catalog_search',{query_length:q.length,result_count:shownNow.length,zero_results:shownNow.length===0})}},1000)});
  $('q').addEventListener('focus',()=>{suggestionsDismissed=false;showSuggestions()});
  $('q').addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==$('q'))hideSuggestions()},120));
  $('suggestions').addEventListener('mousedown',e=>e.preventDefault());
  $('suggestions').addEventListener('click',e=>{if(e.target.closest('[data-clear-history]')){catalog.saveLocal(catalog.KEYS.queries,[]);catalog.saveLocal(catalog.KEYS.queryCounts,{});hideSuggestions()}else clickQuery(e)});
  $('q').addEventListener('keydown',e=>{
    if(e.isComposing)return;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      if($('suggestions').hidden){suggestionsDismissed=false;showSuggestions()}
      if(!$('suggestions').hidden){e.preventDefault();const n=$('suggestions').querySelectorAll('[role="option"]').length;pickSuggestion(suggestAt<0?(e.key==='ArrowDown'?0:n-1):suggestAt+(e.key==='ArrowDown'?1:-1))}
    }else if(e.key==='Escape'&&!$('suggestions').hidden){e.preventDefault();suggestionsDismissed=true;hideSuggestions()}
    else if(e.key==='Enter'){catalog.rememberQuery($('q').value);if(suggestAt>=0&&!$('suggestions').hidden){e.preventDefault();e.stopImmediatePropagation();$('suggest-'+suggestAt)?.click()}else{suggestionsDismissed=true;hideSuggestions()}}
  });
  for(const id of ['sort','lang','platform','players','genre'])$(id).addEventListener('change',render);
  $('cats').onclick=e=>{const b=e.target.closest('button');if(b){cat=b.dataset.c;const x=$('cats').scrollLeft;render();$('cats').scrollLeft=x;$('cats').querySelector(`[data-c="${cat}"]`)?.focus({preventScroll:true})}};
  $('seg').onclick=e=>{const b=e.target.closest('button');if(b){setLive(b.dataset.k==='site');render()}};
  $('search-help').onclick=clickQuery;
  $('favorites-toggle').onclick=()=>{favoritesOnly=!favoritesOnly;render()};
  $('view-grid').onclick=()=>{viewMode='grid';catalog.saveLocal(catalog.KEYS.view,viewMode);document.documentElement.dataset.view=viewMode;updateLanguage();render()};
  $('view-list').onclick=()=>{viewMode='list';catalog.saveLocal(catalog.KEYS.view,viewMode);document.documentElement.dataset.view=viewMode;updateLanguage();render()};
  $('language-toggle').onclick=()=>{catalog.saveLocal(catalog.KEYS.language,locale==='he'?'en':'he');updateLanguage();render()};
  $('theme-mode').onchange=()=>{catalog.saveLocal(catalog.KEYS.theme,$('theme-mode').value);catalog.applyPreferences()};
  $('discover-buttons').onclick=e=>{const b=e.target.closest('[data-quick]');if(b)quickAction(b.dataset.quick,b.dataset.query)};
  $('news-btn').onclick=()=>{cat=cat==='new'?'':'new';render()};
  $('surprise').onclick=()=>{const a=shownNow.filter(p=>known(p).live);if(!a.length){$('action-status').textContent=tr('surpriseNone');return}const rankInterest=catalog.preferenceRanker(data);const weighted=a.flatMap(p=>Array(Math.min(8,1+Math.floor(rankInterest(p)))).fill(p));const p=remember(weighted[Math.floor(Math.random()*weighted.length)]);location.href=p.site};
  $('root').onclick=e=>{
    const b=e.target.closest('[data-favorite]');
    if(b){const name=b.dataset.favorite;catalog.toggleFavorite(name);render();[...$('root').querySelectorAll('[data-favorite]')].find(x=>x.dataset.favorite===name)?.focus({preventScroll:true});return}
    if(e.target.closest('#load-more')){visibleLimit+=30;render();$('load-more')?.focus({preventScroll:true});return}
    if(e.target.closest('#clear'))clearFilters();else if(e.target.closest('[data-clear-filters]'))clearFilters(true);else clickQuery(e)
  };
  document.addEventListener('click',e=>{
    const a=e.target.closest('.row a[href], [data-project-link]');if(a){const id=a.dataset.projectLink||a.closest('[data-project]')?.dataset.project;const internal=new URL(a.href,location.href);if(id&&!(internal.origin===location.origin&&internal.pathname.startsWith('/p/')))remember(data.find(p=>p.name===id))}
    document.querySelectorAll('.downloads[open]').forEach(d=>{if(!d.contains(e.target))d.open=false});
  });
  document.addEventListener('keydown',e=>{if(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){e.preventDefault();$('q').focus()}if(e.key==='Escape')document.querySelectorAll('.downloads[open]').forEach(d=>{d.open=false;d.querySelector('summary').focus()})});
  if(matchMedia('(max-width:820px)').matches)$('filter-panel').open=false;
  $('install').onclick=async()=>{if(installPrompt){await installPrompt.prompt();installPrompt=null;$('install').hidden=true}};
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('install').hidden=false});
window.addEventListener('appinstalled',()=>{$('install').hidden=true});
async function fetchCatalog(){
  try{const r=await fetch('/api/catalog');if(!r.ok)throw Error(r.status);return {data:await r.json(),full:false}}
  catch{const r=await fetch('/projects.json');if(!r.ok)throw Error(r.status);return {data:await r.json(),full:true}}
}
function ensureIndex(){
  if(indexState==='ready'||indexPromise)return indexPromise;
  indexState='loading';
  indexPromise=(async()=>{
    try{
      let rows;
      try{const r=await fetch('/api/search-index');if(!r.ok)throw Error(r.status);rows=await r.json()}
      catch{const r=await fetch('/projects.json');if(!r.ok)throw Error(r.status);rows=(await r.json()).map(p=>[p.source,p.search?.keywords||[]])}
      if(!Array.isArray(rows))throw Error('Invalid index');
      const keywords=new Map(rows);
      for(const p of data)p.search={...p.search,keywords:keywords.get(p.source)||[]};
      searchEngine=searchModule.createSearch(data,metadataFor);genreSets.clear();indexState='ready';
    }catch(e){console.warn('Search content index unavailable',e);indexState='failed'}
    if($('q').value.trim()||$('genre').value)render();
  })();
  return indexPromise;
}
Promise.all([fetchCatalog(),import('/search.mjs'),import('/catalog.mjs')]).then(([loaded,engine,ui])=>{
  catalog=ui;data=loaded.data;searchModule=engine;indexState=loaded.full?'ready':'initial';
  metadataFor=p=>`${Object.keys(TAGS).filter(t=>has(p,t)).map(t=>TAGS[t].slice(0,2).join(' ')).join(' ')} ${catsOf(p).map(c=>CATS[c]?.join(' ')).join(' ')}`;
  // eggs.js keeps its original exact matching behavior.
  data.forEach(p=>p.hay=norm(`${metadataFor(p)} ${p.title} ${p.name} ${p.description}`));
  searchEngine=engine.createSearch(data,metadataFor);platformLabels=engine.PLATFORMS;intentLabels=engine.INTENT_LABELS;
  viewMode=catalog.view();updateLanguage();
  const u=new URLSearchParams(location.search);$('q').value=u.get('q')||'';
  for(const k of ['lang','platform','players','genre'])$(k).value=u.get(k)||'';
  $('sort').value=u.get('sort')||'auto';if(!$('sort').value)$('sort').value='auto';
  const c=u.get('new')==='1'?'new':u.get('cat');cat=CATS[c]||TAGS[c]?c:'';
  setLive(u.get('live')==='1');favoritesOnly=u.get('fav')==='1';
  $('news').hidden=!data.some(isNew);installControls();render();
  if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
  // Prefetch only on interaction (the normal browse view does not need the keyword payload).
  $('q').addEventListener('focus',()=>{if(indexState==='initial')ensureIndex()},{once:true});
}).catch(e=>{console.error(e);$('action-status').textContent=catalog?tr('failed'):'Projects could not load. The project links below are still available.'});
