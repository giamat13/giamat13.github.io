// Attached as a custom domain to test.<site>.giamat13.com for each site that exists.
import { page, headers } from '../page.js';

export const render = (host) => page({
  title: '404 TEST',
  home: `https://${host}/`,
  tag: '<span class="tag">TEST</span>',
  text: `There is no test version of <b>${host}</b>.`,
  hint: `נוגעים בו ומגיעים ל-<bdi>${host.replace(/\.giamat13\.com$/, '')}</bdi>, בלי test`,
  style: '.tag{display:inline-block;margin:0 0 14px;padding:3px 16px 4px;border:3px solid var(--ink);border-radius:10px;background:var(--yellow);box-shadow:4px 4px 0 var(--pink);font:700 1.35rem/1.35 Onest,Heebo,sans-serif;letter-spacing:.14em;transform:rotate(-3deg)}',
});

export default {
  fetch(request) {
    const host = new URL(request.url).hostname.replace(/^test\./, '').replace(/[^a-z0-9.-]/g, '');
    return new Response(render(host), { status: 404, headers });
  },
};
