// Gives every project under giamat13.com a test.<project> address showing the TEST 404 page.
// Only adds. It never changes or removes an address: a test.* address that already exists
// (also one pointing at a real test version) is left alone.
const ZONE = 'e9f83db2d345b06b6f74001ecb8614c6';
const ROOT = 'giamat13.com';
const PAGE = 'giamat13-test-404';
const SKIP = new Set([`www.${ROOT}`, `tamat.${ROOT}`]);

const token = process.env.CLOUDFLARE_API_TOKEN;
if (!token) {
  console.log('::warning::CLOUDFLARE_API_TOKEN is not set yet, nothing was checked.');
  process.exit(0);
}

async function api(path, options = {}) {
  const res = await fetch('https://api.cloudflare.com/client/v4' + path, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  });
  const body = await res.json();
  if (!body.success) throw new Error(`${path}: ${res.status} ${JSON.stringify(body.errors)}`);
  return body;
}

async function all(path) {
  const out = [];
  for (let page = 1; ; page++) {
    const body = await api(`${path}${path.includes('?') ? '&' : '?'}page=${page}&per_page=100`);
    out.push(...body.result);
    if (page >= (body.result_info?.total_pages ?? 1)) return out;
  }
}

const account = (await api(`/zones/${ZONE}`)).result.account.id;
const domains = (await all(`/accounts/${account}/workers/domains?zone_id=${ZONE}`));
const records = await all(`/zones/${ZONE}/dns_records`);
const routes = (await api(`/zones/${ZONE}/workers/routes`)).result;

const taken = new Set([
  ...domains.map((d) => d.hostname),
  ...records.map((r) => r.name),
  ...routes.map((r) => r.pattern.split('/')[0]),
]);
const projects = new Set([
  ...domains.map((d) => d.hostname),
  ...records.filter((r) => r.type === 'CNAME' && r.content.endsWith('.github.io')).map((r) => r.name),
]);
const missing = [...projects]
  .filter((h) => h.endsWith('.' + ROOT) && !h.startsWith('test.') && !h.startsWith('*') && !SKIP.has(h))
  .map((h) => 'test.' + h)
  .filter((h) => !taken.has(h));

let failed = 0;
for (const hostname of missing) {
  try {
    await api(`/accounts/${account}/workers/domains`, {
      method: 'PUT',
      body: JSON.stringify({ hostname, service: PAGE, zone_id: ZONE, environment: 'production' }),
    });
    console.log('added', hostname);
  } catch (e) {
    failed++;
    console.error(`::error::${hostname}: ${e.message}`);
  }
}
console.log(`${projects.size} addresses checked, ${missing.length - failed} added, ${failed} failed.`);
if (failed) process.exit(1);
