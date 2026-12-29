import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {devicePlatform,recommendedAsset,readmeInfo,repoPath} from '../catalog.mjs';
import worker from '../worker.js';

test('device-aware downloads never infer a binary from source ZIP',()=>{
  assert.equal(devicePlatform({platform:'MacIntel',maxTouchPoints:5}),'ios');
  assert.equal(devicePlatform({userAgent:'Mozilla Android Linux'}),'android');
  const assets=[{name:'release-sha256.txt'},{name:'app-windows.zip'},{name:'app-windows-setup.exe'},{name:'app-android.apk'},{name:'app-android.aab'},{name:'app-mac.dmg'}];
  assert.equal(recommendedAsset(assets,'windows').name,'app-windows-setup.exe');
  assert.equal(recommendedAsset(assets,'mac').name,'app-mac.dmg');
  assert.equal(recommendedAsset(assets,'android').name,'app-android.apk');
  assert.equal(recommendedAsset([{name:'source.zip'}],'windows'),null);
  assert.equal(recommendedAsset([{name:'app.aab'}],'android'),null);
});
test('README excerpt and safe media parsing',()=>{
  assert.equal(repoPath('https://github.com/giamat13/demo'),'giamat13/demo');
  assert.equal(repoPath('https://example.com/giamat13/demo'),null);
  const doc='# Demo\n\nA useful project that provides a way to explore interactive simulations with graphs.\n\n## How to use\n\nChoose an option and follow the on-screen instructions.\n\n![Screenshot](screens/demo.png)\n![Unsafe](javascript:alert(1))\n![Badge](https://shields.io/logo.svg)\nhttps://youtu.be/example';
  const parsed=readmeInfo(doc,'giamat13/demo');
  assert.ok(parsed.summary.includes('useful project'));
  assert.ok(parsed.instructions.includes('Choose an option'));
  assert.deepEqual(parsed.images,[{src:'https://raw.githubusercontent.com/giamat13/demo/HEAD/screens/demo.png',alt:'Screenshot'}]);
  assert.equal(parsed.videos.length,1);
});
const record={name:'last-ember',title:'Last Ember',description:'Ice Age survival game',site:'https://lastember.example.com/',categories:['games'],language:'C#',assets:[{name:'app-android.apk',url:'https://github.com/giamat13/demo/releases/download/1/app.apk'}],source:'https://github.com/giamat13/demo',download:'https://github.com/giamat13/demo/archive/main.zip',search:{keywords:['snowy','shelter'],topics:[],platforms:['browser','android']},created:'2026-01-01T00:00:00Z',pushed:'2026-02-02T00:00:00Z'};
const fake={ASSETS:{fetch:async u=>new Response(JSON.stringify(String(u).includes('similar.json')?{'last-ember':[]}: [record]),{headers:{'content-type':'application/json'}})}};
test('catalog projection omits keywords and index is a separate endpoint',async()=>{
  const a=await worker.fetch(new Request('https://giamat13.com/api/catalog'),fake);
  const b=await worker.fetch(new Request('https://giamat13.com/api/search-index'),fake);
  assert.equal((await a.json())[0].search.keywords,undefined);
  assert.deepEqual(await b.json(),[[record.source,['snowy','shelter']]]);
});
test('detail HTML preserves real website and download separately',async()=>{
  const r=await worker.fetch(new Request('https://giamat13.com/p/last-ember'),fake);
  const html=await r.text();
  assert.equal(r.status,200);
  assert.ok(html.includes('Website only; browser play not confirmed'));
  assert.ok(html.includes('app-android.apk'));
  assert.ok(html.includes('https://lastember.example.com/'));
  assert.ok(html.includes('application/ld+json'));
  assert.ok(!html.includes('Browser use documented'));
});
test('manifest has correct local icons, home scripts parse together with eggs',()=>{
  const manifest=JSON.parse(fs.readFileSync(new URL('../manifest.webmanifest',import.meta.url)));
  assert.equal(manifest.start_url,'/');
  for(const size of [192,512]){
    const icon=fs.readFileSync(new URL('../icon-'+size+'.png',import.meta.url));
    assert.equal(icon.readUInt32BE(16),size);assert.equal(icon.readUInt32BE(20),size);
  }
  const home=fs.readFileSync(new URL('../home-v2.js',import.meta.url),'utf8');
  const eggs=fs.readFileSync(new URL('../eggs.js',import.meta.url),'utf8');
  assert.doesNotThrow(()=>new Function(home+'\n'+eggs));
  const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes('<!--ssr-->'));assert.ok(html.includes('<!--/ssr-->'));
  assert.ok(html.includes('href="/manifest.webmanifest"'));
});
