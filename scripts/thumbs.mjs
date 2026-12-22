// Screenshots every live site into thumbs/ and adds "thumb" to projects.json. Run after build.mjs.
// A site is shot again only when its repo was pushed, or its entry in thumbs.json changed. Needs Node 22+.
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync, readdirSync, mkdtempSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
const chrome = process.env.CHROME || (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : 'google-chrome');
const projects = JSON.parse(readFileSync('projects.json', 'utf8'));
mkdirSync('thumbs', { recursive: true });
const state = existsSync('thumbs/state.json') ? JSON.parse(readFileSync('thumbs/state.json', 'utf8')) : {};
const profile = mkdtempSync(join(tmpdir(), 'thumbs-'));
const deadline = Date.now() + 20 * 60e3; // what is left over is shot the next night
const custom = JSON.parse(readFileSync('thumbs.json', 'utf8')).repos;

// Chrome is driven over DevTools so the wait is real time, which loading screens and games need.
// Started only when something needs shooting; if it cannot start, the existing pictures are still attached.
let browser, port, starting;
const start = () => (starting ??= (async () => {
  let log = '';
  browser = spawn(chrome, ['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--no-first-run', '--hide-scrollbars', '--mute-audio', `--user-data-dir=${profile}`, '--remote-debugging-port=0', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  browser.on('error', (e) => { log += e.message; });
  browser.stderr.on('data', (d) => { log = (log + d).slice(-2000); });
  const portFile = join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 600 && !existsSync(portFile); i++) await sleep(100);
  if (!existsSync(portFile)) throw new Error(`Chrome did not start: ${log.replace(/\s+/g, ' ')}`);
  port = readFileSync(portFile, 'utf8').split('\n')[0];
})());
async function shoot(url, file, wait) {
  await start();
  const tab = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  const pending = new Map();
  let id = 0;
  ws.onmessage = (e) => { const m = JSON.parse(e.data); pending.get(m.id)?.(m); };
  const send = (method, params) => new Promise((ok, fail) => {
    const timer = setTimeout(() => fail(new Error(`${method} timed out`)), 20000);
    pending.set(++id, (m) => { clearTimeout(timer); m.error ? fail(new Error(m.error.message)) : ok(m.result); });
    ws.send(JSON.stringify({ id, method, params }));
  });
  try {
    await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = fail; });
    // 1280x800 desktop layout scaled down to a 640x400 image
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 0.5, mobile: false });
    await send('Page.navigate', { url });
    await sleep(wait * 1000);
    writeFileSync(file, Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  } finally {
    ws.close();
    await fetch(`http://127.0.0.1:${port}/json/close/${tab.id}`).catch(() => {});
  }
}

for (const p of projects) {
  const file = `thumbs/${p.name}.png`;
  const own = custom[p.name] ?? {};
  // thumbs.json wins, then the repo's assets/thumbnail.png, then a screenshot
  if (own.image) { p.thumb = own.image; continue; }
  const source = p.art ? `data:text/html,<body style="margin:0"><img src="${p.art}" style="width:100vw;height:100vh;object-fit:cover">` : p.site;
  const version = `${p.pushed}${custom[p.name] ? ` ${JSON.stringify(own)}` : ''}${p.art ? ' art' : ''}`;
  if (source && state[p.name] !== version && Date.now() < deadline) {
    try {
      if (!(await fetch(p.art || p.site, { signal: AbortSignal.timeout(10000) })).ok) throw new Error('site is down');
      await shoot(source, file, own.wait ?? 5);
      state[p.name] = version;
    } catch (e) { console.log(`${p.name}: ${e.message.split('\n')[0]}`); }
  }
  if (source && existsSync(file)) p.thumb = `${file}?v=${Date.parse(state[p.name]?.split(' ')[0]) || 0}-${own.wait ?? 5}`; else delete p.thumb;
}
browser?.kill();
await sleep(1000);
// drop images of projects that are gone or no longer live
const keep = new Set(projects.filter((p) => p.thumb?.startsWith('thumbs/')).map((p) => p.name));
for (const f of readdirSync('thumbs')) if (f.endsWith('.png') && !keep.has(f.slice(0, -4))) rmSync(`thumbs/${f}`);
for (const n of Object.keys(state)) if (!keep.has(n)) delete state[n];
writeFileSync('thumbs/state.json', JSON.stringify(state, null, 1));
writeFileSync('projects.json', JSON.stringify(projects, null, 1));
try { rmSync(profile, { recursive: true, force: true, maxRetries: 3 }); } catch {} // Chrome may still hold a file
console.log(`${keep.size} thumbnails`);
