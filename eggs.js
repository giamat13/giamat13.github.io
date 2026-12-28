// secret words in the search box; index.html loads this last and its data, render(), norm() etc. are used from here
(function EGGS(){
'use strict';
const root=document.documentElement,calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const rnd=(a,b)=>a+Math.random()*(b-a),svg=s=>`url("data:image/svg+xml,${encodeURIComponent(s)}")`;
const el=(tag,cls,html='')=>{const e=document.createElement(tag);e.className=cls;e.innerHTML=html;return e};
const key=s=>norm(s).trim().replace(/\s+/g,' ');
// edit distance, neighbours swapped count as one; short words must be exact
function dist(a,b){
  const d=[];for(let i=0;i<=a.length;i++)d[i]=[i];for(let j=1;j<=b.length;j++)d[0][j]=j;
  for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){
    d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
    if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1);
  }
  return d[a.length][b.length];
}
const near=(m,k)=>{const max=m.length<=4?0:m.length<=7?1:2;return max>0&&Math.abs(m.length-k.length)<=max&&dist(m,k)<=max};

// ---------- one egg at a time; everything it adds is tied to `ctl` and goes away with it ----------
let egg=null,ctl=null,undo=[];
const on=(t,type,fn,o)=>t.addEventListener(type,fn,{...o,signal:ctl.signal});
const put=(node,where=document.body)=>{where.append(node);undo.push(()=>node.remove());return node};
const loop=fn=>{const s=ctl.signal;let last=performance.now();requestAnimationFrame(function f(t){if(s.aborted)return;fn(t/1000,Math.min(.05,Math.max(0,(t-last)/1000)));last=t;requestAnimationFrame(f)})};
const every=(ms,fn)=>{const t=setInterval(fn,ms);undo.push(()=>clearInterval(t))};
const rows=()=>document.querySelectorAll('#root .row');
// only rows near the screen move, so a phone does not hold 200 layers
function drift(){
  const io=new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle('egg-in',e.isIntersecting)),{rootMargin:'160px'});
  undo.push(()=>{io.disconnect();rows().forEach(r=>{r.classList.remove('egg-in');if(!r.classList.length)r.removeAttribute('class')})});
  return()=>rows().forEach(r=>io.observe(r));
}
function stop(){
  if(!egg)return;
  ctl.abort();undo.reverse().forEach(f=>f());undo=[];egg=null;
  delete root.dataset.egg;delete root.dataset.night;
}
function start(e){
  stop();egg=e;ctl=new AbortController();
  root.dataset.egg=e.id;if(e.night)root.dataset.night='';
  const x=put(el('button','egg-x','Back to normal'));x.type='button';on(x,'click',stop);
  on(document,'keydown',k=>{if(k.key==='Escape'&&!document.querySelector('.downloads[open],.egg-card'))stop()},{capture:true});
  e.start?.();e.paint?.();
  if(e.paint){const mo=new MutationObserver(()=>e.paint&&egg===e&&e.paint());mo.observe($('root'),{childList:true,subtree:true});undo.push(()=>mo.disconnect())}
  gtag('event','egg_found',{egg:e.id});
  if(e.list){// the list is below the fold on a phone, so bring it into view
    const bar=document.querySelector('.bar'),at=document.querySelector('.egg-board:not([hidden])')||$('root');
    scrollTo({top:scrollY+at.getBoundingClientRect().top-(getComputedStyle(bar).position==='sticky'?bar.offsetHeight:0)-8,behavior:calm()?'auto':'smooth'});
  }
}

