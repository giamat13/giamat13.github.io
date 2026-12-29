// Run with: node --test scripts/search.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSearchData, createSearch, platformsFor } from '../search.mjs';

const projects = [
  {name:'town',title:'Town',description:'Browser game: drive through a 3D village',categories:['games'],site:'https://town.example.com',pushed:'2026-01-01'},
  {name:'flight-sim',title:'Flight Sim',description:'Browser flight simulator with real-world terrain',categories:['games'],site:'https://flight.example.com',pushed:'2025-01-01'},
  {name:'space-game',title:'Space game',description:'',categories:['games'],pushed:'2025-03-01'},
  {name:'kidlearn',title:'Kidlearn',description:'Hebrew learning games for kids: math and letters',categories:['study','games'],pushed:'2024-01-01'},
  {name:'homework-easy-times',title:'Homework Easy Times',description:'Hebrew homework, tasks and exams manager for students',categories:['study'],pushed:'2024-01-01'},
  {name:'last-ember',title:'Last Ember',description:'Ice Age survival game',categories:['games'],assets:[{name:'last-ember-android.apk'},{name:'last-ember-windows.exe'},{name:'last-ember-mac.dmg'}]},
  {name:'powernap',title:'PowerNap',description:'Automatic power saving for Windows',categories:['pc']},
  {name:'sdk',title:'SDK',description:'',categories:['pc'],download:'https://github.com/example/sdk/archive/main.zip'},
  {name:'project-x',title:'Project X',description:'',categories:['other'],search:{keywords:['telescope','astronomy'],topics:['stargazing']}},
  {name:'gamepad',title:'Gamepad support',description:'Controller for Chrome',categories:['pc']},
];
const engine = createSearch(projects, p => p.categories.map(c=>({games:'games משחקים',study:'study לימודים',pc:'PC tools',other:'other'}[c] || c)).join(' '));
const names = (q, opts) => engine.search(q,opts).map(r=>r.p.name);
test('exact names, joined names, relevance ahead of mere recency', ()=>{
  assert.equal(names('flight sim')[0],'flight-sim');
  assert.equal(names('spacegame')[0],'space-game');
  assert.equal(names('game')[0],'space-game');
});
test('common spelling errors and corrections', ()=>{
  assert.equal(names('fligt sim')[0],'flight-sim');
  assert.ok(engine.corrections('fligt sim').includes('flight sim'));
  assert.equal(names('filght sim')[0],'flight-sim');
});
test('bilingual discovery, synonyms and common Hebrew prefixes', ()=>{
  assert.equal(names('מטוסים')[0],'flight-sim');
  assert.equal(names('משחק מכוניות')[0],'town');
  assert.equal(names('משחק לילדים')[0],'kidlearn');
  assert.equal(names('מתמטיקה')[0],'kidlearn');
  assert.equal(names('מנהל שיעורי בית')[0],'homework-easy-times');
});
test('topics and README/site index keywords are searchable', ()=>{
  assert.equal(names('astronomy')[0],'project-x');
  assert.equal(names('stargazing')[0],'project-x');
  const generated=buildSearchData(projects[8],'Telescope astronomy observatory ```unrelatedsecretcode``` https://foo.example/test',['space']);
  assert.ok(generated.keywords.includes('observatory'));
  assert.ok(!generated.keywords.includes('unrelatedsecretcode'));
  assert.deepEqual(generated.topics,['space']);
  assert.ok(generated.keywords.length<=120);
  assert.equal(createSearch([{...projects[8],search:generated}]).search('observatory')[0].p.name,'project-x');
});
test('platform inference and platform keywords', ()=>{
  assert.deepEqual(platformsFor(projects[5]),['android','windows','mac']);
  assert.deepEqual(platformsFor(projects[7]),[]); // do not treat a source ZIP as a Windows release
  assert.ok(engine.platforms(projects[0]).includes('browser'));
  assert.equal(names('apk')[0],'last-ember');
  assert.ok(names('windows').includes('powernap'));
});
test('empty, no match and partial matches', ()=>{
  assert.equal(names('').length,projects.length);
  assert.deepEqual(names('zzzzqqqq'),[]);
  assert.deepEqual(names('flight zzzzqqqq'),[]);
  assert.equal(names('flight zzzzqqqq',{partial:true})[0],'flight-sim');
});


test('live landing page is NOT proof of browser play or mobile compatibility', ()=>{
  const landing={name:'last-ember',title:'Last Ember',description:'First-person Ice Age survival game (Unity)',categories:['games'],site:'https://lastember.example.com',assets:[{name:'last-ember-android.apk'},{name:'last-ember-windows.exe'}],search:{platforms:['browser','android','windows'],keywords:['browser','game']}};
  const siteOnly={name:'promo',title:'Racing Promo',description:'Racing game',categories:['games'],site:'https://promo.example.com',search:{platforms:['browser']}};
  const real={name:'browser-racer',title:'Browser Racer',description:'Browser racing game with touch controls',categories:['games'],site:'https://race.example.com'};
  const e=createSearch([landing,siteOnly,real],p=>p.categories.join(' '));
  assert.equal(e.traits(landing).live,true);
  assert.equal(e.traits(landing).web,false);
  assert.equal(e.traits(landing).mobile,true);
  assert.equal(e.platforms(landing).includes('browser'),false);
  assert.equal(e.traits(siteOnly).mobile,false);
  assert.deepEqual(e.search('משחקים ללא הורדה').map(x=>x.p.name),['browser-racer']);
  assert.deepEqual(e.search('משחקי מירוצים שאפשר לשחק בטלפון').map(x=>x.p.name),['browser-racer']);
  assert.equal(e.search('Last Ember')[0].p.name,'last-ember');
});
test('genre intent favors strong subject evidence over incidental README terms', ()=>{
  const incidental={name:'ranking-game',title:'Ranking Game',description:'A ranking game',categories:['games'],search:{keywords:['car']}};
  const racing={name:'sunset',title:'Sunset',description:'Endless arcade racer',categories:['games']};
  const engine=createSearch([incidental,racing],p=>p.categories.join(' '));
  const hits=engine.search('משחק מכוניות');
  assert.equal(hits[0].p.name,'sunset');
  assert.ok(hits[0].reasons.some(r=>r.field==='description'));
});
