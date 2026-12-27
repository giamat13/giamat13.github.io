// Runs on *.giamat13.com. A subdomain with no site gets the 404 page. One with its own site is passed through,
// and if a page is missing there and the site has no 404 page of its own, ours is shown.
import { page, headers, orMissing } from '../page.js';

export const PAGE = page({
  title: '404',
  home: 'https://giamat13.com/',
  text: 'There is no site at <b id="host">this address</b>.',
  hint: 'נוגעים בו ומגיעים לדף הבית',
  script: 'document.getElementById("host").textContent=location.hostname;',
});

export default {
  async fetch(request) {
    const t = Date.now();
    let r = null;
    try { r = await fetch(request); } catch (e) {}
    if (r && !(r.status >= 520 && r.status <= 530)) return orMissing(request, r);
    return new Response(PAGE, { status: 404, headers: { ...headers, 'x-why': (r ? r.status : 'err') + ' ' + (Date.now() - t) + 'ms' } });
  },
};
