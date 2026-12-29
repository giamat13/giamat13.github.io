// Shared, dependency-free search engine (browser + nightly Node build).
export const PLATFORMS = { browser:'Browser', android:'Android', windows:'Windows', mac:'Mac', linux:'Linux', ios:'iOS', garmin:'Garmin' };
export const normalize = value => String(value ?? '').normalize('NFD')
  .replace(/\p{M}/gu, '').replace(/['"׳״’]/gu, '').toLowerCase()
  .replace(/[^\p{L}\p{N}+#.]+/gu, ' ').replace(/(^|\s)\.+|\.+(?=\s|$)/g, '$1').trim();
const words = value => normalize(value).split(/\s+/).filter(Boolean);
const compact = value => normalize(value).replace(/[^\p{L}\p{N}]/gu, '');
const STOP = new Set('the a an of in on for with and or to is are was were be this that it as by from i my you your our how about what can do does find show me please want use using website github html css src https http www com readme install license copyright giamat13 של את על עם או זה לא כל אם יש הוא אני כדי גם רק לי שלי רוצה מחפש חפש תמצא תראה איך אפשר משהו'.split(' '));

// General bilingual concepts, not a manually maintained list of projects.
// Multiple groups can overlap; equivalences are deliberately only one hop.
const GROUPS = [
  'game games gaming משחק משחקים משחקי לשחק',
  'car cars automobile vehicle vehicles drive driving racing race racer racers kart מכונית מכוניות רכב רכבים מרוץ מירוץ מרוצים מירוצים נהיגה נהיגת',
  'bike bikes bicycle bicycles cycling cyclist אופניים רכיבה',
  'flight flights airplane airplanes plane planes aircraft flying pilot aviation טיסה טיסות טייס טייסים מטוס מטוסים תעופה',
  'sim simulator simulators simulation simulations סימולטור סימולטורים סימולציה הדמיה',
  'space spaceship spaceships spacecraft astronaut rockets rocket חלל חללית חלליות רקטה טילים כוכבים',
  'shooter shooters shooting shoot gun יריות ירי',
  'survival survive surviving הישרדות לשרוד',
  'horror scary spooky horrorgame terror אימה מפחיד מפחידים פחד',
  'action adventure arcade הרפתקה הרפתקאות אקשן',
  'offline standalone ללאאינטרנט אופליין',
  'fun relaxing satisfying casual cool מגניב מגניבים כיף מהנה מרגיע',
  'puzzle puzzles riddles riddle logic חידה חידות פאזל פאזלים חשיבה',
  'board tabletop chess שחמט לוח',
  'math mathematics arithmetic calculator calculations חשבון מתמטיקה חישוב חישובים מחשבון',
  'learn learning study studies education educational school student students לימוד לימודים למידה חינוך ביתספר תלמיד תלמידים',
  'homework assignments assignment tasks task exams exam שיעורים שיעורי מטלה מטלות משימות מבחן מבחנים',
  'kids children child kid ילדים ילד',
  'hebrew hebrew-language עברית בעברית',
  'music musical song songs piano notes sheet midi trumpet saxophone מוזיקה מוסיקה שיר שירים פסנתר תווים חצוצרה',
  'drawing draw paint painting art creative ציור ציורים אמנות יצירה',
  'photo photos image images picture pictures camera תמונה תמונות צילום מצלמה',
  'map maps navigation gps travel trip trips route routes itinerary טיול טיולים מפה מפות ניווט מסלול מסלולים',
  'weather forecast rain temperature מזג אוויר תחזית גשם טמפרטורה',
  'timer clock stopwatch countdown time שעון טיימר זמן ספירה',
  'fitness sport sports exercise workout אימון כושר ספורט',
  'basketball hoops כדורסל',
  'soccer football כדורגל',
  'minecraft mc מיינקראפט מיינקרפט',
  'mod mods modification modding מוד מודים',
  'multiplayer coop cooperative online multiplayer רב משתתפים אונליין רשת',
  'tool tools utility utilities app application כלי כלים תוכנה אפליקציה אפליקציות',
  'manager management manage organizer organize planner planning מנהל מנהלת ניהול ארגון מתכנן תכנון',
  'website web browser online אתר אתרים דפדפן אינטרנט אונליין',
  'download install downloadable הורדה להוריד התקנה',
  'windows win exe msi וינדוס ווינדוס חלונות',
  'mac macos osx dmg מק מקינטוש',
  'android apk aab אנדרואיד',
  'ios iphone ipad אייפון אייפד',
  'linux לינוקס',
  'garmin גרמין',
  'phone mobile smartphone טלפון נייד מובייל',
  'computer pc desktop מחשב מחשבים',
  'extension addon plugin extensions תוסף תוספים',
  'code coding programming developer development תכנות קוד פיתוח',
  'ai llm neural artificial intelligence בינה מלאכותית',
  'claude קלוד',
  'harry potter spells magic wizard הארי פוטר קסם קסמים',
  '3d threejs 3dimensional תלת מימד ממד',
  'print printing printer stl הדפסה מדפסת',
  'factory production manager tycoon מפעל ייצור ניהול',
  'security cyber hacker hacking האקר האקרים סייבר',
  'translate translator translation שפה שפות תרגום מתרגם',
  'video videos movie movies youtube סרט סרטים וידאו יוטיוב',
  'fireworks firework זיקוקים',
  'new latest recent חדש חדשים',
];
const aliases = new Map();
for (const group of GROUPS) for (const word of words(group)) {
  const others = aliases.get(word) || new Set();
  for (const other of words(group)) if(other !== word) others.add(other);
  aliases.set(word, others);
}

// A deployed project homepage may be a release/marketing page. Never equate a URL with a browser runtime.
export function browserEvidence(p) {
  if(!p.site||p.broken)return false;
  const text=normalize([p.title,p.description,...(p.search?.topics||[])].join(' '));
  if(/\b(?:not (?:a )?browser|browser (?:version )?not supported|requires (?:an )?installation|download required)\b/.test(text))return false;
  return /\b(?:browser|web|html5) (?:(?:based|racing|driving|puzzle|arcade|adventure|multiplayer|3d|2d|flight|educational|interactive|survival|horror|physics|strategy|simulation) ){0,2}(?:game|games|simulator|app|application|tool|editor|player|calculator)\b|\b(?:in|inside|through|from) (?:a |the |your )?browser\b|\b(?:runs?|playable|plays?) (?:directly )?(?:in|on) (?:a |the |your )?(?:web )?browser\b|\b(?:single html file|single file browser|web based|browser based|no installation required|no download required)\b|(?:ישירות בדפדפן|משחק בדפדפן|משחקי דפדפן|פועל בדפדפן|רץ בדפדפן|ללא הורדה|ללא התקנה)/i.test(text);
}
export function platformsFor(p) {
  const result = new Set();
  const desc = normalize(p.description);
  // Use the listed download files, not the generic GitHub repository ZIP.
  const assets = (p.assets || []).map(a => String(a.name || a.url || '').toLowerCase()).join(' ');
  const meta = normalize([p.name,p.title,p.description,...(p.search?.topics || [])].join(' '));
  const topics=new Set((p.search?.topics||[]).map(normalize));
  if (browserEvidence(p)) result.add('browser');
  if (/\.(?:apk|aab)(?:\s|$)/.test(assets) || /\b(?:for android|on android|android (?:app|game|version|client|utility|support|sdk))\b|(?:לאנדרואיד|באנדרואיד)/.test(desc) || topics.has('android') || /play\.google\.com/.test(p.site || '')) result.add('android');
  if (/\.(?:exe|msi|msix)(?:\s|$)|(?:^|[ _.-])(?:windows|win64|win32)(?:[ _.-]|$)/.test(assets) || /\bWindows\b/.test([p.title,p.name,p.description].join(' ')) || /\b(?:for|on|supports?) windows\b/.test(desc)) result.add('windows');
  if (/\.(?:dmg|pkg)(?:\s|$)|(?:^|[ _.-])(?:mac|macos|osx|darwin)(?:[ _.-]|$)/.test(assets) || /\bmacos\b/.test(meta)) result.add('mac');
  if (/\.(?:appimage|deb|rpm)(?:\s|$)|(?:^|[ _.-])linux(?:[ _.-]|$)/.test(assets) || /\blinux\b/.test(desc)) result.add('linux');
  if (/\.ipa(?:\s|$)/.test(assets) || /\b(?:for (?:ios|iphone|ipad)|on (?:ios|iphone|ipad)|(?:ios|iphone|ipad) (?:app|game|version|client|support|sdk))\b|(?:לאייפון|באייפון)/.test(desc) || topics.has('ios') || /apps\.apple\.com/.test(p.site || '')) result.add('ios');
  if (p.categories?.includes('garmin') || /apps\.garmin\.com/.test(p.site || '')) result.add('garmin');
  return [...result];
}

// Bounded index: extract subject words from the already-fetched README/page.
// First occurrences and repeated terms get a boost, avoiding enormous payloads.
export function buildSearchData(p, text = '', topics = []) {
  const cleaned = String(text).slice(0, 90000).replace(/`{3}[^]*?`{3}/g, ' ').replace(/<!--[^]*?-->|!\[[^\]]*\]\([^)]*\)|https?:\/\/[^\s)]+|&[a-z0-9#]+;/gi, ' ');
  const freqs = new Map();
  for (const [i, token] of words(cleaned).entries()) {
    if (i >= 2400) break;
    if (token.length < 2 || token.length > 35 || STOP.has(token) || !/\p{L}/u.test(token)) continue;
    freqs.set(token, (freqs.get(token) || 0) + (i < 120 ? 2 : 1));
  }
  const keywords = [...freqs].sort((a,b)=>b[1]-a[1]).slice(0,120).map(([word])=>word);
  const search = { topics: [...new Set(topics.filter(t=>typeof t==='string'))].slice(0,30), keywords };
  search.platforms = platformsFor({...p,search});
  return search;
}

const editDistance = (a,b) => {
  let prevPrev, prev = Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){
    const cur=[i];
    for(let j=1;j<=b.length;j++){
      cur[j]=Math.min(cur[j-1]+1,prev[j]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));
      if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])cur[j]=Math.min(cur[j],prevPrev[j-2]+1);
    }
    prevPrev=prev;prev=cur;
  }
  return prev[b.length];
};
const add = (map, value, weight) => {
  for(const word of words(value)) if (word.length<=80) map.set(word,Math.max(map.get(word)||0,weight));
};
const urlWords = value => {
  try { const u=new URL(value); return u.hostname.replace(/\.giamat13\.com$|\.github\.io$|\.com$|\.app$/i,'')+' '+u.pathname; } catch { return ''; }
};