// ---------- 1. darkness: the pointer is a lantern ----------
const INK=svg(`<svg xmlns="http://www.w3.org/2000/svg" width="420" height="760" fill="none" stroke="#9DB8FF" stroke-width="1.6"><g stroke-dasharray="3 5"><path d="M40 90 95 60 150 98 212 70 260 130 205 170 150 98"/><path d="M300 330 350 300 385 352 340 400 300 330 250 372"/><path d="M60 560 110 610 180 590 230 640 300 600"/></g><g fill="#FFE9A8" stroke="none">${[[40,90],[95,60],[150,98],[212,70],[260,130],[205,170],[300,330],[350,300],[385,352],[340,400],[250,372],[60,560],[110,610],[180,590],[230,640],[300,600]].map(([x,y])=>`<path d="M${x} ${y-8}l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>`).join('')}</g><path d="M345 90a34 34 0 1 0 30 48 27 27 0 1 1-30-48z"/><g fill="#C9D8FF" stroke="none" font-family="cursive" font-style="italic" font-size="25"><text x="34" y="262" transform="rotate(-5 34 262)">You can see in the dark</text><text x="120" y="478" transform="rotate(4 120 478)">shh...</text></g></svg>`);
function dark(){
  const ink=put(el('div','egg-ink')),veil=put(el('div','egg-veil'));
  ink.style.backgroundImage=INK;
  let x=innerWidth/2,y=innerHeight*.4,tx=x,ty=y,busy=false;const R=Math.min(210,innerWidth*.42),s=ctl.signal;
  const draw=()=>{
    if(s.aborted)return;
    const k=calm()?1:.28;x+=(tx-x)*k;y+=(ty-y)*k;
    veil.style.transform=`translate(${x}px,${y}px)`;
    ink.style.webkitMaskImage=ink.style.maskImage=`radial-gradient(circle ${R}px at ${x}px ${y}px,#000 45%,transparent)`;
    ink.style.backgroundPosition=`0 ${-scrollY}px`;
    busy=Math.hypot(tx-x,ty-y)>.5;if(busy)requestAnimationFrame(draw);
  };
  const move=(a,b)=>{tx=a;ty=b;if(!busy){busy=true;requestAnimationFrame(draw)}};
  veil.style.setProperty('--r',R+'px');draw();
  on(window,'pointermove',e=>move(e.clientX,e.clientY));
  // a browser cancels pointer events once a finger scrolls, touch events go on
  for(const t of['touchstart','touchmove'])on(window,t,e=>move(e.touches[0].clientX,e.touches[0].clientY),{passive:true});
  on(window,'scroll',()=>move(tx,ty),{passive:true});
}
function lumos(){
  if(egg?.id==='dark')stop();
  if(calm())return;
  const f=el('div','egg-flash');document.body.append(f);setTimeout(()=>f.remove(),1100);
}

// ---------- 2. every number is 42 ----------
const NUMS='#h,#count,#cats small,#lang option,#news-text,.ny-time,#root .month h2,#root .when';
function a42(){
  const was=new Map(),h=$('h'),q=$('q'),keep=[h.dataset.text,q.placeholder];
  const fix=()=>{
    for(const e of document.querySelectorAll(NUMS))for(let w=document.createTreeWalker(e,4),n;n=w.nextNode();){
      const v=n.data.replace(/\d+/g,'42');if(v!==n.data){was.set(n,n.data);n.data=v}
    }
  };
  h.dataset.text=keep[0].replace(/\d+/g,'42');q.placeholder=keep[1].replace(/\d+/g,'42');fix();
  const mo=new MutationObserver(fix);mo.observe(document.body,{childList:true,characterData:true,subtree:true});
  const t=put(el('button','egg-towel',`<svg viewBox="0 0 60 116" width="60" height="116" aria-hidden="true"><path d="M8 0h44v8H8z" fill="#8C6A4A"/><path d="M6 5h48l2 92q-13 6-26 0t-26 0z" fill="#FF7FC4"/><path d="M5.4 30h49.2l.2 9H5.200zM4.700 70h50.600l.2 9H4.500z" fill="#FFF3A0"/><path d="M4 97v12m7-10v12m7-12v11m7-11v12m7-11v11m7-11v12m7-12v11m7-13v12" stroke="#FF7FC4" stroke-width="3"/><path d="M18 5q3 46-1 93M42 5q-3 46 1 93" stroke="#0002" fill="none" stroke-width="2"/></svg>`));
  t.type='button';t.setAttribute('aria-label','Pull the towel');
  let from=null,d=0;
  on(t,'pointerdown',e=>{from=e.clientY;d=0;t.setPointerCapture(e.pointerId)});
  on(t,'pointermove',e=>{if(from===null)return;d=Math.max(0,Math.min(90,e.clientY-from));t.style.translate=`0 ${d}px`;if(d>=60)stop()});
  on(t,'pointerup',()=>{from=null;t.style.translate=''});
  on(t,'click',stop);
  undo.push(()=>{mo.disconnect();was.forEach((v,n)=>{if(n.data===v.replace(/\d+/g,'42'))n.data=v});h.dataset.text=keep[0];q.placeholder=keep[1]});
}

// ---------- 3. creative mode: projects are blocks that break ----------
const STUFF=[['#B5654A','#8E4632','#D08163'],['#6FA05A','#4D7A3D','#93C07B'],['#8D93A3','#666C7C','#B3B8C6'],['#D9BE83','#B39657','#F0DBA9'],['#8E6CC0','#6A4B99','#B296DC']];
const CRACK=[1,2].map(n=>svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 20" shape-rendering="crispEdges" fill="#1A1410"><path d="M16 8h2v2h-2zM14 10h2v2h-2zM18 6h2v2h-2zM12 12h2v2h-2zM20 4h2v2h-2zM18 10h2v2h-2z"/>${n>1?'<path d="M22 2h2v2h-2zM10 14h2v2h-2zM8 16h2v2H8zM20 12h2v2h-2zM22 14h2v2h-2zM24 16h2v2h-2zM12 8h2v2h-2zM10 6h2v2h-2zM8 4h2v2H8zM24 6h2v2h-2zM26 8h2v2h-2zM4 2h2v2H4z"/>':''}</svg>`));
let gone=new Set();
const nameOf=r=>r.querySelector('h3 a').getAttribute('href');
function pixels(img){
  if(!egg||egg.id!=='blocks'||img.dataset.was||!img.naturalWidth)return;
  const c=document.createElement('canvas');c.width=32;c.height=20;
  const g=c.getContext('2d');g.drawImage(img,0,0,32,20);
  try{img.dataset.was=img.getAttribute('src');img.src=c.toDataURL()}catch{delete img.dataset.was}
}
function blocksPaint(){
  rows().forEach((r,i)=>{
    if(r.dataset.block)return;
    r.dataset.block=1;const m=STUFF[(nameOf(r).length+i)%STUFF.length];
    r.style.cssText=`--m:${m[0]};--m1:${m[1]};--m2:${m[2]}`;
    let f=r.querySelector('.thumb');
    if(!f){f=el('div','thumb egg-face');f.setAttribute('aria-hidden','true');r.querySelector('.name').prepend(f)}
    else if(f.complete)pixels(f);else on(f,'load',()=>pixels(f),{once:true});
    if(gone.has(nameOf(r)))r.dataset.gone='';
  });
}
function shatter(f,m){
  const b=f.getBoundingClientRect();
  for(let i=0;i<18;i++){
    const s=rnd(8,18),x=b.left+rnd(0,b.width-s),y=b.top+rnd(0,b.height-s),c=el('i','egg-bit');
    c.style.cssText=`left:${x}px;top:${y}px;width:${s}px;height:${s}px;background:${m[i%3]}`;document.body.append(c);
    const dx=(x-b.left-b.width/2)*rnd(.6,1.6);
    c.animate([{transform:'none'},{transform:`translate(${dx*.5}px,${rnd(-70,-25)}px) rotate(${rnd(-120,120)}deg)`,offset:.3,easing:'ease-in'},{transform:`translate(${dx}px,${rnd(160,300)}px) rotate(${rnd(-300,300)}deg)`,opacity:.9}],{duration:rnd(650,1000),easing:'ease-out'}).finished.then(()=>c.remove(),()=>c.remove());
  }
}
function blocks(){
  gone=new Set();
  on($('root'),'click',e=>{
    const r=e.target.closest('.row');if(!r)return;
    if('gone' in r.dataset){delete r.dataset.gone;delete r.dataset.hit;gone.delete(nameOf(r));e.preventDefault();return}
    const f=e.target.closest('.thumb');if(!f)return;
    const n=(+r.dataset.hit||0)+1;r.dataset.hit=n;f.style.setProperty('--crack',CRACK[n-1]||'none');
    r.querySelector('.name').style.setProperty('--crack',CRACK[n-1]||'none');
    if(n<3){if(!calm())f.animate([{transform:'translate(2px,1px)'},{transform:'translate(-2px,0)'},{transform:'none'}],150);return}
    if(!calm())shatter(f,['--m','--m1','--m2'].map(v=>r.style.getPropertyValue(v)));
    r.dataset.gone='';gone.add(nameOf(r));
  });
  undo.push(()=>{
    document.querySelectorAll('.egg-face,.egg-bit').forEach(f=>f.remove());
    rows().forEach(r=>{
      for(const k of['block','hit','gone'])delete r.dataset[k];r.removeAttribute('style');r.querySelector('.name').removeAttribute('style');
      const i=r.querySelector('img.thumb');if(i){i.removeAttribute('style');if(i.dataset.was){i.setAttribute('src',i.dataset.was);delete i.dataset.was}}
    });
  });
}

// ---------- 4. sea: water fills half the screen and leans with the phone ----------
// down on the screen, from the tilt of the phone (same maths as the snow)
function down(e){
  if(e.beta===null||e.gamma===null)return null;
  const rad=Math.PI/180,x=Math.cos(e.beta*rad)*Math.sin(e.gamma*rad),y=Math.sin(e.beta*rad),a=((screen.orientation?screen.orientation.angle:window.orientation||0)+360)%360;
  const [sx,sy]=a===90?[y,-x]:a===180?[-x,-y]:a===270?[-y,x]:[x,y],w=Math.min(1,Math.hypot(sx,sy)/.35);
  return[sx*w,sy*w+1-w];
}
function sea(){
  if(calm())return;
  const cv=put(el('canvas','egg-sea')),g=cv.getContext('2d'),STEP=6;cv.setAttribute('aria-hidden','true');
  let W,H,h,v,level=0,lean=0,want=0,fizz=[];
  const size=()=>{const d=Math.min(2,devicePixelRatio||1);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0);const n=Math.ceil(W/STEP)+2;h=new Float32Array(n);v=new Float32Array(n)};
  size();on(window,'resize',size);
  const poke=(x,f)=>{const i=x/STEP|0;for(let k=-4;k<=4;k++)if(v[i+k]!==undefined)v[i+k]+=f*(1-Math.abs(k)/5)};
  const top=x=>H-level*H*.5+(x-W/2)*lean;
  on(window,'pointerdown',e=>{poke(e.clientX,260);if(e.clientY>top(e.clientX))for(let i=0;i<9;i++)fizz.push({x:e.clientX+rnd(-14,14),y:e.clientY+rnd(-8,8),r:rnd(2,6)})});
  on(window,'pointermove',e=>{if(Math.abs(e.clientY-top(e.clientX))<40)poke(e.clientX,Math.max(-50,Math.min(50,e.movementY*8||12)))});
  let sy=scrollY;on(window,'scroll',()=>{const d=scrollY-sy;sy=scrollY;poke(rnd(0,W),Math.max(-160,Math.min(160,d*5)))},{passive:true});
  const tilt=e=>{const d=down(e);if(d)want=Math.max(-.9,Math.min(.9,-d[0]/Math.max(.25,Math.abs(d[1]))))};
  on(window,'deviceorientation',tilt);
  const ask=window.DeviceOrientationEvent&&DeviceOrientationEvent.requestPermission;// iOS asks, and only after a tap
  if(ask)on(window,'click',()=>ask.call(DeviceOrientationEvent).then(r=>{if(r==='granted'&&egg?.id==='sea')on(window,'deviceorientation',tilt)}).catch(()=>{}),{once:true,capture:true});
  loop((t,dt)=>{
    level+=(1-level)*Math.min(1,dt*1.1);lean+=(want-lean)*Math.min(1,dt*3);
    for(let s=0;s<2;s++){
      for(let i=0;i<h.length;i++){const l=h[i-1]??h[i],r=h[i+1]??h[i];v[i]+=((l+r-2*h[i])*900-h[i]*14-v[i]*1.6)*dt/2}
      for(let i=0;i<h.length;i++)h[i]=Math.max(-90,Math.min(90,h[i]+v[i]*dt/2));
    }
    const y=(x,k)=>top(x)+h[Math.min(h.length-1,x/STEP|0)]*k+Math.sin(x*.018+t*1.5)*6*k+Math.sin(x*.041-t*2.1)*3;
    g.clearRect(0,0,W,H);
    for(const [k,o,c] of[[.5,-10,'rgba(84,190,214,.30)'],[1,0,'']]){
      g.beginPath();g.moveTo(0,H+5);for(let x=0;x<=W+STEP;x+=STEP)g.lineTo(x,y(x,k)+o);g.lineTo(W+STEP,H+5);
      if(c)g.fillStyle=c;else{const q=g.createLinearGradient(0,H-level*H*.5,0,H);q.addColorStop(0,'rgba(58,164,214,.34)');q.addColorStop(1,'rgba(8,84,150,.5)');g.fillStyle=q}
      g.fill();
    }
    g.beginPath();for(let x=0;x<=W+STEP;x+=STEP)g.lineTo(x,y(x,1));g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=2.5;g.stroke();
    if(Math.random()<dt*5)fizz.push({x:rnd(0,W),y:H+8,r:rnd(1.5,5)});
    fizz=fizz.filter(b=>{b.y-=(30+b.r*14)*dt;b.x+=Math.sin(t*3+b.r*9)*.4;if(b.y<y(b.x,1)){poke(b.x,-b.r*5);return false}g.beginPath();g.arc(b.x,b.y,b.r,0,7);g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=1.2;g.stroke();return true});
  });
}

// ---------- 6. chess: the list is a board ----------
const KNIGHT='<svg viewBox="0 0 45 45" aria-hidden="true"><g stroke="#fff" stroke-width="1.8" stroke-linejoin="round" fill="#FF48B0"><path d="M14 36c0-8 8-10 8-17l-6 3c-2 3-5 4-7 2s-1-4 1-7c3-5 5-9 10-11l1-4 4 4c8 2 11 9 11 17 0 5-1 9-2 13z"/><path d="M10 36h27v5H10z"/></g><circle cx="19" cy="13" r="1.700" fill="#fff"/></svg>';
let board,horse,at,had;
function boardPaint(){
  const list=[...shownNow].sort((a,b)=>!!b.thumb-!!a.thumb).slice(0,64),k=list.map(p=>p.name).join('|');
  if(k===had)return;
  had=k;board.hidden=!list.length;root.toggleAttribute('data-noboard',!list.length);
  document.querySelector('.egg-card')?.remove();
  board.querySelectorAll('.egg-sq').forEach(s=>s.remove());
  for(let i=0;i<64;i++){
    const p=list[i],s=el(p?'button':'div','egg-sq'+((i+(i>>3))%2?' b':''));
    if(p){
      s.type='button';s.setAttribute('aria-label',p.title);
      if(p.thumb){const m=el('img','');m.removeAttribute('class');m.src=p.thumb;m.alt='';m.loading='lazy';s.append(m)}else s.append(el('b','',esc([...p.title][0].toUpperCase())));
      s.onclick=()=>card(p,s);
    }
    board.insertBefore(s,horse);
  }
}
function card(p,s){
  document.querySelector('.egg-card')?.remove();
  const c=el('div','egg-card',`<button type="button" aria-label="Close">×</button><b>${esc(p.title)}</b>${p.description?`<p>${esc(p.description)}</p>`:''}<div>${p.site?btn(p.site,'Open site',1):''}${btn('/p/'+encodeURIComponent(p.name),'Details',!p.site)}</div>`);
  c.setAttribute('role','dialog');c.setAttribute('aria-label',p.title);
  const shut=()=>{c.remove();s.classList.remove('on')};
  board.querySelector('.on')?.classList.remove('on');s.classList.add('on');
  c.firstChild.onclick=()=>{shut();s.focus({preventScroll:true})};
  c.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();c.firstChild.click()}};
  if(p.site)c.querySelector('.btn.main').addEventListener('click',()=>remember(p));
  document.body.append(c);c.querySelector('.btn').focus({preventScroll:true});
}
function chess(){
  board=el('section','egg-board wrap');board.setAttribute('aria-label','Projects');had=null;at=[6,7];
  horse=el('div','egg-horse',KNIGHT);board.append(horse);
  $('root').before(board);
  undo.push(()=>{board.remove();document.querySelector('.egg-card')?.remove();root.removeAttribute('data-noboard')});
  const place=()=>`translate(${at[0]*100}%,${at[1]*100}%)`;
  horse.style.transform=place();
  if(calm())return;
  every(1500,()=>{
    const to=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]].map(([x,y])=>[at[0]+x,at[1]+y]).filter(([x,y])=>x>=0&&y>=0&&x<8&&y<8);
    const a=at,b=at=to[Math.random()*to.length|0];
    horse.style.transform=place();
    horse.animate([{transform:`translate(${a[0]*100}%,${a[1]*100}%)`},{transform:`translate(${(a[0]+b[0])*50}%,${(a[1]+b[1])*50-70}%) scale(1.25)`},{transform:place()}],{duration:520,easing:'ease-in-out'});
  });
}

