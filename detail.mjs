import {applyPreferences,language,theme,t,categoryLabel,KEYS,saveLocal,favorites,toggleFavorite,rememberProject,repoPath,readmeInfo,devicePlatform,recommendedAsset} from './catalog.mjs';
const el=id=>document.getElementById(id);
const p=JSON.parse(el('project-data').textContent);
let locale=language(),readmeStatus='loading',releaseStatus='loading',releaseData=null;
function tr(key){return t(key,locale)}
function updateFavorite(){const saved=favorites().includes(p.name),b=el('detail-favorite');b.textContent=saved?'♥':'♡';b.setAttribute('aria-pressed',String(saved));b.setAttribute('aria-label',tr(saved?'saved':'save'))}
function localizedDate(value){try{return new Intl.DateTimeFormat(locale==='he'?'he-IL':'en-US',{dateStyle:'medium'}).format(new Date(value))}catch{return ''}}
function update(){
  locale=language();applyPreferences();document.querySelectorAll('[data-i18n]').forEach(e=>e.textContent=tr(e.dataset.i18n));document.querySelectorAll('[data-category]').forEach(e=>e.textContent=categoryLabel(e.dataset.category,locale));
  el('detail-language').textContent=locale==='he'?'English':'עברית';el('detail-theme').value=theme();el('detail-theme').setAttribute('aria-label',tr('theme'));
  el('readme-state').textContent=tr(readmeStatus);el('release-state').textContent=tr(releaseStatus);
  if(releaseData)el('release-date').textContent=localizedDate(releaseData.published_at);
  document.querySelectorAll('time[datetime]').forEach(e=>{const d=localizedDate(e.dateTime);if(d)e.textContent=d});
  const asset=recommendedAsset(p.assets,devicePlatform()),rec=el('recommended-download');
  if(rec&&asset){rec.hidden=false;rec.replaceChildren();const a=document.createElement('a');a.className='btn main';a.href=asset.url;a.textContent=tr('recommendedDownload')+': '+asset.name;rec.append(a)}
  updateFavorite();
}
el('detail-language').onclick=()=>{saveLocal(KEYS.language,locale==='he'?'en':'he');update()};
el('detail-theme').onchange=()=>{saveLocal(KEYS.theme,el('detail-theme').value);applyPreferences()};
el('detail-favorite').onclick=()=>{toggleFavorite(p.name);updateFavorite()};
el('detail-share').onclick=async()=>{
  try{if(navigator.share){await navigator.share({title:p.title,url:location.href});return}
    await navigator.clipboard.writeText(location.href);el('detail-status').textContent=tr('copied');
  }catch(e){if(e.name!=='AbortError')el('detail-status').textContent=tr('shareFailed')}
};
rememberProject(p.name);update();
const repo=repoPath(p.source);
async function get(url,kind='text'){
  const r=await fetch(url,{signal:AbortSignal.timeout(8000)});
  if(!r.ok)throw Error(String(r.status));return kind==='json'?r.json():r.text();
}
async function loadReadme(){
  if(!repo)throw Error('Unknown repo');
  const root='https://raw.githubusercontent.com/'+repo+'/HEAD/';
  let text='';
  for(const path of ['README.md','readme.md','README','README.rst']){
    try{text=await get(root+path);if(text.trim())break}catch(e){if(String(e.message)!=='404')throw e}
  }
  if(!text)throw Error('README not found');
  const info=readmeInfo(text,repo);
  el('readme-state').hidden=!!info.summary;
  el('readme-summary').textContent=info.summary;el('readme-summary').hidden=!info.summary;
  if(info.instructions){el('how-text').textContent=info.instructions;el('how-section').hidden=false}
  for(const [i,image] of info.images.entries()){
    const a=document.createElement('a');a.href=image.src;a.target='_blank';a.rel='noopener noreferrer';
    const img=document.createElement('img');img.src=image.src;img.alt=image.alt||p.title+' — '+(i+1);img.loading='lazy';img.decoding='async';
    img.onerror=()=>{a.remove();if(!el('gallery').children.length)el('gallery-section').hidden=true};
    a.append(img);el('gallery').append(a);
  }
  el('gallery-section').hidden=!info.images.length;
  for(const [i,url] of info.videos.entries()){const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.className='btn';a.textContent='▶ '+(i+1);el('videos').append(a)}
  el('video-section').hidden=!info.videos.length;
  readmeStatus='readmeUnavailable';if(!info.summary)update();
}
async function loadRelease(){
  if(!repo||!p.release){releaseStatus='releaseUnavailable';update();return}
  releaseData=await get('https://api.github.com/repos/'+repo+'/releases/latest','json');
  if(!releaseData?.tag_name)throw Error('Missing release');
  el('release-state').hidden=true;el('release-info').hidden=false;
  el('release-version').textContent=releaseData.name||releaseData.tag_name;
  el('release-notes').textContent=String(releaseData.body||'—').slice(0,5000);update();
}
loadReadme().catch(()=>{readmeStatus='readmeUnavailable';update()});
loadRelease().catch(()=>{releaseStatus='releaseUnavailable';update()});