// Interpret intent locally. Explicit constraints are not merely positive search words.
export const INTENT_LABELS = {game:['Games','משחקים'],web:['Browser use documented','שימוש בדפדפן לפי התיאור'],mobile:['Phone support documented','תמיכה בטלפון לפי המידע'],desktop:['Desktop','מחשב'],multiplayer:['Multiplayer','רב־משתתפים'],solo:['Single-player','שחקן יחיד'],offline:['Offline mentioned','עבודה ללא אינטרנט (לפי התיאור)'],windows:['Windows','Windows'],mac:['Mac','Mac'],linux:['Linux','Linux'],android:['Android','Android'],ios:['iOS','iOS']};
const INTENT_PATTERNS = [
  ['web', /(?:^|\s)(?:(?:without|no) (?:a )?(?:downloads?|downloading|install(?:ation|ing)?)|(?:no need to )?(?:play|run) (?:in (?:a |the |my )?browser|online)|in (?:a |the )?browser|בלי (?:צורך ב)?(?:הורדה|להוריד|התקנה|להתקין)|ללא (?:הורדה|התקנה)|בדפדפן|ישירות בדפדפן)(?=\s|$)/gi],
  ['offline', /(?:^|\s)(?:without (?:the )?internet|no internet|offline|בלי אינטרנט|ללא אינטרנט|אופליין)(?=\s|$)/gi],
  ['mobile', /(?:^|\s)(?:(?:on|for) (?:a |my |the )?(?:mobile(?: phone)?|phones?|smartphones?)|mobile friendly|בטלפון|בטלפונים|לטלפון|בנייד|לנייד|בסמארטפון|לסמארטפון)(?=\s|$)/gi],
  ['desktop', /(?:^|\s)(?:(?:on|for) (?:a |my |the )?(?:pc|desktop|computer)|במחשב|למחשב)(?=\s|$)/gi],
  ['multiplayer', /(?:^|\s)(?:with (?:my )?friends|(?:2|two|multiple) players?|multiplayer|co op|co-op|רב משתתפים|מרובה משתתפים|עם חברים|לשני שחקנים|שני שחקנים|2 שחקנים|ל 2 שחקנים)(?=\s|$)/gi],
  ['solo', /(?:^|\s)(?:single player|solo|alone|one player|שחקן יחיד|לשחק לבד|לבד)(?=\s|$)/gi],
  ['windows', /(?:^|\s)(?:for|on) windows(?=\s|$)/gi],
  ['mac', /(?:^|\s)(?:for|on) (?:mac|macos)(?=\s|$)/gi],
  ['linux', /(?:^|\s)(?:for|on) linux(?=\s|$)/gi],
  ['android', /(?:^|\s)(?:for|on) android(?=\s|$)/gi],
  ['ios', /(?:^|\s)(?:for|on) (?:ios|iphone|ipad)(?=\s|$)/gi],
];
const QUERY_STOP=new Set([...STOP,...'project projects which any some something there please lets able available playable play playing get looking look search need that can fun things things to do cool stuff actually would like שאפשר שאוכל שיכול יכולים לשחק לשימוש להשתמש אפשרי שיהיה שיהיו שבו שבה כאלה דברים תן תביא לי בשביל בשבילי משהו עם של ב'.split(' ')]);
export function parseQuery(query) {
  const normalized=normalize(query);
  let text=normalized, filters=[];
  for(const [id,pattern] of INTENT_PATTERNS){
    const next=text.replace(pattern,' ');
    if(next!==text){filters.push(id);text=next.replace(/\s+/g,' ').trim()}
  }
  // A genre query should rank the genre, not incidental occurrences of the word "game".
  const gamePattern=/(?:^|\s)(?:games?|gaming|משחקים|משחקי|משחק)(?=\s|$)/gi;
  if(text.replace(gamePattern,' ').trim()!==text && (filters.length>0 || words(text).length>1)){
    filters.push('game');text=text.replace(gamePattern,' ').replace(/\s+/g,' ').trim();
  }
  text=text.replace(/שיעורי בית/g,'homework').replace(/בית ספר/g,'school')
    .replace(/תלת מ(?:י)?מד/g,'3d').replace(/בינה מלאכותית/g,'ai').replace(/הארי פוטר/g,'harry potter');
  let terms=[...new Set(words(text).filter(w=>!QUERY_STOP.has(w)))].slice(0,12);
  if(!terms.length&&!filters.length)terms=words(text).slice(0,12);
  return {normalized,text,terms,filters:[...new Set(filters)]};
}