// ---------- 7. snow: the Christmas snow, any day ----------
function snowfall(){
  const was=snowOn,season=root.dataset.season;
  snow(8);
  undo.push(()=>{if(!was)stopSnow();if(season)root.dataset.season=season;else delete root.dataset.season});
}


function minecraftMining(){
  const host=$('root'), board=put(el('section','egg-mine'),host.parentNode);
  host.after(board);
  const hud=el('div','mine-hud','⛏ Minecraft Invasion · <span role="status">💎 0 / 13</span> · Hold to mine');
  const grid=el('div','mine-grid');board.append(hud,grid);
  let count=0, timer=0, active=null;
  const total=Math.max(52,data.length), prizes=new Set();
  while(prizes.size<13)prizes.add(Math.floor(Math.random()*total));
  const gold=Array.from({length:total},(_,i)=>i).find(i=>!prizes.has(i));
  const pick=svg('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 16 16"><path fill="#75482d" d="M2 13h2v2H2zM4 11h2v2H4zM6 9h2v2H6zM8 7h2v2H8z"/><path fill="#50e0dc" d="M3 1h8v2H3zM11 3h2v8h-2zM9 3h2v4H9z"/></svg>');
  grid.style.cursor=pick+' 16 16, crosshair';
  const cancel=()=>{clearTimeout(timer);if(active)active.classList.remove('mining');active=null};
  undo.push(cancel);
  let audio;
  undo.push(()=>{if(audio)audio.close().catch(()=>{})});
  function sound(){
    try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;audio ||= new A();audio.resume().catch(()=>{});const o=audio.createOscillator(),g=audio.createGain();o.type='triangle';o.frequency.setValueAtTime(140,audio.currentTime);o.frequency.exponentialRampToValueAtTime(55,audio.currentTime+.12);g.gain.setValueAtTime(.06,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.15);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+.15)}catch{}
  }
  function mine(b,i){
    if(b.disabled)return;
    cancel();sound();if(!calm())shatter(b,['#777','#a5a5a5','#65513b']);
    b.disabled=true;b.classList.add('mined');
    b.textContent=prizes.has(i)?'💎':i===gold?'🏆':'';
    if(i===gold)b.setAttribute('aria-label','Secret golden treasure');
    if(prizes.has(i)){
      count++;hud.querySelector('span').textContent='💎 '+count+' / 13'+(count===13?' · GIAMAT13 Miner unlocked!':'');
      if(count===13)try{localStorage.setItem('giamat13-miner','true')}catch{}
    }
  }
  for(let i=0;i<total;i++){
    const b=el('button','mine-block mine-type-'+(i%5));b.type='button';b.setAttribute('aria-label','Mine block '+(i+1));grid.append(b);
    on(b,'pointerdown',e=>{if(e.button!==0||b.disabled)return;cancel();active=b;b.setPointerCapture(e.pointerId);b.classList.add('mining');timer=setTimeout(()=>mine(b,i),650)});
    for(const t of ['pointerup','pointercancel','lostpointercapture'])on(b,t,()=>{if(active===b)cancel()});
    on(b,'click',e=>{if(e.detail===0)mine(b,i)});
    on(b,'contextmenu',e=>e.preventDefault());
  }
  undo.push(()=>document.querySelectorAll('.egg-bit').forEach(b=>b.remove()));
  board.scrollIntoView({block:'start',behavior:'auto'});
}
let minecraftCount=0,minecraftSeen=false;
function minecraftTrigger(){
  const q=$('q'), exact=q.value.trim().toLowerCase()==='minecraft';
  if(!exact){minecraftSeen=false;return false}
  if(minecraftSeen)return true;
  minecraftSeen=true;
  if(++minecraftCount===3){minecraftCount=0;q.value='';minecraftSeen=false;render();q.blur();start({id:'minecraft',start:minecraftMining})}
  return true;
}

