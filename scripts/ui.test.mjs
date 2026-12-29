import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as catalog from '../catalog.mjs';
import * as search from '../search.mjs';

test('home state, loading the separate index, filters, favorites and Hebrew',async()=>{
  const data=[
    {name:'town',title:'Town',description:'Browser racing game',categories:['games'],site:'https://town.example.com',source:'https://github.com/x/town',download:'https://github.com/x/town/archive/main.zip',pushed:'2026-01-01',created:'2026-01-01',search:{topics:[],platforms:['browser']}},
    {name:'last-ember',title:'Last Ember',description:'Survival game',categories:['games'],site:'https://lastember.example.com',source:'https://github.com/x/last-ember',assets:[{name:'app-android.apk',url:'https://github.com/x/last-ember/releases/download/1/app.apk'}],pushed:'2026-01-02',created:'2026-01-02',search:{topics:[],platforms:['browser','android']}},
    {name:'flight-sim',title:'Flight Sim',description:'Browser flight simulator',categories:['games'],site:'https://flight.example.com',source:'https://github.com/x/flight',pushed:'2026-01-03',created:'2026-01-03'},
  ];
  class Element{
    constructor(id){this.id=id;this.value=id==='sort'?'auto':'';this.dataset={};this.attrs={};this.style={};this.textContent='';this.innerHTML='';this.hidden=false;this.open=true;this.tagName='INPUT';this.listeners={}}
    setAttribute(k,v){this.attrs[k]=v}getAttribute(k){return this.attrs[k]}removeAttribute(k){delete this.attrs[k]}
    querySelectorAll(){return []}querySelector(){return null}addEventListener(k,f){(this.listeners[k]||=[]).push(f)}
    focus(){}scrollIntoView(){}
  }
  const elements=new Map(),get=id=>{if(!elements.has(id))elements.set(id,new Element(id));return elements.get(id)};
  const doc={getElementById:get,documentElement:new Element('html'),activeElement:null,querySelectorAll:()=>[],addEventListener(){}};
  const mem=new Map(),storage={getItem:k=>mem.has(k)?mem.get(k):null,setItem:(k,v)=>mem.set(k,v)};
  const prevDoc=globalThis.document,prevStorage=globalThis.localStorage;globalThis.document=doc;globalThis.localStorage=storage;
  try{
    const location={search:'',pathname:'/',hash:'',href:'https://giamat13.com/',origin:'https://giamat13.com'};
    const context=vm.createContext({document:doc,window:{addEventListener(){}},location,history:{replaceState(a,b,url){location.search=url.startsWith('?')?url:''}},sessionStorage:storage,localStorage:storage,navigator:{},URL,URLSearchParams,matchMedia:()=>({matches:false}),setTimeout:()=>0,clearTimeout(){},gtag(){},console,searchModuleMock:search,uiModuleMock:catalog,
      fetch:async path=>({ok:true,json:async()=>path==='/api/catalog'?structuredClone(data):path==='/api/search-index'?[[data[0].source,['telescope']]]:structuredClone(data)})});
    const source=readFileSync(new URL('../home-v2.js',import.meta.url),'utf8').replace("import('/search.mjs')",'Promise.resolve(searchModuleMock)').replace("import('/catalog.mjs')",'Promise.resolve(uiModuleMock)');
    vm.runInContext(source,context);await new Promise(r=>setImmediate(r));
    assert.equal(get('count').textContent,'3 of 3 projects');
    assert.ok(get('root').innerHTML.includes('Last Ember'));
    const run=code=>vm.runInContext(code,context);
    doc.activeElement=get('q');get('q').value='משחקים ללא הורדה';run('render()');await new Promise(r=>setImmediate(r));
    assert.equal(get('count').textContent,'2 of 3 projects');
    assert.ok(!get('root').innerHTML.includes('Last Ember'));
    get('q').value='telescope';run('render()');
    assert.equal(get('count').textContent,'1 of 3 projects');
    assert.ok(get('root').innerHTML.includes('Town'));
    get('q').value='fligt sim';run('render()');assert.ok(get('root').innerHTML.includes('/p/flight-sim'));
    assert.equal(get('q').getAttribute('aria-expanded'),'true');
    run('clearFilters()');catalog.toggleFavorite('town');run('favoritesOnly=true;render()');
    assert.equal(get('count').textContent,'1 of 3 projects');assert.ok(!get('root').innerHTML.includes('Last Ember'));
    catalog.saveLocal(catalog.KEYS.language,'he');run('updateLanguage();render()');assert.equal(doc.documentElement.dir,'rtl');
    assert.ok(get('count').textContent.includes('מתוך'));
  }finally{if(prevDoc===undefined)delete globalThis.document;else globalThis.document=prevDoc;if(prevStorage===undefined)delete globalThis.localStorage;else globalThis.localStorage=prevStorage}
});