export function runtimePlatforms(p){
  return platformsFor(p); // Re-evaluate legacy platform hints rather than trusting URL-derived data.
}
export function traitsFor(p, platforms = runtimePlatforms(p)) {
  const strong=normalize([p.name,p.title,p.description,...(p.search?.topics||[])].join(' '));
  const keywords=new Set(p.search?.keywords||[]);
  const web=browserEvidence(p);
  const mobileWeb=web&&/\b(?:mobile friendly|responsive|touch controls|mobile browser|phones?)\b|מותאם לנייד|תומך בטלפון|מגע/.test(strong);
  return {game:!!p.categories?.includes('games')&&p.name?.toLowerCase()!=='giamat13.github.io',web,mobile:platforms.some(x=>x==='android'||x==='ios')||mobileWeb,live:!!p.site&&!p.broken,
    mobileNative:platforms.some(x=>x==='android'||x==='ios'),desktop:platforms.some(x=>['windows','mac','linux'].includes(x)),
    multiplayer:!!p.multiplayer||/\b(?:multiplayer|co op|2 players|two players)\b|רב משתתפים|שני שחקנים/.test(strong),
    solo:/\b(?:single player|singleplayer|solo|one player)\b|שחקן יחיד/.test(strong),
    offline:!/\b(?:not offline|no offline|internet required|requires internet|online only)\b/.test(strong)&&/\b(?:offline|without internet|no internet)\b|ללא אינטרנט|בלי אינטרנט|אופליין/.test(strong),
    ...Object.fromEntries(platforms.map(k=>[k,true]))};
}
export function createSearch(projects, metadata = () => '') {
  const vocabulary = new Map();
  const docs = projects.map((p,index)=>{
    const tokens = new Map(), title = normalize(p.title), name = normalize(p.name);
    const platforms = runtimePlatforms(p);
    add(tokens,p.title,13); add(tokens,p.name,12);
    add(tokens,p.description,7); add(tokens,metadata(p),5);
    add(tokens,p.language,6); add(tokens,(p.search?.topics || []).join(' '),6);
    add(tokens,platforms.map(x=>x+' '+PLATFORMS[x]).join(' '),6);
    add(tokens,urlWords(p.site),8);
    add(tokens,(p.search?.keywords || []).join(' '),2.4);
    const releaseNames=(p.assets || []).map(a=>a.name).join(' ').replace(/[._-]/g,' ');
    add(tokens,releaseNames,4);
    if(p.download) add(tokens,'download',2);
    for(const [word,weight] of tokens) if(word.length>=3&&weight>=2.4&&!STOP.has(word)) vocabulary.set(word,(vocabulary.get(word)||0)+1);
    return {p,index,tokens,title,name,platforms,traits:traitsFor(p,platforms),joined:[compact(p.title),compact(p.name),compact(urlWords(p.site))].filter(Boolean)};
  });
  const fuzzyCache=new Map();
  function fuzzyWords(q){
    if(q.length<4 || q.length>38 || STOP.has(q)) return [];
    if(fuzzyCache.has(q)) return fuzzyCache.get(q);
    const max=q.length>=8?2:1, found=[];
    for(const [w,freq] of vocabulary){
      if(w===q||Math.abs(w.length-q.length)>max) continue;
      const d=editDistance(q,w);
      if(d<=max)found.push({w,d,freq});
    }
    found.sort((a,b)=>a.d-b.d||b.freq-a.freq);
    const top=found.slice(0,30);
    if(fuzzyCache.size>=200)fuzzyCache.clear();
    fuzzyCache.set(q,top);return top;
  }
  function tokenScore(d,q,fuzzy) {
    let best={term:q,word:q,score:0,weight:0,kind:'exact'};
    const offer=(word,weight,factor,kind)=>{
      const score=weight*factor;
      if(score>best.score)best={term:q,word,score,weight,kind};
    };
    offer(q,d.tokens.get(q)||0,1,'exact');
    const variants=[q];
    if(/^[בלמהוכש][א-ת]{3,}$/.test(q))variants.push(q.slice(1));
    for(const word of variants.slice(1))offer(word,d.tokens.get(word)||0,.8,'related');
    for(const [w,weight] of d.tokens){
      if(w===q)continue;
      if(q.length>=2&&w.startsWith(q))offer(w,weight,.72,'prefix');
      else if(q.length>=3&&w.includes(q))offer(w,weight,.30,'contains');
    }
    for(const variant of variants) for(const alt of aliases.get(variant)||[])
      offer(alt,d.tokens.get(alt)||0,variant===q?.70:.60,'related');
    // Do not let a weak, approximate README word outrank a clear title typo.
    if(best.score<4&&fuzzy)for(const {w,d:dist} of fuzzyWords(q)){
      const weight=d.tokens.get(w)||0;
      if(weight>=4)offer(w,weight,dist===1?.46:.32,'typo');
    }
    return best;
  }
  function search(query,{partial=false,fuzzy=true}={}){
    const intent=parseQuery(query), {normalized,terms,filters}=intent;
    if(!terms.length&&!filters.length)return docs.map(d=>({p:d.p,score:0,matched:0,reasons:[],intent}));
    const joined=compact(normalized), isPhrase=terms.length>1, results=[];
    for(const d of docs){
      const exactTitle=joined.length>=2&&d.joined.some(x=>x===joined);
      // Exact project names are always reachable even if their category is wrong.
      if(!exactTitle&&filters.some(id=>!d.traits[id]))continue;
      const details=terms.map(q=>tokenScore(d,q,fuzzy)),scores=details.map(x=>x.score);
      let matched=scores.filter(Boolean).length, score=scores.reduce((a,b)=>a+b,0);
      // One incidental README word must not win over strong evidence for every subject term.
      if(scores.length>1)score+=Math.min(...scores)*.8;
      if(exactTitle){matched=terms.length;score+=100;}
      else if(joined.length>=5&&d.joined.some(x=>x.startsWith(joined))){matched=terms.length;score+=22;}
      else if(isPhrase&&normalized.length>2&&(d.title.includes(normalized)||d.name.includes(normalized)))score+=18;
      if(filters.includes('mobile')&&d.traits.mobileNative)score+=3;
      if(filters.includes('web')&&d.traits.web)score+=2;
      if(matched===terms.length||(partial&&matched>0)){
        const reasons=details.filter(x=>x.score>0).map(x=>({...x,field:x.weight>=12?'title':x.weight>=7?'description':x.weight>=5?'metadata':'content'}));
        if(exactTitle&&!reasons.some(r=>r.field==='title'))reasons.unshift({term:normalized,word:normalized,field:'title',kind:'exact',score:100});
        results.push({p:d.p,score,matched,index:d.index,reasons,intent});
      }
    }
    results.sort((a,b)=>b.matched-a.matched||b.score-a.score||a.index-b.index);
    // Nearby keywords may be useful, but avoid a wall of weak mentions when clear results exist.
    if(!partial&&terms.length&&results.length){
      const leaders=results.filter(x=>x.score>=Math.min(7,results[0].score*(terms.length===1?.60:.45)));
      if(leaders.length)return leaders;
    }
    return results;
  }
  function corrections(query){
    const parsed=parseQuery(query);
    const terms=words(query);
    const candidates=[];
    for(const [i,q] of terms.entries()){
      if(!parsed.terms.includes(q)||vocabulary.has(q)||aliases.has(q)||QUERY_STOP.has(q)||(/^[בלמהוכש][א-ת]{3,}$/.test(q)&&aliases.has(q.slice(1))))continue;
      for(const {w} of fuzzyWords(q).slice(0,3)){
        const next=terms.map((x,j)=>i===j?w:x).join(' ');
        if(search(next,{fuzzy:false}).length)candidates.push(next);
      }
    }
    return [...new Set(candidates)].slice(0,3);
  }
  const byProject=new Map(docs.map(d=>[d.p,d]));
  return {search, corrections, parseQuery, traits:p=>byProject.get(p)?.traits||traitsFor(p), platforms:p=>byProject.get(p)?.platforms || platformsFor(p)};
}