const EGGLIST=[
  {id:'dark',night:1,match:['nox','נוקס'],start:dark},
  {id:'a42',night:1,match:['42','dont panic','אל פאניקה'],start:a42},
  {id:'blocks',match:['/gamemode creative','gamemode creative','מצב יצירתי'],list:1,start:blocks,paint:blocksPaint},
  {id:'sea',match:['poseidon','פוסידון'],start(){sea();this.paint=drift()}},
  {id:'float',list:1,match:['wingardium leviosa','leviosa','וינגרדיום לביוסה','לביוסה'],start(){this.paint=drift()}},
  {id:'board',list:1,match:['checkmate','שח מט','שחמט'],start:chess,paint:boardPaint},
  {id:'snow',match:['let it snow','שלג'],start:snowfall},
  {match:['lumos','לומוס'],run:lumos},
  {match:['/gamemode survival','gamemode survival','מצב הישרדות'],run(){if(egg?.id==='blocks')stop()}},
];
function check(){
  clearTimeout(wait);
  const q=$('q'),k=key(q.value);if(!data.length)return;if(minecraftTrigger())return;if(k)minecraftCount=0;if(!k)return;
  const words=k.split(' '),real=data.some(p=>words.every(w=>p.hay.includes(w)));
  const e=EGGLIST.find(e=>e.match.includes(k))||(!real&&EGGLIST.find(e=>e.match.some(m=>near(m,k))));
  if(!e)return;
  if(!real){q.value='';render()}
  if(document.activeElement===q)q.blur();
  e.run?e.run():start(e);
}
let wait;
$('q').addEventListener('input',()=>{if($('q').value.trim().toLowerCase()!=='minecraft')minecraftSeen=false;clearTimeout(wait);wait=setTimeout(check,500)});
$('q').addEventListener('keydown',e=>{if(e.key==='Enter')check()});
// ?q= in the address: wait for the projects
if($('q').value||new URLSearchParams(location.search).get('q')){
  if(data.length)check();
  else{const mo=new MutationObserver(()=>{if(data.length){mo.disconnect();check()}});mo.observe($('root'),{childList:true})}
}

