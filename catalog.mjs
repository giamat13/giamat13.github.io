// Shared catalogue UI helpers. Personal history stays in this browser.
export const KEYS={favorites:'g13:favorites',opens:'g13:opens',history:'opened',queries:'g13:queries',queryCounts:'g13:query-counts',language:'g13:language',theme:'g13:theme',view:'g13:view'};
const memory=new Map();
const storage=()=>{try{return globalThis.localStorage}catch{return null}};
export function loadLocal(key,fallback){
  try{const value=storage()?.getItem(key);return value===null||value===undefined?(memory.has(key)?memory.get(key):fallback):JSON.parse(value)}catch{return memory.has(key)?memory.get(key):fallback}
}
export function saveLocal(key,value){memory.set(key,value);try{storage()?.setItem(key,JSON.stringify(value))}catch{}return value}
const array=(key)=>{const v=loadLocal(key,[]);return Array.isArray(v)?v.filter(x=>typeof x==='string'):[]};
export const favorites=()=>array(KEYS.favorites);
export const recent=()=>array(KEYS.history);
export const recentQueries=()=>array(KEYS.queries);
export function popularQueries(){
  const v=loadLocal(KEYS.queryCounts,{});
  return Object.entries(v||{}).filter(([q,n])=>q&&typeof n==='number'&&n>1).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([q])=>q);
}
export const openCounts=()=>{const v=loadLocal(KEYS.opens,{});return v&&typeof v==='object'&&!Array.isArray(v)?v:{}};
export function toggleFavorite(name){const a=favorites();return saveLocal(KEYS.favorites,a.includes(name)?a.filter(n=>n!==name):[name,...a].slice(0,300))}
export function rememberProject(name){
  if(typeof name!=='string'||!name)return;
  saveLocal(KEYS.history,[name,...recent().filter(x=>x!==name)].slice(0,12));
  const counts=new Map(Object.entries(openCounts()).filter(([,n])=>Number.isFinite(n)&&n>0));
  counts.set(name,(counts.get(name)||0)+1);
  saveLocal(KEYS.opens,Object.fromEntries([...counts].sort((a,b)=>b[1]-a[1]).slice(0,400)));
}
let lastQuery='',lastQueryTime=0;
export function rememberQuery(q){
  q=String(q||'').trim().slice(0,160);if(!q)return;
  saveLocal(KEYS.queries,[q,...recentQueries().filter(x=>x.toLowerCase()!==q.toLowerCase())].slice(0,8));
  if(lastQuery!==q.toLowerCase()||Date.now()-lastQueryTime>3000){
    const counts=new Map(Object.entries(loadLocal(KEYS.queryCounts,{})||{}).filter(([,n])=>Number.isFinite(n)));
    counts.set(q,(counts.get(q)||0)+1);saveLocal(KEYS.queryCounts,Object.fromEntries([...counts].sort((a,b)=>b[1]-a[1]).slice(0,50)));
  }
  lastQuery=q.toLowerCase();lastQueryTime=Date.now();
}
export function language(){return loadLocal(KEYS.language,'en')==='he'?'he':'en'}
export function theme(){const a=loadLocal(KEYS.theme,'light');return ['light','dark','system'].includes(a)?a:'light'}
export function view(){return loadLocal(KEYS.view,'grid')==='list'?'list':'grid'}
export function applyPreferences(){
  const l=language();document.documentElement.lang=l;document.documentElement.dir=l==='he'?'rtl':'ltr';
  document.documentElement.dataset.theme=theme();
}
export const CATEGORY_LABELS={games:['Games','משחקים'],garmin:['Garmin','גרמין'],minecraft:['Minecraft','מיינקראפט'],claude:['Claude tools','כלי Claude'],pc:['PC tools','כלים למחשב'],study:['Study','לימודים'],hp:['Harry Potter','הארי פוטר'],'3d':['3D','תלת־ממד'],web:['Web tools','כלי אינטרנט'],other:['Other','אחר'],new:['New','חדש'],multiplayer:['Multiplayer','רב־משתתפים'],featured:['Featured','מומלץ']};
const COPY={
  skip:['Skip to projects','דילוג לפרויקטים'],sub:['Games, apps, tools and experiments. Find something to play or make your day easier.','משחקים, אפליקציות, כלים וניסויים. מצאו משהו לשחק בו או כלי שיקל עליכם.'],
  hint:['Highlighted names have a project website; browser play is labeled separately.','שמות מודגשים מובילים לאתר הפרויקט. משחק בדפדפן מסומן בנפרד.'],
  search:['Search projects','חיפוש פרויקטים'],placeholder:['Search projects in English or Hebrew','חיפוש פרויקטים בעברית או באנגלית'],
  all:['All','הכול'],sites:['Live sites','אתרים פעילים'],best:['Best match','התאמה מיטבית'],newest:['Recently updated','עודכנו לאחרונה'],oldest:['Oldest','הישנים ביותר'],name:['Name A–Z','לפי שם'],popular:['Most opened by you','הכי נפתחו אצלך'],
  languages:['All languages','כל שפות התכנות'],platforms:['All platforms','כל הפלטפורמות'],players:['Any player count','כל מספרי השחקנים'],solo:['Single-player documented','שחקן יחיד לפי המידע'],multi:['Multiplayer documented','רב־משתתפים לפי המידע'],
  kinds:['All game genres','כל סוגי המשחקים'],racing:['Racing / driving','מרוצים / נהיגה'],flight:['Flight / aviation','טיסה / תעופה'],puzzle:['Puzzles','חידות'],survival:['Survival','הישרדות'],horror:['Horror','אימה'],space:['Space','חלל'],
  favorites:['Favorites','מועדפים'],save:['Save to favorites','שמירה למועדפים'],saved:['Remove from favorites','הסרה מהמועדפים'],surprise:['Surprise me','הפתיעו אותי'],surpriseNone:['No available website matches the current filters.','אין אתר זמין שתואם לסינון הנוכחי.'],
  explore:['Discover something','גלו משהו חדש'],browse:['Browser games','משחקים בדפדפן'],mobile:['Phone projects','פרויקטים לטלפון'],pc:['Desktop tools','כלים למחשב'],friends:['Play with friends','משחקים עם חברים'],recent:['Recently opened','נפתחו לאחרונה'],featured:['Featured projects','פרויקטים מומלצים'],justAdded:['New this week','חדשים השבוע'],gems:['Discover more','כדאי לגלות'],recommended:['Recommended for you','מומלצים עבורך'],popularHere:['Popular on this device','פופולרי במכשיר הזה'],
  allProjects:['All projects','כל הפרויקטים'],bestMatches:['Best matches','התוצאות המתאימות ביותר'],grid:['Cards','כרטיסים'],list:['List','רשימה'],filters:['Filters','מסננים'],clear:['Clear search and filters','ניקוי החיפוש והמסננים'],clearFilters:['Clear filters','ניקוי מסננים'],outside:['Matches outside your filters','תוצאות מחוץ למסננים'],related:['Related projects (not all conditions confirmed)','פרויקטים קשורים (לא כל התנאים אומתו)'],exploreMore:['Explore other projects','גלו פרויקטים נוספים'],nomatch:['No project matches','לא נמצא פרויקט שתואם'],didYouMean:['Did you mean','אולי התכוונת ל־'],recentSearch:['Recent and frequent searches on this device','חיפושים אחרונים ונפוצים במכשיר הזה'],clearHistory:['Clear history','ניקוי היסטוריה'],
  applied:['Interpreted filters','סינון לפי כוונת החיפוש'],matchTitle:['Name match','התאמה לשם'],matchDesc:['Description / project details','התאמה לתיאור'],matchMetadata:['Project metadata','התאמה למאפייני הפרויקט'],matchContent:['README / site text','התאמה לתוכן הפרויקט'],matchTypo:['Spelling match','התאמת כתיב'],matchRelated:['Related term','מילה קשורה'],playVerified:['Browser use documented','שימוש בדפדפן לפי התיאור'],website:['Project website','אתר הפרויקט'],websiteUnavailable:['Website currently flagged unavailable','האתר סומן כלא זמין'],webUnknown:['Website only; browser play not confirmed','אתר בלבד; משחק בדפדפן לא אומת'],
  open:['Open site','פתיחת אתר'],details:['Details','פרטים'],source:['Source','קוד מקור'],github:['Source on GitHub','קוד מקור ב־GitHub'],download:['Download','הורדה'],zip:['Source ZIP','קוד ZIP'],allDownloads:['All downloads','כל ההורדות'],recommendedDownload:['For this device','למכשיר הזה'],noDescription:['No description provided by the project.','לפרויקט לא צורף תיאור.'],loadMore:['Load more projects','טעינת פרויקטים נוספים'],theme:['Theme','ערכת צבעים'],light:['Light','בהיר'],dark:['Dark','כהה'],system:['System','מערכת'],installed:['Install site','התקנת האתר'],
  footer:['Synced from GitHub every night.','מתעדכן מ־GitHub מדי לילה.'],rss:['New projects RSS','RSS לפרויקטים חדשים'],news:['new projects','פרויקטים חדשים'],newOnly:['Show only new','הצגת חדשים בלבד'],indexLoading:['Searching project titles while the full index loads…','מחפש בכותרות בזמן טעינת אינדקס התוכן…'],indexUnavailable:['Content search is unavailable; searching titles and descriptions.','אינדקס התוכן אינו זמין; מחפש בכותרות ובתיאורים.'],failed:['Projects could not load. Refresh to retry.','טעינת הפרויקטים נכשלה. רעננו כדי לנסות שוב.'],
  back:['All projects','כל הפרויקטים'],about:['About this project','על הפרויקט'],how:['How to use','איך משתמשים'],gallery:['Gallery','גלריה'],videos:['Demo videos','סרטוני הדגמה'],release:['Latest release','גרסה אחרונה'],changes:['Release notes','מה חדש בגרסה'],readme:['README on GitHub','README ב־GitHub'],readmeUnavailable:['No additional README information was available.','לא נמצא מידע נוסף ב־README.'],releaseUnavailable:['Release information is unavailable; check GitHub.','מידע הגרסה אינו זמין; ניתן לבדוק ב־GitHub.'],more:['More like this','עוד פרויקטים דומים'],created:['Created','נוצר'],updated:['Updated','עודכן'],platform:['Platforms','פלטפורמות'],share:['Share project','שיתוף פרויקט'],copied:['Link copied','הקישור הועתק'],shareFailed:['Copy the project address from your browser.','ניתן להעתיק את כתובת הפרויקט מהדפדפן.'],loading:['Loading project information…','טוען מידע על הפרויקט…'],loadDetails:['Load README and release notes','טעינת README והערות גרסה'],releasePage:['View releases on GitHub','צפייה בגרסאות ב־GitHub']
};
export const t=(key,lang='en')=>COPY[key]?.[lang==='he'?1:0]||key;
export const categoryLabel=(id,lang='en')=>CATEGORY_LABELS[id]?.[lang==='he'?1:0]||id;
export function labelCount(shown,total,lang='en'){return lang==='he'? `${shown} מתוך ${total} פרויקטים`:`${shown} of ${total} projects`}
export function devicePlatform(nav=globalThis.navigator){
  const s=[nav?.userAgentData?.platform,nav?.platform,nav?.userAgent].filter(Boolean).join(' ');
  if(/Android/i.test(s))return 'android';
  if(/iPhone|iPad|iPod/i.test(s)||(/Mac/i.test(s)&&nav?.maxTouchPoints>1))return 'ios';
  if(/Windows|Win32|Win64/i.test(s))return 'windows';
  if(/Macintosh|MacIntel|macOS|Mac\b/i.test(s))return 'mac';
  if(/Linux/i.test(s))return 'linux';
  return '';
}
export function assetPlatform(asset){
  const name=String(asset?.name||asset?.url||'').toLowerCase();
  if(/\.(apk|aab)$|(?:^|[-_.])android(?:[-_.]|$)/.test(name))return 'android';
  if(/\.ipa$|(?:^|[-_.])ios(?:[-_.]|$)/.test(name))return 'ios';
  if(/\.(exe|msi|msix)$|(?:^|[-_.])(?:windows|win64|win32)(?:[-_.]|$)/.test(name))return 'windows';
  if(/\.(dmg|pkg)$|(?:^|[-_.])(?:mac|macos|osx|darwin)(?:[-_.]|$)/.test(name))return 'mac';
  if(/\.(deb|rpm|appimage)$|(?:^|[-_.])linux(?:[-_.]|$)/.test(name))return 'linux';
  return '';
}
export const downloadable=asset=>!/[.](?:txt|sha256|sha512|sig|blockmap|yml|yaml|json|jpg|jpeg|png|webp|gif|svg|mp4|pdf)$/i.test(asset?.name||'');
export function recommendedAsset(assets,device){
  if(!device||!Array.isArray(assets))return null;
  const candidates=assets.filter(a=>downloadable(a)&&assetPlatform(a)===device&&!/\.aab$/i.test(a.name||''));
  const score=a=>/\.(exe|msi|msix|apk|ipa|dmg|pkg|deb|rpm|appimage)$/i.test(a.name)?2:1;
  return candidates.sort((a,b)=>score(b)-score(a))[0]||null;
}
export function repoPath(source){
  try{const u=new URL(source);if(u.protocol!=='https:'||u.hostname!=='github.com')return null;
    const m=u.pathname.match(/^\/([a-z\d_-]+)\/([a-z\d_.-]+)\/?$/i);return m&&m[2]!=='.'&&m[2]!=='..'?m.slice(1).map(encodeURIComponent).join('/'):null;
  }catch{return null}
}
const cleanMarkdown=s=>String(s??'').replace(/!\[[^\]]*\]\([^)]*\)/g,'').replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/<[^>]+>/g,' ').replace(/^[>#*+\-]+\s*/gm,'').replace(/[*_`]+/g,'').replace(/\s+/g,' ').trim();
export function readmeInfo(text,repo){
  const raw=String(text??'').slice(0,100000).replace(/```[\s\S]*?```/g,'').replace(/<!--[\s\S]*?-->/g,'');
  const root='https://raw.githubusercontent.com/'+repo+'/HEAD/';
  const paragraphs=raw.split(/\r?\n\s*\r?\n/).map(cleanMarkdown).filter(s=>s.length>=45&&!/^https?:|^\w+ badge|^license\b/i.test(s));
  const summary=paragraphs.slice(0,3).join('\n\n').slice(0,1600);
  const chunks=raw.split(/^#{1,6}\s+/m),how=chunks.find(s=>/^(?:how (?:to|it)|quick.?start|usage|installation|getting started|controls|instructions|setup|הוראות|איך|התקנה|שימוש|שליטה)\b/i.test(s.trim())||/^(?:הוראות|איך|התקנה|שימוש|שליטה)/.test(s.trim()));
  const instructions=how?cleanMarkdown(how.split('\n').slice(1).join('\n')).slice(0,1500):'';
  const images=[],videos=[];
  function addImage(v,alt=''){
    try{const u=new URL(v.replace(/^<|>$/g,''),root);
      if(u.protocol!=='https:'||!/(?:^|\.)(?:githubusercontent\.com|github\.com)$/.test(u.hostname))return;
      if(!/\.(?:png|jpe?g|webp|gif|avif)$/i.test(u.pathname)||/badge|shields|logo|icon/i.test(u.pathname))return;
      if(u.hostname==='github.com'&&u.pathname.includes('/blob/')){u.hostname='raw.githubusercontent.com';u.pathname=u.pathname.replace('/blob/','/');}
      if(!images.some(x=>x.src===u.href)&&images.length<6)images.push({src:u.href,alt:cleanMarkdown(alt).slice(0,120)});
    }catch{}
  }
  for(const m of raw.matchAll(/!\[([^\]]*)\]\(<?([^\s)>]+)>?(?:\s+["'][^)]*)?\)/g))addImage(m[2],m[1]);
  for(const m of raw.matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi))addImage(m[1]);
  for(const m of raw.matchAll(/https:\/\/(?:www\.)?(?:youtube\.com\/watch\?[^\s)>]+|youtu\.be\/[\w-]+|github\.com\/user-attachments\/assets\/[\w-]+)[^\s)>]*/gi)){
    if(videos.length<4&&!videos.includes(m[0]))videos.push(m[0]);
  }
  return {summary,instructions,images,videos};
}
export function preferenceRanker(all){
  const names=new Set([...favorites(),...recent()]),interests=new Map();
  for(const item of all)if(names.has(item.name))for(const c of item.categories||[])interests.set(c,(interests.get(c)||0)+1);
  return p=>(p.categories||[]).reduce((n,c)=>n+(interests.get(c)||0),0)+(p.featured?.5:0);
}
export const preferenceScore=(p,all)=>preferenceRanker(all)(p);