document.head.append(Object.assign(document.createElement('style'),{textContent:`
[data-egg] body{overflow-x:clip}
[data-egg=minecraft] #root{display:none}
.egg-mine{max-width:1050px;margin:24px auto 100px;padding:12px;font-family:monospace;color:#fff;background:#252525;border:5px solid #555}
.mine-hud{position:sticky;top:0;z-index:2;background:#222;padding:12px;border:3px solid #888;font-weight:bold}
.mine-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:5px;padding:12px}
.mine-block{position:relative;aspect-ratio:1;border:0;border-radius:0;cursor:inherit;touch-action:none;user-select:none;background:conic-gradient(#ffffff18 25%,#0002 0 50%,transparent 0 75%,#0001 0) 0 0/24px 24px,#777;box-shadow:inset 4px 4px #fff4,inset -4px -4px #0005;font-size:28px}
.mine-type-0{background-color:#795033;border-top:12px solid #549d38}.mine-type-1{background-color:#80563c}.mine-type-2{background-color:#777}.mine-type-3{background-color:#666}.mine-type-4{background-color:#929292}
.mine-block.mining:after{content:"";position:absolute;inset:0;background:repeating-conic-gradient(from 30deg at 45% 50%,transparent 0 35deg,#111 36deg 39deg,transparent 40deg 75deg);animation:mine-crack .65s linear both}
@keyframes mine-crack{from{opacity:.15}to{opacity:1}}
.mine-block.mined{background:#151515;border:0;box-shadow:none;cursor:default}
@media(prefers-reduced-motion:reduce){.mine-block.mining:after{animation:none}}

.egg-x{position:fixed;z-index:10001;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);min-height:44px;padding:0 22px;border:2px solid #233B7E;border-radius:999px;background:#fff;color:#233B7E;font:700 1rem var(--body);box-shadow:4px 4px 0 #FF48B0;cursor:pointer;white-space:nowrap}
[data-night]{color-scheme:dark}
[data-night] :is(.search input,select,.download-menu){background:#141B36}
[data-night] :is(.seg button,.cats button,.news button)[aria-pressed=true],[data-night] :is(.btn.main,.empty button){color:#0A0F1E}
[data-night] .btn:hover{background:#26305C}[data-night] .btn.main:hover{background:var(--ink)}
[data-night] .ny{background:#1B2448}[data-night] .thumb{background:#1B2448}
[data-egg=dark]{--paper:#0A0F1E;--ink:#F0F4FF;--ink-soft:#C3CEF3;--pink-wash:#7A2B63;--yellow:#262E58;--rule:#2C376A}
.egg-veil,.egg-ink,.egg-flash,.egg-sea{position:fixed;pointer-events:none}
.egg-veil{z-index:9998;left:-100vmax;top:-100vmax;width:200vmax;height:200vmax;background:radial-gradient(circle,rgba(255,214,120,.20) 0,rgba(255,214,120,.06) calc(var(--r)*.6),rgba(3,6,16,.54) var(--r))}
.egg-ink{z-index:9997;inset:0;opacity:.6}
.egg-flash{z-index:9999;inset:0;background:radial-gradient(circle,#FFF6D0,rgba(255,226,140,.55));animation:egg-flash 1.1s ease-out forwards}
@keyframes egg-flash{to{opacity:0}}
[data-egg=a42]{--paper:#0C0828;--ink:#F4EFFF;--ink-soft:#C3B8EE;--pink-wash:#7A2B63;--yellow:#33246B;--rule:#352A6B}
[data-egg=a42] body:before{content:"";position:fixed;inset:-20px;z-index:-1;pointer-events:none;background:radial-gradient(circle at 20px 30px,#fff 1.2px,transparent 2px) 0 0/170px 190px,radial-gradient(circle at 90px 110px,#FFF3A0 1.5px,transparent 2.4px) 0 0/230px 260px,radial-gradient(circle at 150px 60px,#FF9AD5 1px,transparent 1.8px) 0 0/310px 210px,radial-gradient(ellipse at 80% 10%,#4B2A9080,transparent 55%),radial-gradient(ellipse at 10% 80%,#A02A7A55,transparent 50%)}
.egg-towel{position:fixed;z-index:10000;top:0;right:max(8px,calc(50vw - 560px));padding:0;border:0;background:none;cursor:grab;touch-action:none;transform-origin:50% 0;filter:drop-shadow(0 4px 8px #0008)}
.egg-towel svg{display:block}
[data-egg=blocks]{--paper:#CFE9F7;--ink:#2B2320;--ink-soft:#4C413B;--pink:#C05A2E;--pink-wash:#F6D79B;--yellow:#F6D79B;--rule:#8FB6CB;--head:ui-monospace,Consolas,monospace;--body:ui-monospace,Consolas,monospace}
[data-egg=blocks] :is(.btn,.seg,.cats button,.search input,select,.thumb,.tag,.egg-x){border-radius:0!important}
[data-egg=blocks] :is(h1,.month h2){font-weight:900;letter-spacing:-.04em}
[data-egg=blocks] h1{font-size:clamp(2.6rem,8vw,6rem)}
[data-egg=blocks] .rows{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:14px;border:0}
[data-egg=blocks] .row{position:relative;display:flex;flex-direction:column;align-items:stretch;gap:8px;padding:12px;border:0;background:var(--m2);color:#1F1712;
  background-image:conic-gradient(var(--m) 25%,transparent 0 50%,var(--m) 0 75%,transparent 0);background-size:32px 32px;box-shadow:inset 5px 5px 0 #fff6,inset -5px -5px 0 var(--m1),0 0 0 3px #1F1712}
[data-egg=blocks] .row>:not(.name):not(.acts){display:none}
[data-egg=blocks] .name{position:relative;flex-direction:column;gap:8px;flex:1}
[data-egg=blocks] .name>div:last-child{background:#FFFBEF;padding:8px;align-self:stretch;flex:1}
[data-egg=blocks] .name p{font-size:.88rem;line-height:1.4;color:#4C413B}
[data-egg=blocks] .acts{justify-content:flex-start;flex-wrap:wrap}
[data-egg=blocks] .acts :is(.btn:not(.main),.src){background:#FFFBEF;padding-inline:8px}
[data-egg=blocks] .thumb{width:100%;height:130px;border:3px solid #1F1712;image-rendering:pixelated;cursor:pointer;touch-action:manipulation;-webkit-user-select:none;user-select:none}
[data-egg=blocks] .egg-face{background:conic-gradient(var(--m1) 25%,var(--m) 0 50%,var(--m2) 0 75%,var(--m) 0) 0 0/26px 26px}
[data-egg=blocks] .row[data-hit] .name:before{content:"";position:absolute;left:0;top:0;width:100%;height:130px;background:var(--crack) center/100% 100% no-repeat;image-rendering:pixelated;pointer-events:none;z-index:1}
[data-egg=blocks] .row[data-gone]{background:none;box-shadow:none;outline:3px dashed #1F171255;cursor:pointer}
[data-egg=blocks] .row[data-gone]>*{visibility:hidden}
.egg-bit{position:fixed;z-index:9999;pointer-events:none;box-shadow:inset 2px 2px 0 #fff5,inset -2px -2px 0 #0004}
[data-egg=sea]{--paper:#E9F7FA;--ink:#0A3550;--ink-soft:#2E5C76;--pink:#FF7A59;--pink-wash:#FFD3C4;--yellow:#C9EEF2;--rule:#A9D3DF}
.egg-sea{z-index:9997;inset:0;width:100%;height:100%}
[data-egg=float]{--paper:#F3F0FF;--ink:#33277A;--ink-soft:#5F549C;--rule:#D8D0F5}
[data-egg=float] .rows{border:0}
[data-egg=float] .row{margin:16px 6px;border:2px solid var(--ink);border-radius:16px;background:#fff;box-shadow:0 22px 26px -14px #33277A66}
[data-egg=board] #root{display:none}[data-noboard] #root{display:block!important}
.egg-board{position:relative;display:grid;grid-template-columns:repeat(8,1fr);width:min(100%,86vh,760px);margin-top:28px!important;padding:0!important;border:4px solid var(--ink);box-shadow:8px 8px 0 var(--pink)}
.egg-board[hidden]{display:none}
.egg-sq{display:grid;place-items:center;aspect-ratio:1;min-width:0;padding:9%;border:0;border-radius:0;background:#FFF3D6;color:var(--ink);font:400 clamp(1rem,4vw,2rem) var(--head);cursor:pointer}
div.egg-sq{cursor:default}
.egg-sq.b{background:#7F93D1}
.egg-sq img{width:100%;height:100%;object-fit:cover;display:block}
.egg-sq:hover,.egg-sq.on{background:var(--pink)}
.egg-horse{position:absolute;left:0;top:0;width:12.5%;height:12.5%;pointer-events:none;z-index:2;filter:drop-shadow(0 3px 3px #0007)}
.egg-horse svg{width:100%;height:100%;display:block}
.egg-card{position:fixed;z-index:10002;left:50%;bottom:calc(76px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(26rem,calc(100vw - 24px));padding:16px 48px 16px 16px;border:2px solid var(--ink);border-radius:14px;background:#fff;color:var(--ink);box-shadow:5px 5px 0 var(--pink)}
.egg-card b{font-size:1.15rem;overflow-wrap:anywhere}
.egg-card p{margin:4px 0 0;font-size:.95rem;line-height:1.4;max-height:5.6em;overflow:auto}
.egg-card div{display:flex;gap:8px;margin-top:12px}
.egg-card>button{position:absolute;right:2px;top:2px;width:44px;height:44px;border:0;background:none;color:inherit;font-size:1.6rem;cursor:pointer}
@media(max-width:560px){.egg-board{width:100vw;border-width:3px 0;box-shadow:none;margin-inline:0}.egg-sq{padding:3px}[data-egg=blocks] .rows{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}[data-egg=blocks] .row{padding:9px}[data-egg=blocks] .thumb{height:92px}[data-egg=blocks] .row[data-hit] .name:before{height:92px}[data-egg=blocks] .name h3{font-size:.95rem}[data-egg=blocks] .name p{display:none}[data-egg=blocks] .tag{margin-left:4px}[data-egg=blocks] .btn{padding-inline:8px;font-size:.85rem}}
[data-egg=snow][data-season=christmas]{--paper:#EEF4FC;--ink:#233B7E;--ink-soft:#4D5F96;--pink:#5B8DEF;--pink-wash:#CFE0FB;--yellow:#DCE9FC;--rule:#C9D6EC}
[data-egg=snow] .top span:after,[data-egg=snow] .bar:after{content:none!important}
[data-egg=snow] .bar{border-bottom-color:var(--ink)!important}
@media(prefers-reduced-motion:no-preference){
.egg-towel{animation:egg-swing 2.8s ease-in-out infinite alternate}
[data-egg=a42] body:before{animation:egg-stars 9s ease-in-out infinite alternate}
[data-egg=float] .egg-in{animation:egg-float 3.4s ease-in-out infinite alternate}
[data-egg=float] .egg-in:nth-child(3n){animation-name:egg-float2;animation-duration:4.3s}
[data-egg=float] .egg-in:nth-child(3n+1){animation-duration:3.9s;animation-delay:-1.3s}
[data-egg=sea] .egg-in{animation:egg-bob 2.6s ease-in-out infinite alternate}
[data-egg=sea] .egg-in:nth-child(2n){animation-delay:-1.1s;animation-duration:3.1s}
}
@keyframes egg-swing{from{rotate:-5deg}to{rotate:5deg}}
@keyframes egg-stars{to{transform:translate(12px,-14px);opacity:.75}}
@keyframes egg-float{from{transform:translate(-5px,9px) rotate(-1.1deg)}to{transform:translate(5px,-11px) rotate(1deg)}}
@keyframes egg-float2{from{transform:translate(6px,-9px) rotate(1.2deg)}to{transform:translate(-4px,10px) rotate(-.9deg)}}
@keyframes egg-bob{from{transform:translateY(-4px) rotate(-.5deg)}to{transform:translateY(5px) rotate(.5deg)}}
`}));
})();
